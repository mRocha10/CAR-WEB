// The platform under a car in 3D. The car is in Sketchfab's viewer, on a black background, and this is drawn behind it with the same camera, so the two move as one.
// The viewer is added to this as light, so whatever is drawn where the car is would show through it. That is why the shape of the car is left black.
// Everything is measured in lengths of the car: the origin is on the ground under its middle, x points to its nose and z up.
// The light of its lamps is drawn here too (js/lamps.js): added to the viewer, it falls on the car and on the floor alike.
import { power, wakes, ends, surface, fileOf, picture, seenFrom, LAMP_VERTEX, LAMP_FRAGMENT, GLOW } from "./lamps.js";

const RADIUS = 0.62;
const DEEP = 0.042; // how thick the platform is

const VERTEX = "attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }";
const FRAGMENT = `precision highp float;
uniform vec2 size; uniform vec3 eye, right, up, ahead; uniform float lens, azimuth, wide, high, R;
uniform float alone; // 1 for a photo on the platform, which covers what is behind it by itself
uniform float two; // 1 for what stands on two wheels: a motorcycle, or an e-scooter if it is as high as it is long
uniform vec4 spot[16]; // the lamps as the eye sees them, four places along each: two in front, two behind
uniform vec3 nose, tail; uniform float lamps; // where the lamps are, and how much of their light is on
const float H = ${DEEP};
const vec3 HALL = vec3(0.000493, 0.000638, 0.000805); // --hall, without the curve of the screen
const vec3 LED = vec3(.86, .94, 1.);
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec2 turned(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, c * p.y - s * p.x); }

${GLOW}
// The light of the lamps on the floor: two white pools ahead that open and join, and a little red behind.
vec3 thrown(vec2 p) {
    if (lamps <= 0.) return vec3(0.);
    float front = 0., back = 0.;
    for (int i = 0; i < 2; i++) {
        float s = i == 0 ? 1. : -1., a = max(p.x - nose.x, -.1), far = max(a, 0.), b = (p.y - s * (nose.y + .04 * far)) / (.055 + .34 * far);
        front += smoothstep(-.03, .13, a) * exp(-min(b * b, 40.)) * exp(-far / .5) * step(.001, nose.z);
        a = max(tail.x - p.x, -.2); far = max(a, 0.); b = (p.y - s * tail.y) / (.10 + .5 * far);
        back += smoothstep(-.06, .06, a) * exp(-min(b * b, 40.)) * exp(-far / .14) * step(.001, tail.z);
    }
    return lamps * (vec3(.93, .97, 1.) * front * .42 + vec3(1., .035, .02) * back * .11);
}

// What a polished surface sees: a wide soft light hanging behind the car, and the car itself in front of it.
vec3 mirror(vec3 p, vec3 ray) {
    vec2 to = turned(ray.xy, azimuth);
    float lamp = exp(-pow((ray.z - .34) / .2, 2.)) * exp(-pow(to.y / .75, 2.)) * smoothstep(.35, -.45, to.x);
    vec3 half3 = vec3(.5, two > .5 ? .15 : wide * .5, high * .62), mid = vec3(0., 0., high * .42);
    vec3 a = (p - mid) / half3, b = ray / half3;
    float near = length(a + b * max(0., -dot(a, b) / dot(b, b)));
    return LED * lamp * .5 * smoothstep(.78, 1.35, near) + vec3(.004);
}
vec3 top(vec3 p, vec3 view) {
    float r = length(p.xy);
    vec2 seen = turned(p.xy, azimuth); // x towards you, y to your right
    vec3 col = vec3(.026, .029, .032) * (.35 + 1.25 * exp(-dot(seen - vec2(-.1, .12), seen - vec2(-.1, .12)) / .22));
    // Turned on a lathe: the light opens in two fans, like on a record.
    vec3 light = normalize(vec3(cos(azimuth + 2.5), sin(azimuth + 2.5), .8));
    float along = dot(vec3(-p.y, p.x, 0.) / max(r, .001), normalize(view + light));
    col += vec3(.085, .092, .1) * pow(max(0., 1. - along * along), 34.) * smoothstep(.0, .3, r);
    float bare = 1. - max(view.z, 0.), gloss = .05 + .8 * bare * bare * bare * bare * bare;
    col += mirror(p, reflect(-view, vec3(0., 0., 1.))) * gloss;
    // A groove, and the marks of a dial near the edge. They go round with the car.
    float fine = fwidth(r);
    col *= 1. - .6 * (1. - smoothstep(.0012, .0012 + fine * 1.4, abs(r - .885 * R)));
    float turn = atan(p.y, p.x) / 6.2831853 * 72., mark = abs(fract(turn) - .5), big = step(abs(fract(turn / 6. + 1. / 12.) - 1. / 12.), 1. / 12.);
    float wideOf = (.5 - mark) * 6.2831853 / 72. * r;
    float inside = smoothstep(.0, .004, r - mix(.945, .918, big) * R) * smoothstep(.0, .004, .968 * R - r);
    float line = 1. - smoothstep(.0011, .0011 + max(fine * .5, .0012), wideOf);
    col += LED * line * inside * mix(.07, .3, big);
    // Under the car the light does not get in.
    float gap = two > .5 ? box(p.xy, vec2(.45, .07), .06) : box(p.xy, vec2(.47, wide * .45), .08);
    col *= mix(.1, 1., smoothstep(-.06, .075, gap)) * mix(.5, 1., smoothstep(-.02, .26, gap));
    // And where the tires rest it is darkest: that is what makes it stand on the floor.
    vec2 tire = two > .5 ? vec2(abs(p.x) - .355, p.y) / vec2(.07, .045) : vec2(p.x > 0. ? p.x - .315 : p.x + .29, abs(p.y) - wide * .4) / vec2(.075, .06);
    col *= 1. - .9 * exp(-dot(tire, tire));
    // The edge catches the light.
    col += LED * smoothstep(R - .007, R - .0025, r) * (.05 + .2 * pow(.5 + .5 * dot(normalize(seen), normalize(vec2(-.7, .6))), 3.));
    return col;
}
vec3 side(vec3 p) {
    float down = -p.z;
    float edge = dot(normalize(turned(p.xy, azimuth)), vec2(1., 0.));
    vec3 col = vec3(.011, .0125, .014) * (.4 + .6 * edge);
    float strip = smoothstep(.0095, .0115, down) * smoothstep(.0185, .0165, down);
    col += LED * (strip * .82 + .05 * exp(-abs(down - .014) / .007));
    return col;
}
vec3 ground(vec3 p) {
    float out1 = length(p.xy) - R;
    return HALL + LED * (.034 * exp(-out1 / .075) + .010 * exp(-out1 / .24)) * (1. - .75 * exp(-out1 / .012));
}
// How far a point is from the car, taken as a body and a cabin with round corners. Less than nothing is inside.
float solid(vec3 p, vec2 b, float low, float tall, float r) { float flat2 = box(p.xy, b, r), up2 = abs(p.z - (low + tall) * .5) - (tall - low) * .5; return length(max(vec2(flat2, up2) + .03, 0.)) + min(max(flat2, up2) + .03, 0.) - .03; }
// Two wheels and what they carry between them. The handlebar is left out: it has the dark hall behind it, not the platform.
float bike(vec3 p) {
    float r = high > .8 ? .11 : .145, wheel = max(length(vec2(abs(p.x) - .5 + r, p.z - r)) - r, abs(p.y) - .035);
    if (high > .8) return min(wheel, min(solid(p, vec2(.42, .07), .04, .15, .05), solid(vec3(p.x - .37 + p.z * .17, p.yz), vec2(.05, .045), 0., high, .04)));
    return min(wheel, min(solid(p, vec2(.33, .11), high * .12, high * .72, .08), solid(p + vec3(.03, 0., 0.), vec2(.4, .1), high * .45, high * .84, .08)));
}
float car(vec3 p) {
    if (two > .5) return bike(p);
    float belt = high * mix(.66, .46, smoothstep(.12, .5, p.x));
    return min(solid(p, vec2(.495, wide * .45), 0., belt, mix(.12, .17, step(0., p.x))), solid(p + vec3(.08, 0., 0.), vec2(.34, wide * .36), 0., high * .97, .12));
}
float covered(vec2 at) {
    vec2 uv = (at / size * 2. - 1.) * vec2(size.x / size.y, 1.) * lens;
    vec3 ray = normalize(ahead + uv.x * right + uv.y * up);
    float gone = max(0., length(eye) - .75), end = gone + 1.5, least = 1.;
    for (int i = 0; i < 28; i++) { float d = car(eye + ray * gone); least = min(least, d); if (least < -.01 || gone > end) break; gone += max(abs(d) * .8, .012); }
    return smoothstep(.05, -.008, least);
}
// The last number says how much of it is platform.
vec4 look(vec2 at) {
    vec2 uv = (at / size * 2. - 1.) * vec2(size.x / size.y, 1.) * lens;
    vec3 ray = normalize(ahead + uv.x * right + uv.y * up);
    vec3 col = HALL;
    if (ray.z < -.0005 && eye.z > 0.) {
        vec3 low = eye + ray * ((-H - eye.z) / ray.z);
        float away = length(low.xy);
        col = mix(ground(low) + thrown(low.xy) * .5, HALL, smoothstep(R, R * 2.1, away));
        vec3 high1 = eye + ray * (-eye.z / ray.z);
        if (length(high1.xy) < R) return vec4(top(high1, -ray) + thrown(high1.xy), 1.);
        float a = dot(ray.xy, ray.xy), b = dot(eye.xy, ray.xy), d = b * b - a * (dot(eye.xy, eye.xy) - R * R);
        if (d > 0.) { vec3 wall = eye + ray * ((-b - sqrt(d)) / a); if (wall.z < 0. && wall.z > -H) return vec4(side(wall), 1.); }
    }
    return vec4(col, 0.);
}
void main() {
    vec2 at = gl_FragCoord.xy;
    vec4 seen = (look(at + vec2(-.375, .125)) + look(at + vec2(.125, .375)) + look(at + vec2(.375, -.125)) + look(at + vec2(-.125, -.375))) * .25;
    vec2 uv = at / size * 2. - 1.;
    // A breath of light behind the car, so that the dark ones stand out.
    vec2 back = (uv - vec2(0., .05)) * vec2(2., 2.1);
    float hidden = alone < .5 && seen.b > HALL.b * 1.6 ? covered(at) : 0.; // where there is no light there is nothing to hide
    vec3 col = mix(seen.rgb, min(seen.rgb, HALL), hidden) + vec3(.0062, .0068, .0075) * max(0., exp(-dot(back, back)) - .02);
    // At the edges it has to be the color of the page: the light on the floor fades from far, the platform only at the very end. And from under the ground there is no platform.
    vec2 soft = smoothstep(vec2(1.), vec2(.45), abs(uv)), rim = smoothstep(vec2(1.), vec2(.92, .86), abs(uv));
    col = mix(HALL, col, mix(soft.x * soft.y, rim.x * rim.y, seen.a) * smoothstep(0., .02, eye.z));
    vec3 seen2 = pow(max(col, 0.), vec3(1. / 2.2));
    if (lamps > 0.) {
        vec2 p = uv * vec2(size.x / size.y, 1.) * lens; vec4 glow = vec4(0.);
        for (int i = 0; i < 4; i++) {
            for (int j = 0; j < 4; j++) { vec4 one = spot[i * 4 + j]; float more = one.w * halo(length(p - one.xy) * one.z, .5); if (i < 2) glow.x += more * 2.7; else glow.y += more; }
        }
        vec3 light = vec3(.84, .93, 1.) * glow.x + vec3(1., .035, .025) * glow.y;
        seen2 = 1. - (1. - seen2) * (1. - min(light * rim.x * rim.y, 1.));
    }
    float grain = fract(sin(dot(at, vec2(12.9898, 78.233))) * 43758.5453) - .5;
    gl_FragColor = vec4(seen2 + grain / 255., 1.);
}`;

// How many pixels of the screen to draw for each one of the page: all it has, up to a number that a phone or a laptop can keep turning.
const grain = (frame, most) => Math.min(3, window.devicePixelRatio || 1, Math.max(1.5, Math.sqrt(most / Math.max(1, frame.clientWidth * frame.clientHeight))));

// Platforms are built one after the other: the second one is the same program, and the browser has it from the first.
let queue = Promise.resolve();
const pause = (time) => new Promise((resolve) => { setTimeout(resolve, time); });

function plinth(frame, model) {
    const canvas = document.createElement("canvas");
    canvas.className = "turn__plinth";
    canvas.setAttribute("aria-hidden", "true");
    let gl = null;
    let works = true;
    const build = (...sources) => {
        const made = gl.createProgram();
        sources.forEach((source, i) => {
            const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            gl.attachShader(made, shader);
        });
        gl.linkProgram(made);
        return made;
    };
    const lamps = model.lamps ? ends(model.lamps) : null;
    let program = null;
    let lit = null;
    // The first time, opening the graphics card takes a moment too: it waits until the picture of the car is on screen.
    const make = () => {
        if (gl || !works) return;
        gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
        works = Boolean(gl?.getExtension("OES_standard_derivatives"));
        if (!works) return;
        program = build(VERTEX, `#extension GL_OES_standard_derivatives : enable\n${FRAGMENT}`);
        if (lamps) lit = build(LAMP_VERTEX, LAMP_FRAGMENT);
    };
    let left = false;
    // Asking for the result at once would hold the whole page for a quarter of a second or more. The graphics card builds it meanwhile, and it is asked whether it has finished.
    const finish = async () => {
        if (left) return false;
        make();
        const tell = works && gl.getExtension("KHR_parallel_shader_compile");
        const done = () => [program, lit].every((one) => !one || gl.getProgramParameter(one, tell.COMPLETION_STATUS_KHR));
        for (let tries = 0; works && !left && tries < 100 && !(tell ? done() : tries > 11); tries += 1) await pause(25);
        return works && !left;
    };
    let finished = null;
    let shape = null; // the picture of the lamps, when it arrives
    let woken = null;
    let at = null;
    const places = (made, names) => Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(made, name)]));
    const store = (data) => { const made = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, made); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return made; };
    let whole = null;
    let glass = null; // the surface of the lamps
    const prepare = () => {
        make();
        works = works && gl.getProgramParameter(program, gl.LINK_STATUS);
        if (!works) return;
        gl.useProgram(program);
        whole = { buffer: store(new Float32Array([-1, -1, 3, -1, -1, 3])), at: gl.getAttribLocation(program, "at") };
        at = places(program, ["size", "eye", "right", "up", "ahead", "lens", "azimuth", "wide", "high", "two", "alone", "R", "spot", "nose", "tail", "lamps"]);
        gl.uniform1f(at.wide, model.wide);
        gl.uniform1f(at.high, model.high);
        gl.uniform1f(at.two, model.kind ? 1 : 0);
        gl.uniform1f(at.alone, model.relief ? 1 : 0);
        if (!lamps || !gl.getProgramParameter(lit, gl.LINK_STATUS)) return;
        lamps.forEach((end, i) => { const [x, y, z] = end ? end.spots[0][2].at : [0, 0, -1]; gl.uniform3f(i ? at.tail : at.nose, x, Math.abs(y), end ? z + model.high / 2 : 0); });
        const { points, front, all } = surface(lamps);
        glass = { front, all, buffer: store(points), to: places(lit, ["eye", "right", "up", "ahead", "lens", "stand", "scale", "shape", "power", "open", "rear"]), at: ["at", "facing", "uv"].map((name) => gl.getAttribLocation(lit, name)) };
        picture(fileOf(model.id)).then((image) => {
            if (gl.isContextLost()) return;
            const made = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, made);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, image);
            gl.generateMipmap(gl.TEXTURE_2D);
            [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([what, how]) => gl.texParameteri(gl.TEXTURE_2D, what, how));
            shape = made;
            woken = wakes();
        }).catch(() => { /* without its picture the car stays with its lamps off */ });
    };
    const bind = (buffer, list, stride) => { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); let from = 0; list.forEach(([where, many]) => { if (where >= 0) { gl.enableVertexAttribArray(where); gl.vertexAttribPointer(where, many, gl.FLOAT, false, stride, from); } from += many * 4; }); };
    frame.prepend(canvas);
    let drawn = "";
    const shining = () => (shape ? power() * woken() : 0);
    return {
        // How much of the light of its lamps is on, from 0 to 1.
        light: shining,
        // Says when the graphics card has it, so that the first drawing does not hold the page, and whether it can.
        built: () => (finished ||= queue = queue.then(finish)),
        // The eye and the point it looks at, from the middle of the car, in its own axes.
        draw(eye, target, lens) {
            const thick = grain(frame, 1.6e6);
            const [w, h] = [Math.round(frame.clientWidth * thick), Math.round(frame.clientHeight * thick)];
            const light = shining();
            const now = [...eye, ...target, lens].map((value) => value.toFixed(5)).join() + model.size + w + "x" + h + light.toFixed(3);
            if (now === drawn || !w || !h || !works) return;
            if (!at) prepare();
            if (!at) return;
            drawn = now;
            if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
            const way = eye.map((value, axis) => target[axis] - value);
            const reach = Math.hypot(...way);
            const ahead = way.map((value) => value / reach);
            const flat = Math.hypot(ahead[0], ahead[1]) || 1e-6;
            const right = [ahead[1] / flat, -ahead[0] / flat, 0];
            const up = [right[1] * ahead[2], -right[0] * ahead[2], right[0] * ahead[1] - right[1] * ahead[0]];
            gl.useProgram(program);
            bind(whole.buffer, [[whole.at, 2]], 0);
            gl.uniform2f(at.size, w, h);
            gl.uniform3f(at.eye, eye[0], eye[1], eye[2] + model.high / 2);
            gl.uniform3f(at.right, ...right);
            gl.uniform3f(at.up, ...up);
            gl.uniform3f(at.ahead, ...ahead);
            gl.uniform1f(at.lens, lens);
            gl.uniform1f(at.R, RADIUS / model.size); // the same platform for both cars, so their sizes can be compared
            gl.uniform1f(at.azimuth, Math.atan2(-ahead[1], -ahead[0]));
            gl.uniform1f(at.lamps, light);
            if (light) {
                const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
                gl.uniform4fv(at.spot, lamps.flatMap((end) => [0, 1].flatMap((side) => {
                    if (!end) return new Array(16).fill(0);
                    const bright = light * seenFrom(end, side, eye);
                    return end.spots[side].flatMap((one) => { const to = one.at.map((value, axis) => value - eye[axis]); const deep = dot(to, ahead); return [dot(to, right) / deep, dot(to, up) / deep, deep, bright * one.light]; });
                })));
            }
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            if (!light) return;
            // The lamps themselves, over everything else as light.
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
            gl.useProgram(lit);
            const { to } = glass;
            bind(glass.buffer, [[glass.at[0], 3], [glass.at[1], 3], [glass.at[2], 2]], 32);
            gl.uniform3f(to.eye, ...eye);
            gl.uniform3f(to.right, ...right);
            gl.uniform3f(to.up, ...up);
            gl.uniform3f(to.ahead, ...ahead);
            gl.uniform2f(to.lens, (lens * w) / h, lens);
            gl.uniform4f(to.stand, 0, 0, 1, 0);
            gl.uniform3f(to.scale, 1, 0, 1);
            gl.uniform1f(to.power, Math.min(1, light * 1.6) * 1.5);
            gl.uniform1f(to.open, light);
            gl.uniform1f(to.rear, 0);
            gl.drawArrays(gl.TRIANGLES, 0, glass.front);
            gl.uniform1f(to.power, Math.min(1, light * 1.6));
            gl.uniform1f(to.rear, 1);
            gl.drawArrays(gl.TRIANGLES, glass.front, glass.all - glass.front);
            gl.disable(gl.BLEND);
        },
        gone() { left = true; gl?.getExtension("WEBGL_lose_context")?.loseContext(); }
    };
}

export { plinth, grain, RADIUS, DEEP };
