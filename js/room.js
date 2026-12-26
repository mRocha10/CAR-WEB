// The room with all the cars of a brand: what is drawn. js/exhibit.js decides where the camera goes and what the page says.
// The room is a single shader: a polished floor, plaster walls, a ring of light over each car and the name of the brand at the end. Nothing in it is a picture.
// The cars are pictures of their 3D models, taken from every place the camera goes through (js/track.js). Each one is put on a rough relief of a car, so that between two pictures it still turns as a solid thing would.
import { SIDE, STEP, EYE, STOP, SHOTS, BEST, FAR, shot, inRoom } from "./track.js";
import { ends, surface, picture, seenFrom, LAMP_VERTEX, LAMP_FRAGMENT, GLOW } from "./lamps.js";

const WALL = 8.8; // from the middle of the room to each side wall
const TALL = 5.4;
const LAMP = 3.55; // how high the rings hang
const COLS = 30;
const ROWS = 16;
const MOST = 24; // cars in a room

const ROOM_VERTEX = `#version 300 es
in vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }`;
const ROOM_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size, lens, sign2; uniform float px; uniform vec3 eye, right, up, ahead; uniform float end, first, base; uniform int count; uniform float on[${MOST}]; uniform vec4 body[${MOST}]; // length, width, height and the ring in the floor
uniform vec4 beam[${MOST}]; // its headlights: how far ahead of its middle, how far to each side, how high, and how much of their light is on
uniform sampler2D name;
uniform float dusk; // the room goes a little darker when the cars have their lights on
out vec4 color;
const float SIDE = ${SIDE.toFixed(3)}, STEP = ${STEP.toFixed(3)}, WALL = ${WALL.toFixed(3)}, TALL = ${TALL.toFixed(3)}, LAMP = ${LAMP.toFixed(3)};
const float RING = 2.15;
const vec3 HALL = vec3(.000493, .000638, .000805); // --hall, without the curve of the screen
const vec3 LED = vec3(1., .955, .89), WASH = vec3(1., .925, .84), COOL = vec3(.80, .90, 1.);

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
float cloud(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .28 + noise(p * 4.7 + 3.) * .22; }

// The cars stand one on each side in turn. This finds the one on a side that is nearest to a point along the room, or the one after it.
int near(float side, float y, float next) {
    float odd = side * first > 0. ? 0. : 1., at = (y / STEP - odd) / 2., low = round(at);
    if (next > 0.) low += at > low ? 1. : -1.;
    return int(low * 2. + odd);
}
float lit(int i) { return i < 0 || i >= count ? 0. : on[i]; }
vec2 spot(float side, int i) { return vec2(side * SIDE, float(i) * STEP); }

// How close a line of sight passes to a circle that lies flat, and how far away that happens.
vec2 circle(vec3 from, vec3 ray, vec2 middle, float r, float z) {
    vec2 q = from.xy + ray.xy * ((z - from.z) / ray.z) - middle;
    vec3 on1 = vec3(middle + r * normalize(q), z);
    for (int k = 0; k < 2; k++) { vec2 w = (from + ray * max(0., dot(on1 - from, ray))).xy - middle; on1.xy = middle + r * normalize(w); }
    vec3 way = on1 - from; float t = dot(way, ray);
    return vec2(length(way - ray * t), t);
}
// A thin line of light of this thickness, seen through something this blurred. However thin it gets, it keeps its light.
float line(vec2 seen, float thick, float soft) { float wide = max(thick, soft * max(seen.y, 0.)); return seen.y < 0. ? 0. : min(1., thick / wide * 1.6) * exp(-pow(seen.x / wide, 2.)); }

// The rings that hang over the cars, as the eye sees them: a thin bright tube and the glow around it.
vec3 rings(vec3 from, vec3 ray, float soft) {
    if (ray.z < -.12) return vec3(0.);
    vec3 way = vec3(ray.xy, max(ray.z, .004));
    float sum = 0.;
    for (int i = 0; i < count; i++) {
        if (on[i] <= 0. || float(i) * STEP - from.y < -RING) continue;
        vec2 seen = circle(from, way, vec2((i % 2 == 0 ? first : -first) * SIDE, float(i) * STEP), RING, LAMP);
        float turn = seen.x / max(seen.y, .5) + max(0., .004 - ray.z);
        sum += on[i] * ((ray.z > .004 ? line(seen, .03, soft) * 5. : 0.) + (.15 * exp(-turn * 38.) + .022 * exp(-turn * 8.)) * smoothstep(70., 8., seen.y));
    }
    return LED * sum;
}
// The same rings in the polish of the floor, which smears them towards the eye.
vec3 shine(vec3 from, vec3 ray, float soft) {
    if (ray.z < .004) return vec3(0.);
    float gone = (LAMP - from.z) / ray.z, flat2 = length(ray.xy), sum = 0.;
    vec2 p = from.xy + ray.xy * gone, dir = ray.xy / max(flat2, 1e-4);
    float across = soft * gone, along = .12 + across * (.6 / ray.z);
    for (int s = -1; s < 2; s += 2) for (int k = 0; k < 2; k++) {
        int i = near(float(s), p.y, float(k)); float power = lit(i); if (power <= 0.) continue;
        vec2 d = p - spot(float(s), i); float a = dot(d, dir), b = dot(d, vec2(-dir.y, dir.x));
        float half2 = sqrt(max(RING * RING - b * b, .5));
        vec2 to = vec2(a - half2, a + half2) / along;
        sum += power * smoothstep(RING + across, RING - across - .15, abs(b)) * (RING / half2) * (exp(-to.x * to.x) + exp(-to.y * to.y)) / (along + .35);
    }
    return LED * sum * .62;
}
// How much light falls on a point of the floor.
float pool(vec2 p) {
    float sum = 0.;
    for (int s = 0; s < 2; s++) { float side = s == 0 ? -1. : 1.; for (int k = 0; k < 2; k++) { int i = near(side, p.y, float(k)); vec2 d = p - spot(side, i); float r = dot(d, d); sum += lit(i) * (.95 * exp(-r / 5.) + .36 * exp(-r / 20.)); } }
    return sum;
}
// The light of the rings and of the strip along the top of the wall, on the wall. blur takes away the thin joints.
vec3 wall(float side, vec2 p, float fine) {
    int i = near(side, p.x, 0.);
    float power = mix(lit(near(side, p.x, 1.)), lit(i), smoothstep(-.1, .1, .5 - abs(p.x - float(i) * STEP) / (2. * STEP)) ) * .82 + .18 * base;
    float along = p.x - float(i) * STEP, down = TALL - p.y;
    float wash = .85 * exp(-down / 1.15) + .34 * exp(-down / 3.4) * (.6 + .4 * cos(along / STEP * 3.14159));
    float bounce = .10 * exp(-p.y / 1.1);
    vec3 col = vec3(.46, .455, .45) * (WASH * wash * power + LED * bounce * power);
    // Big plaster panels, with a dark gap between them.
    float gap = abs(abs(along) - STEP);
    col *= mix(1., .25 + .75 * smoothstep(.02, .02 + .012 + fine, gap), smoothstep(.12, .01, fine));
    col *= mix(1., .9 + .2 * cloud(p * vec2(.9, 1.3) + side * 9.), step(fine, .5));
    col *= 1. - .55 * exp(-p.y / .22);
    float strip = .045 + fine; // the strip of light along the top
    col += WASH * 1.1 * power * min(1., .06 / strip) * exp(-pow((down - .10) / strip, 2.));
    return col;
}
vec3 back(vec2 p, float soft, float blur) {
    float down = TALL - p.y, power = .18 * base + .82 * lit(count - 1);
    vec3 col = vec3(.42, .416, .41) * WASH * (.72 * exp(-down / 1.1) + .15 * exp(-down / 4.)) * power;
    col *= 1. - .55 * exp(-p.y / .25);
    vec2 uv = vec2(p.x, p.y - 2.55) / sign2 + .5;
    vec2 off = max(abs(uv - .5) - .5, 0.) * sign2;
    float text = 0.;
    if (blur <= 0.) text = length(off) > 0. ? 0. : textureLod(name, vec2(uv.x, 1. - uv.y), soft).r;
    else { float gap = min(blur * .8, .34), lod = clamp(log2(gap * 1024. / sign2.x) + .4, 4., 6.); for (int k = -2; k <= 2; k++) { float v = 1. - uv.y + float(k) * gap / sign2.y; text += textureLod(name, vec2(uv.x, clamp(v, 0., 1.)), lod).r * (.32 - .09 * abs(float(k))) * .8 * step(abs(uv.x - .5), .5); } }
    // The glow around the letters: the sign, very blurred. Four places, so that the big pixels of a small copy do not show.
    vec2 at = clamp(vec2(uv.x, 1. - uv.y), 0., 1.), far = vec2(.011, .044); float glow = 0.;
    for (int k = 0; k < 4; k++) glow += textureLod(name, at + far * vec2(k < 2 ? -1. : 1., k % 2 == 0 ? -1. : 1.), 4.6).r;
    glow *= .25 * exp(-length(off) * 1.4);
    return col + LED * base * (text * 1.9 + glow * .22);
}
// What there is above the floor in a direction: walls, end and ceiling. soft: how blurred, from 0 for the eye.
vec3 around(vec3 from, vec3 ray, float soft, out float t) {
    float side = ray.x < 0. ? -1. : 1.;
    float tw = (side * WALL - from.x) / (abs(ray.x) < 1e-5 ? side * 1e-5 : ray.x);
    float te = ray.y > 1e-5 ? (end - from.y) / ray.y : 1e6;
    float tc = ray.z > 1e-5 ? (TALL - from.z) / ray.z : 1e6;
    float ts = min(tw, te);
    t = min(ts, tc);
    // How much of what is seen is wall and how much ceiling. In the floor that edge is soft.
    float tall = from.z + ray.z * ts, edge = .004 + soft * ts * 4., walls = smoothstep(-edge, edge, TALL - tall);
    vec3 col = vec3(0.);
    if (walls > 0.) {
        vec3 p = from + ray * ts; p.z = min(p.z, TALL);
        if (ts == tw) col = wall(side, p.yz, soft * ts * 2. + .0012 * ts); else col = back(p.xz, max(0., log2(ts * px * 1024. / sign2.x)), soft * ts);
        col *= walls;
    }
    if (walls < 1.) {
        // The ceiling is dark, with the rings glowing on it.
        vec3 p = from + ray * tc; float sum = 0.;
        for (int s = -1; s < 2; s += 2) for (int k = 0; k < 2; k++) { int i = near(float(s), p.y, float(k)); vec2 d = p.xy - spot(float(s), i); sum += lit(i) * .075 * exp(-dot(d, d) / 7.5); }
        vec3 top = LED * sum * .6 + WASH * .10 * base * exp(-max(WALL - abs(p.x), 0.) / .8);
        float beam = abs(fract(p.y / STEP) - .5);
        top *= .82 + .18 * smoothstep(.0, .03 + soft, abs(beam - .25));
        col += top * (1. - walls);
    }
    return col;
}
void main() {
    vec2 uv = gl_FragCoord.xy / size * 2. - 1.;
    vec3 ray = normalize(ahead + uv.x * lens.x * right + uv.y * lens.y * up);
    float t; vec3 col = around(eye, ray, 0., t);
    float tf = ray.z < -1e-4 ? -eye.z / ray.z : 1e6;
    if (tf < t) {
        t = tf;
        vec3 p = eye + ray * tf;
        float fade = 1. / (1. + tf * .05);
        float rough = cloud(p.xy * .55), fine = noise(p.xy * 9.) * fade;
        float light = pool(p.xy);
        col = vec3(.062, .062, .063) * (.72 + .5 * rough + .1 * fine) * (LED * light + .10 * base * WASH);
        // Big slabs with thin joints.
        vec2 slab = abs(fract(vec2(p.x / 3.2 + .5, p.y / STEP)) - .5) * vec2(3.2, STEP);
        float joint = min(slab.x, slab.y);
        joint = 1. - smoothstep(.004, .004 + max(.006, px * tf * 2.), .5 * 0. + joint);
        // The polish: at a low angle the floor is almost a mirror.
        vec3 bent = normalize(reflect(ray, vec3(0., 0., 1.)) + vec3((rough - .5) * .004, 0., 0.));
        float bare = 1. - max(-ray.z, 0.), gloss = .045 + .62 * pow(bare, 5.);
        gloss *= .78 + .42 * rough;
        float blur = .016 + .022 * rough, tr;
        vec3 seen = around(p, bent, blur, tr) + shine(p, bent, blur);
        // The cars hide the lights behind them.
        float dark = 1., thrown = 0.;
        for (int s = 0; s < 2; s++) { float side = s == 0 ? -1. : 1.; int i = near(side, p.y, 0.); if (i < 0 || i >= count) continue;
            // In the axes of the car: its body as a soft box on the floor.
            vec2 d = p.xy - spot(side, i); vec2 nose = vec2(-side * ${Math.sin(Math.PI / 3).toFixed(5)}, -.5);
            vec2 q = abs(vec2(dot(d, nose), dot(d, vec2(-nose.y, nose.x)))) - body[i].xy * .5 + .35;
            float gap = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .35;
            dark *= mix(.4, 1., smoothstep(-.35, .7, gap));
            // The ring set in the floor around each car.
            vec2 edge = circle(eye, ray, spot(side, i), body[i].w, 0.);
            col += COOL * lit(i) * (line(edge, .012, px) * .95 + (.035 * exp(-edge.x / .10) + .012 * exp(-edge.x / .4)) * smoothstep(1., .78, abs(p.y - float(i) * STEP) / STEP));
        }
        // The headlights on the floor: two pools for each car, that open as they go and join. They cross the aisle and come toward the door.
        for (int k = 0; k < 3; k++) { int j = int(ceil((p.y - 1.9) / ${STEP.toFixed(1)})) + k; if (j < 0 || j >= count || beam[j].w <= 0.) continue;
            float side = j % 2 == 0 ? first : -first; vec2 nose = vec2(-side * ${Math.sin(Math.PI / 3).toFixed(5)}, -.5), e = p.xy - spot(side, j);
            float a = dot(e, nose) - beam[j].x, b = dot(e, vec2(-nose.y, nose.x)), far = max(a, 0.), wide2 = .22 + .22 * far, out2 = beam[j].y + .04 * far;
            float one = exp(-min(pow((b - out2) / wide2, 2.), 30.)) + exp(-min(pow((b + out2) / wide2, 2.), 30.));
            thrown += beam[j].w * one * smoothstep(-.1, .7, a) * exp(-far / 1.7) * smoothstep(1.9, .6, e.y) * smoothstep(-7., -4.5, e.y);
        }
        col += vec3(.93, .97, 1.) * thrown * .62 / dusk * (.8 + .35 * rough);
        col = col * dark * (1. - .35 * joint) + seen * gloss * (1. - .5 * joint) * mix(.6, 1., dark);
    }
    col += rings(eye, ray, px * .75);
    col = mix(col, vec3(.010, .0105, .011) * base, 1. - exp(-t / 70.));
    // As a camera would develop it.
    col = col * 1.15 * dusk; col = (col * (2.51 * col + .03)) / (col * (2.43 * col + .59) + .14);
    float grain = hash(gl_FragCoord.xy * .713) - .5;
    color = vec4(pow(max(max(col, 0.), HALL), vec3(1. / 2.2)) + grain / 255., 1.);
}`;

const CAR_VERTEX = `#version 300 es
in vec3 at; in vec2 uv;
uniform vec3 eye, right, up, ahead; uniform vec2 lens; uniform vec4 stand; uniform float mirror;
out vec2 seen; out float high; out float deep;
void main() {
    vec3 p = vec3(at.x * stand.z - at.y * stand.w + stand.x, at.x * stand.w + at.y * stand.z + stand.y, at.z);
    high = p.z; p.z *= mirror;
    vec3 way = p - eye; float z = dot(way, ahead);
    deep = length(way); seen = uv;
    gl_Position = vec4(dot(way, right) / lens.x, dot(way, up) / lens.y, z * .5, z);
}`;
const CAR_FRAGMENT = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2DArray views; uniform float layer, part, light, mirror, blur;
in vec2 seen; in float high; in float deep;
out vec4 color;
void main() {
    vec4 c;
    if (mirror > 0.) c = texture(views, vec3(seen, layer), -.35);
    else {
        // In the floor: softer the higher it is, and gone before the roof.
        float lod = blur + 2.2 * clamp(high, 0., 1.4); vec2 far = vec2(.004, .010) * (1. + 2. * max(high, 0.));
        c = (textureLod(views, vec3(seen, layer), lod) * 2. + textureLod(views, vec3(seen + far, layer), lod) + textureLod(views, vec3(seen - far, layer), lod) + textureLod(views, vec3(seen + far * vec2(-1., 1.), layer), lod) + textureLod(views, vec3(seen + far * vec2(1., -1.), layer), lod)) / 6.;
        c *= smoothstep(-.02, .06, high) * .62 * pow(1. - clamp(high / .95, 0., 1.), 1.4);
    }
    c.rgb *= light;
    float haze = 1. - exp(-deep / 70.);
    c.rgb = mix(c.rgb, vec3(.10, .103, .106) * light * c.a, haze * .8);
    color = c * part;
}`;

// The glow around the headlights of a car.
const AURA_FRAGMENT = `precision highp float;
uniform vec2 size, lens; uniform vec4 spot[8]; uniform float most;
${GLOW}
void main() {
    vec2 p = (gl_FragCoord.xy / size * 2. - 1.) * lens; float sum = 0.;
    for (int i = 0; i < 8; i++) sum += spot[i].w * halo(length(p - spot[i].xy) * spot[i].z, .42);
    gl_FragColor = vec4(min(vec3(.84, .93, 1.) * sum * most, 1.), 1.);
}`;
const REACH = 0.55; // how far that glow goes, in lengths of the car
const DUSK = 0.3; // how much darker the room is with every headlight on

const minus = (a, b) => a.map((value, axis) => value - b[axis]);

/* The relief the pictures are put on */
const box = (x, y, [w, d], r) => { const [a, b] = [Math.abs(x) - w + r, Math.abs(y) - d + r]; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
const solid = (flat, z, low, top) => { const [a, b] = [flat + 0.12, Math.abs(z - (low + top) / 2) - (top - low) / 2 + 0.12]; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 0.12; };
// A body and a cabin with round corners, in meters.
const bulk = ([long, wide, high], [x, y, z]) => Math.min(
    solid(box(x, y, [long / 2, wide / 2 - 0.06], 0.45), z, 0.12, high * 0.62),
    solid(box(x + long * 0.07, y, [long * 0.3, wide * 0.38], 0.4), z, 0.3, high * 0.99)
);
function relief(size, view) {
    const points = new Float32Array(COLS * ROWS * 5);
    for (let row = 0, n = 0; row < ROWS; row += 1) for (let col = 0; col < COLS; col += 1) {
        const [u, v] = [col / (COLS - 1), row / (ROWS - 1)];
        const way = view.ahead.map((value, axis) => value + view.right[axis] * (u * 2 - 1) * view.half[0] + view.up[axis] * (1 - v * 2) * view.half[1]);
        const long = Math.hypot(...way);
        const ray = way.map((value) => value / long);
        const middle = Math.hypot(...minus(view.target, view.eye));
        const ground = ray[2] < -1e-4 ? -view.eye[2] / ray[2] : Infinity;
        // It walks along the line of sight until it touches the car. If it misses, it stays where it passed closest.
        let gone = Math.max(0.2, middle - 4);
        let [least, best] = [Infinity, gone];
        for (let step = 0; step < 40; step += 1) {
            const away = bulk(size, view.eye.map((value, axis) => value + ray[axis] * gone));
            if (away < least) { least = away; best = gone; }
            if (away < 0.01 || gone > middle + 4) break;
            gone += Math.max(0.02, away * 0.9);
        }
        const deep = Math.min(best, ground);
        points.set([...view.eye.map((value, axis) => value + ray[axis] * deep), u, v], n);
        n += 5;
    }
    return points;
}

const program = (gl, vertex, fragment) => {
    const made = gl.createProgram();
    [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([kind, source]) => { const shader = gl.createShader(kind); gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(made, shader); });
    gl.bindAttribLocation(made, 0, "at");
    gl.bindAttribLocation(made, 1, "uv");
    gl.bindAttribLocation(made, 2, "facing");
    gl.linkProgram(made);
    return made;
};
const places = (gl, made) => { const found = {}; for (let i = 0; i < gl.getProgramParameter(made, gl.ACTIVE_UNIFORMS); i += 1) { const { name } = gl.getActiveUniform(made, i); found[name.replace("[0]", "")] = gl.getUniformLocation(made, name); } return found; };

// cars: [{ side, size: [long, wide, high] }]. word: what is written at the end of the room.
export function room(canvas, cars, word) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) return null;
    const slow = gl.getExtension("KHR_parallel_shader_compile");
    const hall = program(gl, ROOM_VERTEX, ROOM_FRAGMENT);
    const auto = program(gl, CAR_VERTEX, CAR_FRAGMENT);
    const glass = program(gl, LAMP_VERTEX, LAMP_FRAGMENT);
    const aura = program(gl, ROOM_VERTEX.replace("#version 300 es\nin", "attribute"), AURA_FRAGMENT);
    const all = [hall, auto, glass, aura];
    const end = (cars.length - 1) * STEP + 8.5;
    let ready = false;
    let [h, a, l, u] = [];
    const lights = new Float32Array(MOST);
    const lamps = new Float32Array(MOST); // how much of its headlights is on
    const beams = new Float32Array(MOST * 4);
    const kept = cars.map(() => ({ views: null, near: null, mesh: [], lamps: null }));
    const flat = gl.createVertexArray();
    const order = gl.createBuffer();
    let sign;
    let signSize = [6, 1.5];

    function write() {
        const pen = document.createElement("canvas").getContext("2d");
        const font = '700 200px "Mona Sans", system-ui, sans-serif';
        pen.font = font;
        pen.fontStretch = "expanded";
        const wide = pen.measureText(word).width;
        pen.canvas.width = 1024;
        pen.canvas.height = 256;
        const fit = Math.min(1, 940 / wide);
        pen.font = font.replace("200px", `${Math.round(200 * fit)}px`);
        pen.fontStretch = "expanded";
        pen.fillStyle = "#000";
        pen.fillRect(0, 0, 1024, 256);
        pen.fillStyle = "#fff";
        pen.textAlign = "center";
        pen.textBaseline = "middle";
        pen.fillText(word, 512, 134);
        const tall = 6.4 / Math.max(3.2, (wide * fit) / 200 / fit * 0.72); // short names do not get huge letters
        // In a short room the end is so close that a long name would run off the screen.
        const long = Math.min(9.5, 4 * tall) * (cars.length < 4 ? 0.78 : 1);
        signSize = [long, long / 4];
        sign = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, sign);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pen.canvas);
        gl.generateMipmap(gl.TEXTURE_2D);
        [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([what, how]) => gl.texParameteri(gl.TEXTURE_2D, what, how));
    }
    function prepare() {
        if (!all.every((made) => gl.getProgramParameter(made, gl.LINK_STATUS))) { console.warn(...all.map((made) => gl.getProgramInfoLog(made))); return false; }
        [h, a, l, u] = all.map((made) => places(gl, made));
        gl.bindVertexArray(flat);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindVertexArray(null);
        const list = [];
        for (let row = 0; row < ROWS - 1; row += 1) for (let col = 0; col < COLS - 1; col += 1) { const n = row * COLS + col; list.push(n, n + COLS, n + 1, n + 1, n + COLS, n + COLS + 1); }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(list), gl.STATIC_DRAW);
        write();
        gl.useProgram(hall);
        gl.uniform1f(h.end, end);
        gl.uniform1i(h.count, cars.length);
        gl.uniform1f(h.first, cars[0].side);
        gl.uniform4fv(h.body, new Float32Array(MOST * 4).map((_, i) => { const { size } = cars[i >> 2] || { size: [0, 0, 0] }; return size[i % 4] ?? size[0] / 2 + 0.52; }));
        ready = true;
        return true;
    }
    // The relief of one picture of one car, made the first time it is needed.
    function mesh(index, view) {
        const own = kept[index].mesh;
        if (own[view]) return own[view];
        const made = gl.createVertexArray();
        gl.bindVertexArray(made);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, relief(cars[index].size, shot(view, cars[index].side, cars[index].size)), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
        own[view] = made;
        return made;
    }
    const store = (w, tall, layers) => {
        const made = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, made);
        gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(Math.max(w, tall))) + 1, gl.RGBA8, w, tall, layers);
        [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([what, how]) => gl.texParameteri(gl.TEXTURE_2D_ARRAY, what, how));
        return made;
    };
    const frame = () => new Promise(requestAnimationFrame);
    // The headlights of a car, over its picture: their shape, and the glow around them. mirror: 1, or -1 for the polish of the floor.
    function shine(index, { eye, right, up, ahead, lens }, mirror) {
        const { size: [long, , high], side } = cars[index];
        const own = kept[index].lamps;
        const light = lamps[index] * Math.min(1, lights[index] * 1.5);
        if (!own || light < 0.004) return;
        const [x, y] = [side * SIDE, index * STEP];
        const [cos, sin] = inRoom(side, 1, 0);
        const way = [eye[0] - x, eye[1] - y];
        const seen = [way[0] * cos + way[1] * sin, way[1] * cos - way[0] * sin, eye[2] - high / 2].map((value) => value / long);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
        gl.disable(gl.CULL_FACE);
        gl.useProgram(glass);
        gl.uniform2f(l.lens, ...lens);
        gl.uniform3f(l.eye, ...eye);
        gl.uniform3f(l.right, ...right);
        gl.uniform3f(l.up, ...up);
        gl.uniform3f(l.ahead, ...ahead);
        gl.uniform4f(l.stand, x, y, cos, sin);
        gl.uniform3f(l.scale, long, high / 2, mirror);
        gl.uniform1f(l.power, Math.min(1, light * 1.6) * (mirror < 0 ? 0.45 : 1.7));
        gl.uniform1f(l.open, lamps[index]);
        gl.uniform1f(l.rear, 0);
        gl.uniform1f(l.soft, mirror < 0 ? 4 : 0);
        gl.bindTexture(gl.TEXTURE_2D, own.shape);
        gl.bindVertexArray(own.mesh);
        gl.drawArrays(gl.TRIANGLES, 0, own.front);
        // The glow is worked out only around the lamps.
        const box = [1, 1, -1, -1];
        const spots = own.end.spots.flatMap((places2, which) => {
            const bright = light * seenFrom(own.end, which, seen);
            return places2.flatMap((one) => {
                const [px, py, pz] = one.at.map((value) => value * long);
                const to = minus([x + px * cos - py * sin, y + px * sin + py * cos, (pz + high / 2) * mirror], eye);
                const deep = to.reduce((sum, value, n) => sum + value * ahead[n], 0);
                if (deep < 0.4) return [0, 0, 1, 0];
                const at = [right, up].map((axis) => axis.reduce((sum, value, n) => sum + value * to[n], 0) / deep);
                const reach = (REACH * long) / deep;
                at.forEach((value, n) => { box[n] = Math.min(box[n], (value - reach) / lens[n]); box[n + 2] = Math.max(box[n + 2], (value + reach) / lens[n]); });
                return [...at, deep / long, bright * one.light];
            });
        });
        const [left, low, wide, tall] = [box[0], box[1], box[2] - box[0], box[3] - box[1]].map((value, n) => Math.round((n < 2 ? (Math.max(-1, value) + 1) / 2 : Math.min(2, value) / 2) * (n % 2 ? canvas.height : canvas.width)));
        if (wide > 0 && tall > 0) {
            gl.enable(gl.SCISSOR_TEST);
            gl.scissor(left, low, wide, tall);
            gl.useProgram(aura);
            gl.uniform2f(u.size, canvas.width, canvas.height);
            gl.uniform2f(u.lens, ...lens);
            gl.uniform1f(u.most, mirror < 0 ? 0.9 : 3.6);
            gl.uniform4fv(u.spot, spots);
            gl.bindVertexArray(flat);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.disable(gl.SCISSOR_TEST);
        }
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        if (mirror < 0) gl.enable(gl.CULL_FACE);
        gl.useProgram(auto);
    }
    return {
        cars, end, lights, lamps,
        // The graphics card prepares the shaders on its own time. Without this, the first picture of the room stops the page for half a second.
        async warm() {
            for (let tries = 0; slow && tries < 600 && !gl.isContextLost() && !all.every((made) => gl.getProgramParameter(made, slow.COMPLETION_STATUS_KHR)); tries += 1) await frame();
            if (gl.isContextLost() || (!ready && !prepare())) return false;
            // Some cards finish their work with the first picture, so it is drawn now, in the dark.
            this.draw({ eye: [0, -STOP, EYE], ahead: [0, 1, 0], right: [1, 0, 0], up: [0, 0, 1], lens: [0.5, 0.5] }, 0);
            await frame();
            return true;
        },
        gone: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
        lost: () => gl.isContextLost(),
        // Every picture of a car, one under another in one file. They go to the graphics card a few at a time, so that the walk does not stop.
        async take(index, file, { near = false } = {}) {
            const answer = await fetch(file);
            if (!answer.ok) throw new Error(`no ${file}`);
            const whole = await createImageBitmap(await answer.blob(), { premultiplyAlpha: "premultiply" });
            if (gl.isContextLost()) return;
            const layers = near ? 1 : SHOTS;
            const tall = whole.height / layers;
            const made = store(whole.width, tall, layers);
            for (let layer = 0; layer < layers; layer += 1) {
                const one = near ? whole : await createImageBitmap(whole, 0, layer * tall, whole.width, tall, { premultiplyAlpha: "premultiply" });
                gl.bindTexture(gl.TEXTURE_2D_ARRAY, made);
                gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
                gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, whole.width, tall, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
                one.close();
                mesh(index, near ? BEST : layer);
                gl.bindVertexArray(null);
                await frame();
            }
            gl.bindTexture(gl.TEXTURE_2D_ARRAY, made);
            gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
            if (!near) whole.close();
            const old = kept[index][near ? "near" : "views"];
            if (old) gl.deleteTexture(old);
            kept[index][near ? "near" : "views"] = made;
        },
        // Its headlights. data: where they are (content/lamps.json).
        async dress(index, data, file) {
            const own = ends(data)[0];
            if (!own) return;
            const image = await picture(file);
            if (gl.isContextLost()) return;
            const { points, front } = surface([own, null]);
            const made = gl.createVertexArray();
            gl.bindVertexArray(made);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
            [[0, 3, 0], [2, 3, 12], [1, 2, 24]].forEach(([where, many, from]) => { gl.enableVertexAttribArray(where); gl.vertexAttribPointer(where, many, gl.FLOAT, false, 32, from); });
            gl.bindVertexArray(null);
            const shape = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, shape);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, image);
            gl.generateMipmap(gl.TEXTURE_2D);
            [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([what, how]) => gl.texParameteri(gl.TEXTURE_2D, what, how));
            const { size: [long, , high] } = cars[index];
            const [x, y, z] = own.spots[0][2].at;
            beams.set([x * long, Math.abs(y) * long, z * long + high / 2, 0], index * 4);
            kept[index].lamps = { end: own, mesh: made, front, shape };
        },
        leave(index) { if (kept[index].near) { gl.deleteTexture(kept[index].near); kept[index].near = null; } },
        has: (index, what = "views") => Boolean(kept[index][what]),
        // Where a point of the room falls on the canvas, from -1 to 1, and how far it is.
        project([x, y, z], { eye, right, up, ahead, lens }) { const way = minus([x, y, z], eye); const [r, u, d] = [right, up, ahead].map((axis) => axis.reduce((sum, value, n) => sum + value * way[n], 0)); return [r / d / lens[0], u / d / lens[1], d]; },
        // eye, right, up, ahead and lens (half of what it takes in, across and up). base: how much of the light of the room itself is on.
        draw({ eye, right, up, ahead, lens }, base) {
            if (!ready && !prepare()) return false;
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.disable(gl.BLEND);
            gl.useProgram(hall);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, sign);
            gl.uniform2f(h.size, canvas.width, canvas.height);
            [h, a].forEach((to, n) => {
                if (n) gl.useProgram(auto);
                gl.uniform2f(to.lens, ...lens);
                gl.uniform3f(to.eye, ...eye);
                gl.uniform3f(to.right, ...right);
                gl.uniform3f(to.up, ...up);
                gl.uniform3f(to.ahead, ...ahead);
            });
            gl.useProgram(hall);
            gl.uniform2f(h.sign2, ...signSize);
            gl.uniform1f(h.px, (2 * lens[1]) / canvas.height);
            gl.uniform1f(h.base, base);
            gl.uniform1fv(h.on, lights);
            cars.forEach((_, index) => { beams[index * 4 + 3] = kept[index].lamps ? lamps[index] * Math.min(1, lights[index] * 1.5) : 0; });
            gl.uniform4fv(h.beam, beams);
            const dusk = 1 - DUSK * cars.reduce((sum, _, index) => sum + beams[index * 4 + 3], 0) / cars.length;
            gl.uniform1f(h.dusk, dusk);
            gl.bindVertexArray(flat);
            gl.drawArrays(gl.TRIANGLES, 0, 3);

            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.useProgram(auto);
            const list = cars.map((car, index) => ({ car, index, away: index * STEP - eye[1] })).filter(({ index, away }) => kept[index].views && away > 1.2 && lights[index] > 0.004).sort((one, two) => two.away - one.away);
            for (const mirror of [-1, 1]) {
                gl.uniform1f(a.mirror, mirror);
                if (mirror < 0) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE);
                gl.cullFace(gl.FRONT);
                for (const { car, index, away } of list) {
                    // Between which two pictures the camera is, by angle.
                    let next = FAR.findIndex((far) => far <= away);
                    if (next < 0) next = SHOTS - 1;
                    const angle = (far) => Math.atan(SIDE / far);
                    const before = Math.max(0, next - 1);
                    const part = next === before ? 1 : Math.min(1, Math.max(0, (angle(away) - angle(FAR[before])) / (angle(FAR[next]) - angle(FAR[before]))));
                    const soft = part * part * (3 - 2 * part);
                    const [cos, sin] = inRoom(car.side, 1, 0);
                    gl.uniform4f(a.stand, car.side * SIDE, index * STEP, cos, sin);
                    gl.uniform1f(a.light, Math.min(1, lights[index]) * dusk ** 0.45);
                    [[before, 1], [next, soft]].forEach(([view, weight], turn) => {
                        if (weight < 0.004 || (!turn && soft > 0.996)) return;
                        const near = mirror > 0 && view === BEST && kept[index].near;
                        gl.bindTexture(gl.TEXTURE_2D_ARRAY, near || kept[index].views);
                        gl.uniform1f(a.layer, near ? 0 : view);
                        gl.uniform1f(a.part, weight);
                        gl.uniform1f(a.blur, 1.2);
                        gl.bindVertexArray(mesh(index, view));
                        gl.drawElements(gl.TRIANGLES, (COLS - 1) * (ROWS - 1) * 6, gl.UNSIGNED_SHORT, 0);
                    });
                    shine(index, { eye, right, up, ahead, lens }, mirror);
                }
            }
            gl.bindVertexArray(null);
            return true;
        }
    };
}
export { EYE, STEP, SIDE };
