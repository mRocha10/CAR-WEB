// The cars in 3D: how one is brought in, and what turns it. The photos that turn into a car (js/live.js) and the full screen view (js/turn.js) use it.
// The models are not ours and are not copied here. They are shown in Sketchfab's own viewer, and nothing is asked of Sketchfab until one of those two asks for a car.
import { load } from "./site.js";
import { icon } from "./icons.js";
import { calm } from "./flow.js";
import { plinth, grain, RADIUS, DEEP } from "./plinth.js";
import { relief } from "./relief.js";
import { t } from "./lang.js";

const API = "https://static.sketchfab.com/api/sketchfab-viewer-1.12.1.js";
const LENS = 24; // degrees. The same lens for every car, long enough not to bend its lines.
const PATIENCE = 60000;
const SPEAKS = 8000; // how long the viewer has to speak once its page is there, in ms
const SLOW = 12000; // how long that page may take before another one is asked for
const CALLS = 5;
const DUSK = 0.08; // how much the studio goes down when the lamps of the car come on
const DRESSING = 25000; // the longest a car keeps its photo while the viewer puts its finish on
const touch = window.matchMedia("(pointer: coarse)");
// Where to look from: the angle around the car, 0 at its nose, and the height above the ground, in radians.
const ANGLES = [
    [t("Front", "Delante"), 0.62, 0.15], [t("Side", "Lado"), Math.PI / 2, 0.08],
    [t("Back", "Detrás"), Math.PI - 0.62, 0.15], [t("Above", "Arriba"), Math.PI / 2 - 0.3, 1.05]
];

let models;
let script;
// What is known about the cars of a page comes written in it (tools/parts.mjs). The whole list is asked for only when someone brings in another one.
const here = JSON.parse(document.querySelector("[data-models]")?.textContent || "{}");
const getModels = (ids) => (ids?.every((id) => here[id]) ? Promise.resolve(here) : models ||= load(t("/data/models.json", "/data/models-es.json")).catch((error) => { models = null; throw error; }));
const getScript = () => (script ||= new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = API;
    tag.onload = resolve;
    tag.onerror = () => { script = null; tag.remove(); reject(new Error("no viewer")); };
    document.head.append(tag);
}));

/* One car in its viewer */
const half = Math.tan((LENS * Math.PI) / 360);
// From how far the two pictures of each car at its start were taken (images/pose), in lengths of the car: one for a wide place and one for a phone, where the camera stands further back.
const FARS = [1.92, 2.62];
const UP = 0.02; // The camera looks a little under the middle of the car, to leave room for the platform.
// How far away the camera has to be for the car and its platform to fit from any side, in lengths of the car.
function distance(model, rise, frame) {
    const shape = frame.clientWidth / frame.clientHeight;
    const up = model.high * Math.cos(rise) + 2 * (RADIUS / model.size) * Math.sin(rise) + DEEP;
    const across = RADIUS / model.size / (half * shape * 0.93); // the whole platform, with some air at both sides
    return Math.max(across, up / (2 * half * 0.82) + 0.3 * Math.cos(rise));
}

// Cars that stand side by side: both at the scale of the one that needs more room, so the longer one looks longer. And both on the same ground: the camera looks at the same height above it,
// a little under the middle of the taller one. Leaves in each one how far its camera is and how high it looks, and gives back that height.
function side(views, rise) {
    const scale = Math.max(...views.map((view) => distance(view.model, view.above?.(rise) ?? rise, view.frame) * view.model.size));
    const eyeline = Math.max(...views.map((view) => view.model.high * view.model.size)) / 2 - UP;
    views.forEach((view) => { view.base = scale / view.model.size; view.level = eyeline / view.model.size - view.model.high / 2; });
}

// inline: it is part of a page that scrolls. color: the one it comes in with, or nothing for its own. onLoad: how much of it has arrived, from 0 to 1.
// posed: its picture is wanted first (images/pose).
function viewer(model, frame, { inline = false, color = null, posed = false, onLoad = () => {} } = {}) {
    if (model.relief) return relief(model, frame, { half, onLoad });
    let api;
    let late;
    let light;
    let box;
    let round = null; // the calls to Sketchfab that still count
    let over = false; // the car was sent away
    let print = null; // its picture, for as long as the viewer takes
    const shot = distance(model, ANGLES[0][2], frame) < 2.24 ? 0 : 1; // and which of the two it is
    const image = posed ? new Image() : null;
    if (image) Object.assign(image, { className: "turn__pose", alt: "", src: `/images/pose/${model.id.replace(".", "-")}${shot ? "-small" : ""}.avif` });
    let coat = () => {}; // changes the color of the bodywork
    const floor = plinth(frame, model);
    // The picture and the viewer go together over the platform, so one can turn into the other without a change of light.
    const glass = document.createElement("div");
    glass.className = "turn__glass";
    frame.append(glass);
    const [cos, sin] = [Math.cos(model.nose), Math.sin(model.nose)];
    // Between the axes of the model and those of the car: x to its nose, in lengths of the car.
    const inside = (point) => { const [x, y, z] = point.map((value, axis) => (value - model.at[axis]) / model.long); return [cos * x + sin * y, cos * y - sin * x, z]; };
    const outside = ([x, y, z]) => [cos * x - sin * y, sin * x + cos * y, z].map((value, axis) => value * model.long + model.at[axis]);
    // An answer that never comes must not stop the car from showing.
    const answer = (most, method, ...args) => new Promise((resolve) => { setTimeout(resolve, most, null); if (api) api[method](...args, (error, value) => resolve(error ? null : value)); });
    const ask = (...args) => answer(2500, ...args);
    // A big model holds the viewer for some seconds while all this is put on. What it cannot go without is waited for longer.
    const sure = (...args) => answer(DRESSING, ...args);
    // And its picture is not right until it answers at once again.
    const quiet = async () => {
        const until = performance.now() + DRESSING;
        for (let quick = 0; quick < 3 && performance.now() < until;) {
            await new Promise((resolve) => { setTimeout(resolve, 130); });
            const asked = performance.now();
            await sure("getFov");
            quick = performance.now() - asked < 120 ? quick + 1 : 0;
        }
    };
    // Where the camera is: the angle around the car, the height, how far, and the point it looks at.
    const from = ({ turn, rise, far, target }) => [Math.cos(turn) * Math.cos(rise), Math.sin(turn) * Math.cos(rise), Math.sin(rise)].map((value, axis) => value * far + target[axis]);
    // The car on its platform from the first moment, in a picture of this same model taken from where it starts. The viewer comes in over it, in the same place.
    async function pose() {
        await image.decode();
        if (over) return false;
        print = image;
        glass.prepend(image);
        return true;
    }
    // Its platform lights up under it as soon as the graphics card has it.
    const lit = () => floor.built().then((can) => { if (can) { frame.classList.add("is-lit"); stand(); } });
    function stand() {
        if (!it.base) return; // its place is not measured yet
        const spot = { turn: ANGLES[0][1], rise: ANGLES[0][2], far: it.base, target: [0, 0, it.level] };
        if (frame.classList.contains("is-lit")) floor.draw(from(spot), spot.target, half);
        if (!print) return;
        const far = FARS[shot];
        const [left, top, wide, high] = model.pose[shot]; // in halves of the height of the picture, from its middle
        const unit = (frame.clientHeight / 2) * (far / it.base);
        const lower = ((it.level + UP) * Math.cos(spot.rise)) / (far * half);
        Object.assign(print.style, { width: `${wide * unit}px`, height: `${high * unit}px`, transform: `translate(${frame.clientWidth / 2 + left * unit}px, ${frame.clientHeight / 2 + (top + lower) * unit}px)` });
    }
    // The viewer, in the same place as the picture.
    const hold = () => { place({ turn: ANGLES[0][1], rise: ANGLES[0][2], far: it.base, target: [0, 0, it.level] }); shine(0); };
    const place = ({ turn, rise, far, target }) => {
        const eye = from({ turn, rise, far, target });
        api.setCameraLookAt(outside(eye), outside(target), 0);
        return [...eye, ...target];
    };
    const read = async () => {
        const camera = await ask("getCameraLookAt");
        if (!camera) return null;
        const [eye, target] = [inside(camera.position), inside(camera.target)];
        floor.draw(eye, target, half);
        const way = eye.map((value, axis) => value - target[axis]);
        const far = Math.hypot(...way);
        return { raw: [...eye, ...target], turn: Math.atan2(way[1], way[0]), rise: Math.asin(way[2] / far), far, target };
    };
    // The light stays where it is while the car turns under it, as in a showroom.
    let facing = ANGLES[0][1];
    // With its lamps on, the studio goes down a little: they are what has to be seen.
    let shone = [9, 0];
    const shine = (angle, hold) => {
        if (!light) return;
        const now = [hold ? facing : angle, floor.light()];
        if (Math.abs(now[0] - shone[0]) < 0.0015 && Math.abs(now[1] - shone[1]) < 0.008) return;
        [facing] = shone = now;
        api.setEnvironment({ rotation: light.rotation - facing, ...(light.exposure ? { exposure: light.exposure * (1 - DUSK * now[1]) } : {}) });
    };
    // The page of the viewer comes from one server of Sketchfab. On its bad days it answers with an error, or after half a minute. An error is noticed at once, because the page is there and no viewer
    // speaks, and then it is asked for again. When it only takes long another one is asked for too, and the first to speak stays.
    const call = (options, lost) => new Promise((resolve) => {
        const calls = new Set();
        const mine = {};
        round = mine;
        const pace = navigator.connection?.effectiveType === "3g" ? 2.5 : 1;
        let count = 0;
        let next = 0;
        const end = (one) => { clearTimeout(one.deaf); one.box.remove(); calls.delete(one); };
        const done = () => Boolean(api) || round !== mine;
        function ring() {
            clearTimeout(next);
            if (done()) return;
            if (count === CALLS) { if (!calls.size) lost(); return; }
            count += 1;
            const one = { box: document.createElement("iframe"), deaf: 0 };
            calls.add(one);
            one.box.title = t(`${model.name} in 3D`, `${model.name} en 3D`);
            one.box.allow = "autoplay; fullscreen; xr-spatial-tracking";
            glass.append(one.box);
            new window.Sketchfab(one.box).init(model.uid, {
                ...options,
                success(ready) {
                    if (done()) return;
                    api = ready;
                    box = one.box;
                    clearTimeout(next);
                    calls.forEach((other) => { if (other === one) clearTimeout(one.deaf); else end(other); });
                    resolve();
                },
                error() { if (!done()) lost(); }
            });
            // Each time it gets longer to speak: it may be the computer that is slow. Off the screen browsers hold it back, so there that time does not count.
            const deaf = () => { one.deaf = setTimeout(() => { if (done()) return; if (it.away) { deaf(); return; } end(one); next = setTimeout(ring, 500 * count); }, SPEAKS * count); };
            one.box.addEventListener("load", () => { clearTimeout(one.deaf); if (!done()) deaf(); });
            next = setTimeout(ring, SLOW * pace * count);
        }
        ring();
    });
    const start = () => new Promise((resolve, reject) => {
        lit();
        // Its finish is on its way before the model gets here.
        const kit = Promise.all([import("./paint.js"), import("./finish.js")]);
        kit.catch(() => {});
        // A big model on a slow line takes its time. It is given up only when nothing arrives any more.
        // Off the screen, browsers hold the viewer back, so that time does not count.
        const wait = () => { clearTimeout(late); late = setTimeout(() => { if (it.away) wait(); else reject(new Error("too slow")); }, PATIENCE); };
        wait();
        // Left alone, the viewer draws at most one and a half pixels for each one of the page, and a phone has three. And after any hiccup it drops to a third
        // of them and takes three seconds to come back. That was the car going soft. Now it has all of them, and never goes under a million of them in the picture.
        const fine = grain(frame, window.innerWidth < 760 ? 2.6e6 : 4e6);
        const least = Math.min(1, Math.max(1 / fine, Math.sqrt(1.1e6 / Math.max(1, frame.clientWidth * frame.clientHeight)) / fine));
        const lost = () => { clearTimeout(late); reject(new Error("no model")); };
        const options = {
            max_device_pixel_ratio: fine, drs_min: least,
            autostart: 1, preload: 1, camera: 0, dnt: 1, scrollwheel: inline ? 0 : 1, ui_stop: 0, ui_theme: "dark", annotations_visible: 0, max_texture_size: window.innerWidth < 760 ? 1024 : 2048
        };
        call(options, lost).then(() => {
            const mine = api;
            wait();
            api.start();
            api.addEventListener("modelLoadProgress", (value) => { wait(); onLoad((typeof value === "number" ? value : value?.progress) || 0); });
            api.addEventListener("viewerready", async () => {
                clearTimeout(late);
                // Its loading screen takes a moment to go. Over a car that is already there nobody needs to see it, and meanwhile the finish goes on.
                const clear = inline ? new Promise((done) => { setTimeout(done, 1000); }) : null;
                // Its background goes black so that the platform shows through (see .turn__frame in the styles).
                sure("setBackground", { color: [0, 0, 0] });
                const own = model.look === "own";
                const [nodes, moves, materials, [tools, { STUDIO, FILM, finish }]] = await Promise.all([model.hide ? sure("getNodeMap") : null, sure("getAnimations"), sure("getMaterialList"), kit]);
                if (api !== mine) return; // sent away in the meantime
                // Some models come with beams of light in front of the headlights, longer than the car.
                if (nodes) Object.values(nodes).filter((node) => node.type === "MatrixTransform" && `${node.name}`.startsWith(model.hide)).forEach((node) => api.hide(node.instanceID));
                // A few open their doors on a loop. They stay as they start: closed and still.
                const still = moves?.length ? ask("pause").then(() => ask("seekTo", 0)) : null;
                // A few models were well finished and well lit by their author, and stay as they are. The rest get our finish and the light of one studio.
                if (materials) {
                    if (model.paint) tools.paint(materials, model.paint);
                    if (!own) finish(api, materials, model);
                    if (model.body) { coat = tools.coat(api, materials, model.body.is, !own); if (color) coat(color, true); }
                }
                light = own ? await sure("getEnvironment") : { enabled: true, rotation: STUDIO.turn - model.nose, exposure: STUDIO.exposure };
                if (!light?.enabled) light = null;
                // The glow, the darkened border and the blur go too: they would show where the page ends and the viewer starts.
                const small = window.innerWidth < 760;
                await Promise.all([
                    still, sure("setFov", LENS), sure("setWireframe", false),
                    sure("setPostProcessing", { ...(own ? {} : FILM), sharpenEnable: true, sharpenFactor: window.devicePixelRatio > 1.6 ? 0.1 : 0.15, ...(small ? { ssaoEnable: false } : {}), bloomEnable: false, vignetteEnable: false, grainEnable: false, chromaticAberrationEnable: false, dofEnable: false }),
                    !own && sure("setEnvironment", { uid: STUDIO.uid, exposure: STUDIO.exposure, lightIntensity: 1, shadowEnabled: true, blur: 0, rotation: light.rotation - facing }),
                    // The lamps of its author go dark. Taking them away would make the viewer build the whole picture again, some seconds in a big model.
                    ...(own ? [] : [0, 1, 2].map((lamp) => ask("setLight", lamp, { intensity: 0 })))
                ]);
                if (inline) await clear; else await quiet();
                resolve();
            });
        });
    });
    // The viewer keeps its drawing of a hand until someone touches it. The first drag is passed on.
    const touched = (x, y) => { api.mouseDown({ x, y }); api.mouseUp({ x, y }); };
    // Its buttons hide while the camera moves. This brings them back, as moving the mouse over the car would.
    const wake = () => api.mouseMove({ x: frame.clientWidth / 2, y: frame.clientHeight / 2 });
    // Its menus can leave the car as a drawing of its mesh, in flat color. mesh() says which one, if any, and plain() goes back to the car.
    const mesh = async () => { const seen = await ask("getWireframe"); return seen?.enabled ? seen.color : null; };
    const plain = () => { api.setWireframe(false); api.setShadingStyle?.("pbr", { type: "lit" }); };
    const it = { model, frame, away: false, lit, start, quiet, pose, stand, hold, place, read, shine, touched, wake, mesh, plain, dress(to) { color = to; coat(to); }, 
        // The picture is not needed any more once the viewer is over it.
        bare() { print?.remove(); print = null; },
        // Nobody waits for the viewer any more, but the car stays on its platform.
        hush() { clearTimeout(late); round = null; api = undefined; box = undefined; frame.querySelectorAll("iframe").forEach((one) => one.remove()); },
        gone() { over = true; round = null; clearTimeout(late); floor.gone(); }, get box() { return box; } };
    return it;
}

/* What moves the cars: your hand, the buttons, or nobody, and then they turn by themselves. With two, both move at once. */
const SPEED = 0.17; // radians a second: a whole turn in 37 seconds
const SETTLE = 900; // how long a car that was in a picture stays still when the viewer takes over
const REST = 2500; // how long they wait after you let go, in ms
const STUDY = 9000; // the same, when you have come close to look at something
const MENU = 30000; // and when you have opened one of the viewer's own menus
const LOW = 0.03;
const HIGH = 1.45;
const mix = (from, to, part) => from + (to - from) * part;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const soften = (part) => 1 - (1 - part) ** 4;

// home: what takes the focus back from the viewer. waits: says when they stand still for a while. mates: the cars at their side that do not turn yet, which count for the scale. posed: they are already on the platform, in a picture, so they start where they are. onMesh: someone picked a color in the viewer's own menu. inline: up and down, and the wheel, belong to the page.
function motion(list, { home, isOpen, onSpin, onMesh = () => {}, waits = () => false, mates = () => [], posed = false, inline = false }) {
    let views = [];
    const [, across, rise] = ANGLES[0];
    const pose = posed ? { turn: across, rise, zoom: 1, aside: [0, 0, 0] } : { turn: across + 0.9, rise: rise + 0.07, zoom: 1.12, aside: [0, 0, 0] };
    let near = null; // how close the wheel or the fingers have asked to be
    let spins = !calm.matches;
    let speed = 0; // of the turn, in radians a second. Yours when you let go, and then its own.
    let sense = -1; // which way it turns: the way you last turned it
    let trip = null; // on the way to an angle chosen with the buttons
    let held = false;
    let since = 0; // the last time someone did something
    let before = 0;
    let slow = 0;
    let guest = null; // while someone uses the viewer itself: its menus, or the car without our hand in between
    let tabbed = 0;
    let poked = 0;
    let running = false;
    let asked = 0;
    const rest = (view) => (home || view.frame.parentElement).focus({ preventScroll: true });
    const shown = () => views.filter((view) => !view.away); // on a phone, one of the two may be off the screen
    // Photos on the platform stand still. With nothing else in the row there is nothing to draw again and again.
    const still = () => views.every((view) => view.relief);

    const measure = () => side([...new Set([...views, ...mates()])], clamp(pose.rise, 0, 1.1));
    const put = (but) => shown().forEach((view) => {
        if (view === but) return;
        const part = 1 / view.model.size;
        view.place({ turn: pose.turn, rise: pose.rise, far: view.base * pose.zoom, target: pose.aside.map((value, axis) => value * part + (axis === 2 ? view.level : 0)) });
    });

    // Coming closer goes towards what is under the pointer; going away returns to the middle.
    function closer(times, spot) {
        const next = clamp((near?.zoom ?? pose.zoom) * times, 1.05 / Math.max(...views.map((view) => view.base)), 1.35);
        near = { zoom: next, spot: spot || near?.spot || [0, 0] };
        begin();
    }
    function approach(part) {
        const zoom = mix(pose.zoom, near.zoom, part);
        const reach = (pose.zoom - zoom) * Math.max(...views.map((view) => view.base * view.model.size)) * half;
        const [x, y] = near.spot;
        const [cos, sin] = [Math.cos(pose.turn), Math.sin(pose.turn)];
        if (reach > 0) pose.aside = [pose.aside[0] - sin * x * reach - cos * Math.sin(pose.rise) * y * reach, pose.aside[1] + cos * x * reach - sin * Math.sin(pose.rise) * y * reach, pose.aside[2] + Math.cos(pose.rise) * y * reach].map((value, axis) => clamp(value, -[0.5, 0.25, 0.16][axis], [0.5, 0.25, 0.16][axis]));
        else pose.aside = pose.aside.map((value) => value * clamp((1 - zoom) / Math.max(0.001, 1 - pose.zoom), 0, 1));
        pose.zoom = zoom;
        if (Math.abs(near.zoom - zoom) < 0.0006) near = null;
    }

    // The viewer has its own buttons, which hide while the car turns, and menus that open over it, and only the viewer knows whether they are open. So with a tap, or the mouse near them, the car stops, they come out, and everything here gets out of the way.
    function lend(view, wait, more) {
        if (guest?.view !== view) guest = { view, wait, since: performance.now(), seen: null, woken: performance.now(), ...more };
        view.wake();
        guest.wait = Math.max(guest.wait, wait);
        trip = null;
        near = null;
        held = false;
        speed = 0;
        views.forEach((each) => each.frame.classList.add("is-lent"));
        onSpin(false);
    }
    function take() {
        guest = null;
        views.forEach((view) => { view.frame.classList.remove("is-lent"); if (view.used) { view.used = false; view.plain(); } });
        // With the focus back, the next touch on the viewer can be noticed.
        const used = views.find((view) => view.box === document.activeElement);
        if (used) rest(used);
        since = 0;
        onSpin(spins);
    }
    // The car obeys the viewer; the platform, the light and the other car follow.
    async function follow() {
        const { view } = guest;
        // Someone may be picking a color in the viewer's menu. Those are for the lines of its mesh, and nobody expects that.
        if (guest.focused && performance.now() - asked > 250) {
            asked = performance.now();
            view.used = true;
            view.mesh().then((code) => { if (code && guest?.view === view) { onMesh(view, code); since = guest.since = performance.now(); } });
        }
        // Under a finger they would hide again before the finger got there.
        if (touch.matches && performance.now() - guest.woken > 2000 && performance.now() - guest.since > 600) { guest.woken = performance.now(); view.wake(); }
        const seen = await view.read();
        if (!seen || !guest || trip) return;
        const moved = guest.seen && Math.hypot(...seen.raw.map((value, axis) => value - guest.seen[axis])) > 0.0005;
        guest.seen = seen.raw;
        if (!moved) return;
        guest.since = performance.now();
        if (guest.wait !== Infinity) guest.wait = STUDY; // Whoever came in with the keyboard keeps the focus.
        pose.turn = seen.turn;
        pose.rise = seen.rise;
        measure();
        pose.zoom = seen.far / view.base;
        pose.aside = seen.target.map((value, axis) => (value - (axis === 2 ? view.level : 0)) * view.model.size);
        put(view);
    }

    function begin() {
        if (running || (still() && !near)) return;
        running = true;
        before = performance.now();
        requestAnimationFrame(step);
    }
    function step(now) {
        if (!isOpen() || (still() && !near)) { running = false; return; }
        const past = Math.min(now - before, 60);
        before = now;
        const used = views.find((view) => view.box === document.activeElement || view.box === document.fullscreenElement);
        // The first drag is passed on to the viewer, which then takes the focus. That is not someone opening a menu.
        if (used && (held || now - poked < 900)) rest(used);
        else if (used && (guest?.view !== used || guest.wait < MENU && !guest.focused)) { lend(used, now - tabbed < 600 ? Infinity : MENU); guest.focused = true; }
        // Whoever came in with the keyboard has left again.
        if (guest?.wait === Infinity && guest.focused && !used) { guest.wait = STUDY; guest.since = now; }
        if (guest && !trip) {
            if (document.fullscreenElement === guest.view.box) guest.since = now;
            if (!spins || now - guest.since < guest.wait) {
                follow();
                shown().forEach((view) => view.shine(pose.turn - across, slow >= 40));
                shown().forEach((view) => { if (view !== guest?.view) view.read(); });
                requestAnimationFrame(step);
                return;
            }
            take();
        }
        let moves = true;
        if (trip) {
            const part = Math.min(1, (now - trip.since) / trip.time);
            const eased = soften(part);
            ["turn", "rise", "zoom"].forEach((key) => { pose[key] = mix(trip.from[key], trip.to[key], eased); });
            pose.aside = trip.from.aside.map((value) => mix(value, 0, eased));
            if (part === 1) { trip = null; since = now - REST + 700; if (guest) { guest.since = now; guest.seen = null; } }
        } else if (held) {
            speed = 0;
        } else {
            const waiting = waits();
            const idle = spins && !waiting && now - since > (pose.zoom < 0.8 ? STUDY : REST);
            // What is left of your push dies down; its own turn comes up slowly.
            speed = mix(speed, idle ? sense * SPEED : 0, 1 - Math.exp(-past / (idle || waiting ? 700 : 260)));
            if (Math.abs(speed) < 0.0004) speed = 0;
            pose.turn += (speed * past) / 1000;
            if (idle) {
                // Whoever was very close or very low comes back slowly, so that the car does not run into the camera.
                const back = 1 - Math.exp(-past / 900);
                pose.rise = mix(pose.rise, clamp(pose.rise, 0.09, 1.1), back);
                pose.zoom = mix(pose.zoom, clamp(pose.zoom, 0.95, 1.35), back);
                pose.aside = pose.aside.map((value) => mix(value, 0, back));
            }
            moves = idle || speed !== 0;
        }
        if (near) { approach(1 - Math.exp(-past / 90)); moves = true; }
        if (moves || held) {
            measure();
            put();
            slow = past > 45 ? slow + 1 : Math.max(0, slow - 0.25);
        }
        // On a slow machine the light stays on the car, which is less work.
        shown().forEach((view) => view.shine(pose.turn - across, slow >= 40));
        shown().forEach((view) => { view.read(); });
        requestAnimationFrame(step);
    }

    /* The hand: drag to turn, wheel or two fingers to come closer */
    function grip(view) {
        const pad = document.createElement("div");
        pad.className = "turn__grip";
        view.frame.append(pad);
        const fingers = new Map();
        let first = true;
        let moment = 0;
        let path = 0; // how far the finger has gone: nothing at all is a tap
        const spot = (x, y) => { const box = view.frame.getBoundingClientRect(); return [((x - box.left) / box.width * 2 - 1) * (box.width / box.height), 1 - (y - box.top) / box.height * 2]; };
        const spread = () => { const [a, b] = [...fingers.values()]; return { gap: Math.hypot(a.x - b.x, a.y - b.y), mid: spot((a.x + b.x) / 2, (a.y + b.y) / 2) }; };
        pad.addEventListener("pointerdown", (event) => {
            if (event.button) return;
            pad.setPointerCapture(event.pointerId);
            fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
            held = true;
            path = 0;
            trip = null;
            near = null;
            speed = 0;
            moment = event.timeStamp;
            pad.classList.add("is-held");
        });
        pad.addEventListener("pointermove", (event) => {
            const finger = fingers.get(event.pointerId);
            if (!finger) return;
            const old = fingers.size === 2 ? spread() : null;
            const [x, y] = [event.clientX - finger.x, event.clientY - finger.y];
            path += Math.hypot(x, y);
            // Not with a tap: the viewer hides its buttons for a second after this, and a tap is for them.
            if (first && path >= 6) { const box = view.frame.getBoundingClientRect(); view.touched(event.clientX - box.left, event.clientY - box.top); first = false; poked = performance.now(); }
            finger.x = event.clientX;
            finger.y = event.clientY;
            const pace = 3.6 / clamp(view.frame.clientWidth, 340, 900) / fingers.size;
            if (!view.relief) { pose.turn -= x * pace; pose.rise = clamp(pose.rise + y * pace * 0.8, LOW, HIGH); }
            if (old) { const now = spread(); if (now.gap > 10) closer(old.gap / now.gap, now.mid); }
            const time = Math.max(4, event.timeStamp - moment);
            moment = event.timeStamp;
            view.push = mix(view.push || 0, (-x * pace * 1000) / time, 0.4);
            if (Math.abs(x) > 1) sense = x > 0 ? -1 : 1;
            since = performance.now();
        });
        // The strips where the viewer has its buttons, above and below. The mouse has to stay a moment: it may be only passing by.
        let dwell = 0;
        const leave = () => { clearTimeout(dwell); dwell = 0; };
        pad.addEventListener("pointermove", (event) => {
            const box = view.frame.getBoundingClientRect();
            const over = !inline && event.pointerType === "mouse" && !event.buttons && (event.clientY < box.top + 52 || event.clientY > box.bottom - 52);
            if (!over) leave(); else dwell ||= setTimeout(() => { dwell = 0; if (!guest && !held && !view.relief && isOpen()) lend(view, STUDY, { hover: true }); }, 160);
        });
        pad.addEventListener("pointerleave", leave);
        const drop = (event) => {
            if (!fingers.delete(event.pointerId) || fingers.size) return;
            held = false;
            since = performance.now();
            speed = !calm.matches && event.timeStamp - moment < 60 ? clamp(view.push || 0, -5, 5) : 0;
            view.push = 0;
            pad.classList.remove("is-held");
            // A tap is not for turning: it is for the viewer.
            if (event.type === "pointerup" && path < 6 && !view.relief) lend(view, STUDY);
        };
        ["pointerup", "pointercancel", "lostpointercapture"].forEach((name) => pad.addEventListener(name, drop));
        // After a touch the browser sends a click to whatever is there by then: with this layer gone, the viewer.
        pad.addEventListener("touchend", (event) => { if (event.cancelable) event.preventDefault(); }, { passive: false });
        pad.addEventListener("wheel", (event) => {
            if (inline && !event.ctrlKey) return; // with ctrl it is two fingers on a trackpad
            event.preventDefault();
            trip = null;
            since = performance.now();
            closer(Math.exp(clamp(event.deltaY * (event.deltaMode ? 30 : 1) * (event.ctrlKey ? 5 : 1), -160, 160) * 0.0014), spot(event.clientX, event.clientY));
        }, { passive: false });
    }
    // Which cars it turns. One that arrives later comes in as the others are at that moment.
    function seat(next) {
        if (guest && !next.includes(guest.view)) take();
        // A photo on the platform has nothing to be taken by, unless it is at full screen, where one comes closer to look at it.
        next.filter((view) => !views.includes(view) && !(view.relief && inline)).forEach(grip);
        views = next;
        if (guest) views.forEach((view) => view.frame.classList.add("is-lent"));
        if (!views.length) { near = null; held = false; return; }
        measure();
        put();
    }
    seat(list);
    return {
        seat,
        get spins() { return spins; },
        begin,
        // stay: a car takes the place of its picture, and what stands still goes on standing for a moment, so that the change is not seen. home: the same, back where the pictures were taken.
        stay() { if (!speed) since = performance.now() - REST + SETTLE; },
        home() { Object.assign(pose, { turn: across, rise, zoom: 1, aside: [0, 0, 0] }); speed = 0; trip = null; near = null; since = performance.now() - REST + SETTLE; measure(); put(); },
        // Whatever was going on ends here: another car takes its place.
        rest() { if (guest) take(); near = null; held = false; },
        go(index, time = 1300) {
            if (still()) { this.home(); return; }
            const [, turn, height] = ANGLES[index];
            const way = Math.atan2(Math.sin(turn - pose.turn), Math.cos(turn - pose.turn));
            speed = 0;
            near = null;
            trip = { from: { ...pose }, to: { turn: pose.turn + way, rise: height, zoom: 1 }, since: performance.now(), time: calm.matches ? 1 : time };
        },
        // With the arrows and the plus and minus keys.
        key(name) {
            const turns = { ArrowLeft: [-0.14, 0], ArrowRight: [0.14, 0], ArrowUp: [0, 0.07], ArrowDown: [0, -0.07] }[name];
            if (name === "Tab") { tabbed = performance.now(); return false; }
            if (turns && still()) return false;
            if (turns) { trip = null; pose.turn += turns[0]; pose.rise = clamp(pose.rise + turns[1], LOW, HIGH); if (turns[0]) sense = Math.sign(turns[0]); measure(); put(); } else if (name === "+" || name === "-") closer(name === "+" ? 0.88 : 1.14); else return false;
            since = performance.now();
            return true;
        },
        fit() { if (!views.length) return; measure(); put(); },
        // The mouse came out of the viewer without touching anything.
        out(target) { if (guest?.hover && !guest.focused && !guest.view.frame.contains(target)) take(); },
        spin() { spins = guest ? true : !spins; if (guest) take(); since = 0; onSpin(spins); }
    };
}

const spinner = (on) => (on ? `${icon.pause}<span>${t("Stop", "Parar")}</span>` : `${icon.spin}<span>${t("Turn", "Girar")}</span>`);

export { viewer, motion, side, getModels, getScript, spinner, touch, ANGLES };
