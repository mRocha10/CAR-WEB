// The headlights and tail lamps of the cars in 3D. No model comes with its lamps lit, so the light is ours: the shape of each lamp was taken from its own model, from the front and from behind, and is laid over it as light. js/plinth.js draws it on the platform, and js/room.js in the room of each brand.
// One switch for all of them: whoever turns the lights off on one car has them off on the next, and on the next visit.
import { icon } from "./icons.js";
import { calm } from "./flow.js";
import { t } from "./lang.js";

const KEY = "lights";
let on = true;
try { on = window.localStorage.getItem(KEY) !== "off"; } catch { /* a browser that keeps nothing: they start on */ }
const RISE = 850; // how long they take to come on, in ms, and to go off
const FALL = 420;
let from = on ? 1 : 0;
let since = -1e6;
// How much of the light is on right now, from 0 to 1.
function power() {
    const part = calm.matches ? 1 : Math.min(1, (performance.now() - since) / (on ? RISE : FALL));
    return from + ((on ? 1 : 0) - from) * part;
}
const words = () => (on ? t("Turn the lights off", "Apagar las luces") : t("Turn the lights on", "Encender las luces"));
function show() {
    document.querySelectorAll("[data-lights]").forEach((button) => { button.setAttribute("aria-pressed", String(on)); button.title = words(); });
}
function toggle() {
    from = power();
    on = !on;
    since = performance.now();
    try { window.localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* it lasts as long as the page */ }
    show();
    document.dispatchEvent(new CustomEvent("lights", { detail: on }));
}
document.addEventListener("click", (event) => { if (event.target.closest("[data-lights]")) toggle(); });
show(); // the ones that came with the page
// A car that has just arrived turns its own on, a moment later.
const wakes = () => { const start = performance.now() + 500; return () => (calm.matches ? 1 : Math.min(1, Math.max(0, (performance.now() - start) / RISE))); };
const switcher = (kind = "rig__stop") => `<button class="${kind}" type="button" data-lights aria-pressed="${on}" title="${words()}">${icon.lamp}<span>${t("Lights", "Luces")}</span></button>`;

/* The shape of the lamps (content/lamps.json) */
const COLS = 10; // points across and down each lamp whose depth was measured
const ROWS = 4;
const CODE = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const read = (text) => [...text].map((letter) => CODE.indexOf(letter) / 63);
// far: from where they were taken. Each end: the box that holds the lamp, across from the middle of the car and up from half its height, its depth, and where its light is, all in lengths of the car.
function ends({ far, f, r }) {
    return [[f, 1], [r, -1]].map(([end, way]) => {
        if (!end) return null;
        const [middle, left, right, low, high, near, deep, depth, spine] = end;
        const depths = read(depth).map((value) => near + value * deep);
        const at = (side, u, v, d) => { const part = 1 - d / far; return [way * d, (middle + side * (left + (right - left) * u)) * part, (low + (high - low) * v) * part]; };
        const depthOf = (u, v) => {
            const [x, y] = [u * (COLS - 1), v * (ROWS - 1)];
            const [i, j] = [Math.min(COLS - 2, Math.floor(x)), Math.min(ROWS - 2, Math.floor(y))];
            const [a, b] = [x - i, y - j];
            const row = (n) => depths[n * COLS + i] * (1 - a) + depths[n * COLS + i + 1] * a;
            return row(j) * (1 - b) + row(j + 1) * b;
        };
        const light = read(spine);
        // A big lamp shines more than a thin one, but only a little: by its size alone, some would dazzle and others would look off.
        const whole = light.slice(4).reduce((sum, value) => sum + value, 0) * 1.5;
        // In a narrow lamp the four places fall on top of each other and would burn its drawing.
        const packed = (1.27 * Math.sqrt(whole)) / (right - left);
        const calm = way > 0 && packed > 24 ? (24 + (packed - 24) * 0.25) / packed : 1;
        const even = whole ? ((way > 0 ? 1.27 : 1.73) / Math.sqrt(whole)) * 1.5 * calm : 0;
        return {
            way,
            // Four places along each lamp, with how much light there is in each. The glow comes from them.
            spots: [1, -1].map((side) => [0, 1, 2, 3].map((n) => { const [u, v] = [(n + 0.5) / 4, 1 - light[n]]; return { at: at(side, u, v, depthOf(u, v)), light: light[4 + n] * even }; })),
            point: (side, i, j) => at(side, i / (COLS - 1), 1 - j / (ROWS - 1), depths[(ROWS - 1 - j) * COLS + i])
        };
    });
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const long = Math.hypot(...a) || 1; return a.map((value) => value / long); };
// The surface of the lamps as triangles: where each corner is, which way it looks and where it falls in the picture. Front first, then back.
function surface(both) {
    const points = [];
    const count = [0, 0];
    both.forEach((end, which) => {
        if (!end) return;
        for (const side of [1, -1]) {
            const grid = Array.from({ length: ROWS * COLS }, (_, n) => end.point(side, n % COLS, Math.floor(n / COLS)));
            const facing = grid.map((_, n) => {
                const [i, j] = [n % COLS, Math.floor(n / COLS)];
                const get = (x, y) => grid[Math.min(ROWS - 1, Math.max(0, y)) * COLS + Math.min(COLS - 1, Math.max(0, x))];
                const less = (a, b) => a.map((value, axis) => value - b[axis]);
                const normal = unit(cross(less(get(i + 1, j), get(i - 1, j)), less(get(i, j + 1), get(i, j - 1))));
                return normal[0] * end.way < 0 ? normal.map((value) => -value) : normal;
            });
            const corner = (n) => points.push(...grid[n], ...facing[n], (n % COLS) / (COLS - 1), (which + Math.floor(n / COLS) / (ROWS - 1)) / 2);
            for (let j = 0; j < ROWS - 1; j += 1) for (let i = 0; i < COLS - 1; i += 1) { const n = j * COLS + i; [n, n + COLS, n + 1, n + 1, n + COLS, n + COLS + 1].forEach(corner); }
        }
        count[which] = points.length / 8;
    });
    return { points: new Float32Array(points), front: count[0], all: Math.max(...count) };
}
const fileOf = (id) => `/images/lamps/${id.replace(".", "-")}.webp`;
const picture = (file) => new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = file; });

/* What both places draw with */
// The surface of a lamp. open: how far the light has got as it comes on, from the inside of the car to its sides.
const LAMP_VERTEX = `attribute vec3 at; attribute vec3 facing; attribute vec2 uv;
uniform vec3 eye, right, up, ahead; uniform vec2 lens; uniform vec4 stand; uniform vec3 scale; // of the car, from its middle to the ground, and 1, or -1 for its reflection
varying vec2 seen; varying float look;
vec3 placed(vec3 p) { return vec3(p.x * stand.z - p.y * stand.w, p.x * stand.w + p.y * stand.z, p.z); }
void main() {
    vec3 p = placed(at) * scale.x + vec3(stand.xy, scale.y), n = placed(facing);
    look = dot(n, normalize(eye - p)); seen = uv;
    p.z *= scale.z;
    vec3 way = p - eye; float z = dot(way, ahead);
    gl_Position = vec4(dot(way, right) / lens.x, dot(way, up) / lens.y, z * .5, z);
}`;
const LAMP_FRAGMENT = `precision highp float;
uniform sampler2D shape; uniform float power, open, rear; uniform float soft; // how blurred: 0, but in the polish of a floor
 varying vec2 seen; varying float look;
void main() {
    float m = pow(texture2D(shape, seen, soft - .5).r, .85) * smoothstep(-.02, .3, look) * smoothstep(seen.x - .25, seen.x, open * 1.25) * power;
    vec3 white = vec3(1., .985, .955) * min(1., m * 1.35);
    vec3 red = vec3(min(1., m * 1.25), vec2(.42, .34) * smoothstep(.62, 1.05, m) + vec2(.035, .02) * m);
    gl_FragColor = vec4(mix(white, red, rear), 1.);
}`;
// The glow in the air around one place of a lamp, at this distance from it. wide: how much of it goes far.
const GLOW = `
float halo(float d, float wide) { d = sqrt(d * d + .00025); return .46 * exp(-d / .018) + wide * (.17 * exp(-d / .055) + .045 * exp(-d / .16)); }`;
// How bright a lamp looks from there: most from straight ahead, and nothing from behind.
function seenFrom(end, side, eye) {
    const { at } = end.spots[side][2];
    const way = unit(eye.map((value, axis) => value - at[axis]));
    const out = unit([end.way, (side ? -1 : 1) * 0.42, 0.05]);
    const face = way[0] * out[0] + way[1] * out[1] + way[2] * out[2];
    const soft = Math.min(1, Math.max(0, (face + 0.12) / 0.5));
    return soft * soft * (3 - 2 * soft) * (0.5 + 0.7 * Math.max(0, face) ** 4);
}

export { power, wakes, switcher, ends, surface, fileOf, picture, seenFrom, LAMP_VERTEX, LAMP_FRAGMENT, GLOW };
