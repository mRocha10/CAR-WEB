// Vehicles with no 3D model to be had: their own photo, without its background and with the depth of each of its points, on the same platform as the rest.
// It is a photo with relief, not a model: nobody knows how the other side looks. So it does not go all the way round. It swings to both sides of where the photo was taken, as far as it holds.
// Everything is measured in lengths of the vehicle, as in js/plinth.js, and relief() answers to the same names as viewer() in js/turntable.js, so the same hand turns both.
import { plinth, grain } from "./plinth.js";

const SWING = 2; // how many times it comes and goes in what a model takes to go round
const LOW = 0.16; // how far down and up it can be seen from, from where the photo was taken, in radians
const HIGH = 0.15;
const NEAR = 1.9; // how far away the eye stands. The photo may have been taken from much further, or from closer, which bends its lines: a very close one says how near it has to stay.
const FAR = 3;

const VERTEX = `#version 300 es
precision highp float;
in vec2 at; uniform sampler2D deep; uniform vec4 box; uniform vec2 span, lens; uniform vec3 from, right0, up0, ahead0, eye, right, up, ahead; out vec2 uv;
void main() {
    uv = at;
    vec3 point = from + mix(span.x, span.y, texture(deep, at).r) * (ahead0 + mix(box.x, box.y, at.x) * right0 + mix(box.w, box.z, at.y) * up0) - eye;
    float w = dot(point, ahead);
    gl_Position = vec4(dot(point, right) / lens.x, dot(point, up) / lens.y, (w * 1.1 - .55) * .8, w);
}`;
// Its colors first where it is solid, and after them its edges and its glass, which let what is behind show through.
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; uniform sampler2D skin; uniform float solid, light; out vec4 color;
void main() { vec4 seen = texture(skin, uv); if (solid > .5 ? seen.a < .55 : (seen.a >= .55 || seen.a < .01)) discard; color = vec4(seen.rgb * light, seen.a); }`;

const less = (a, b) => a.map((value, axis) => value - b[axis]);
const long = (a) => Math.hypot(...a);
// What an eye sees to its right, above it and ahead.
const looks = (eye, target) => {
    const way = less(target, eye);
    const ahead = way.map((value) => value / long(way));
    const flat = Math.hypot(ahead[0], ahead[1]) || 1e-6;
    const right = [ahead[1] / flat, -ahead[0] / flat, 0];
    return { ahead, right, up: [right[1] * ahead[2], -right[0] * ahead[2], right[0] * ahead[1] - right[1] * ahead[0]] };
};
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const image = async (src) => { const one = new Image(); one.decoding = "async"; one.src = src; await one.decode(); return one; };

// start: the angle the rest of the vehicles start from, which here is where the photo was taken. half: of the lens.
function relief(model, frame, { half, start: first, onLoad = () => {} }) {
    const own = model.relief;
    const floor = plinth(frame, model);
    const canvas = document.createElement("canvas");
    canvas.className = "turn__relief";
    canvas.setAttribute("aria-hidden", "true");
    frame.append(canvas);
    const file = `/images/relief/${model.id.replace(".", "-")}`;
    // Where the photo was taken from, with the origin on the ground, and how it looked from there at the middle of the vehicle.
    const middle = [0, 0, model.high / 2];
    const taken = looks(own.eye, middle);
    const away = less(own.eye, middle);
    const [azimuth, height, distance] = [Math.atan2(away[1], away[0]), Math.asin(away[2] / long(away)), clamp(long(away), own.near || NEAR, FAR)];
    const [left, right] = own.swing.map((value) => (value * Math.PI) / 180);
    const level = height + clamp(first[1] - height, -LOW, LOW); // the platform is seen from as high as the others, as far as the photo allows
    let gl = null;
    let at = null;
    let count = 0;
    let over = false;
    let drawn = "";
    let last = null;

    const compile = (kind, source) => { const shader = gl.createShader(kind); gl.shaderSource(shader, source); gl.compileShader(shader); return shader; };
    // smooth: a color picture, which is also seen smaller than it is.
    const texture = (unit, picture, smooth) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, smooth);
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
        if (smooth) gl.generateMipmap(gl.TEXTURE_2D);
        const fine = smooth && gl.getExtension("EXT_texture_filter_anisotropic");
        if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        [[gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([what, how]) => gl.texParameteri(gl.TEXTURE_2D, what, how));
    };
    // A net of small triangles over the photo, each corner as far away as the photo says.
    function net(columns, rows) {
        const corners = new Float32Array((columns + 1) * (rows + 1) * 2);
        const faces = new Uint32Array(columns * rows * 6);
        let next = 0;
        for (let y = 0; y <= rows; y += 1) for (let x = 0; x <= columns; x += 1) { corners[next] = x / columns; corners[next + 1] = y / rows; next += 2; }
        next = 0;
        for (let y = 0; y < rows; y += 1) for (let x = 0; x < columns; x += 1) { const one = y * (columns + 1) + x; const under = one + columns + 1; faces.set([one, one + 1, under, one + 1, under + 1, under], next); next += 6; }
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
        return faces.length;
    }
    function prepare(skin, deep) {
        gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
        if (!gl) throw new Error("no WebGL 2");
        const program = gl.createProgram();
        gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
        gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("no relief");
        gl.useProgram(program);
        at = Object.fromEntries(["skin", "deep", "box", "span", "lens", "from", "right0", "up0", "ahead0", "eye", "right", "up", "ahead", "solid", "light"].map((name) => [name, gl.getUniformLocation(program, name)]));
        texture(0, skin, true);
        texture(1, deep, false);
        gl.uniform1i(at.skin, 0);
        gl.uniform1i(at.deep, 1);
        gl.uniform4f(at.box, ...own.box);
        gl.uniform2f(at.span, ...own.deep);
        gl.uniform1f(at.light, own.light || 1);
        [["from", own.eye], ["right0", taken.right], ["up0", taken.up], ["ahead0", taken.ahead]].forEach(([name, value]) => gl.uniform3f(at[name], ...value));
        const columns = frame.clientWidth < 520 ? 300 : 420;
        count = net(columns, Math.round((columns * skin.naturalHeight) / skin.naturalWidth));
        const corner = gl.getAttribLocation(program, "at");
        gl.enableVertexAttribArray(corner);
        gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.clearColor(0, 0, 0, 0);
    }
    function draw(eye, target, lens) {
        if (!count || gl.isContextLost()) return;
        const thick = grain(frame, window.innerWidth < 760 ? 2.2e6 : 3e6);
        const [w, h] = [Math.round(frame.clientWidth * thick), Math.round(frame.clientHeight * thick)];
        const now = [...eye, ...target, lens].map((value) => value.toFixed(5)).join() + w + "x" + h;
        if (now === drawn || !w || !h) return;
        drawn = now;
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
        const seen = looks(eye, target);
        gl.uniform2f(at.lens, (lens * w) / h, lens);
        gl.uniform3f(at.eye, eye[0], eye[1], eye[2] + model.high / 2); // from the ground
        ["right", "up", "ahead"].forEach((name) => gl.uniform3f(at[name], ...seen[name]));
        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform1f(at.solid, 1);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
        gl.depthMask(false);
        gl.uniform1f(at.solid, 0);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
    }
    // From how high it is seen when the rest are seen from there.
    const above = (rise) => clamp(level + (rise - first[1]) * 0.5, height - LOW, height + HIGH);
    // Where the rest would be at that angle, and where this one is instead.
    function place({ turn, rise, far, target }) {
        last = { turn, rise, far, target };
        const side = azimuth + (left + right) / 2 + ((right - left) / 2) * Math.sin(SWING * (turn - first[0]));
        const up = above(rise);
        const eye = [Math.cos(side) * Math.cos(up), Math.sin(side) * Math.cos(up), Math.sin(up)].map((value, axis) => value * distance + target[axis]);
        const lens = (half * far) / distance;
        if (frame.classList.contains("is-lit")) floor.draw(eye, target, lens);
        draw(eye, target, lens);
    }
    const again = () => { if (last) { drawn = ""; place(last); } };
    const nothing = () => {};
    const it = {
        model, frame, away: false, place, above, relief: true,
        lit: () => floor.built().then((can) => { if (can && !over) { frame.classList.add("is-lit"); again(); } }),
        async start() {
            onLoad(0.15);
            const small = frame.clientWidth * (window.devicePixelRatio || 1) < 900 ? "-small" : "";
            const [skin, deep] = await Promise.all([image(`${file}${small}.webp`), image(`${file}-deep.webp`)]);
            if (over) return;
            onLoad(0.8);
            prepare(skin, deep);
            await it.lit();
        },
        quiet: async () => {}, pose: async () => false, read: async () => null, mesh: async () => null,
        stand: nothing, hold: nothing, shine: nothing, touched: nothing, wake: nothing, plain: nothing, dress: nothing, bare: nothing, hush: nothing,
        gone() { over = true; count = 0; floor.gone(); gl?.getExtension("WEBGL_lose_context")?.loseContext(); }
    };
    return it;
}
// Of all the turns that show it from the same side, the one that goes on the way the hand does. And how far the hand can take it.
const nearest = (turn, start) => start + Math.asin(Math.sin(SWING * (turn - start))) / SWING;
const most = Math.PI / 2 / SWING;

export { relief, nearest, most };
