// The 3D view: one car, or two side by side at the same scale. Turn one and the other follows.
// The models are not ours and are not copied here. They are shown in Sketchfab's own viewer, and nothing is asked of Sketchfab until someone opens this view.
import { $, load, hold } from "./site.js";
import { carUrl, photoOf } from "./photo.js";
import { icon } from "./icons.js";
import { calm } from "./flow.js";
import { plinth, RADIUS, DEEP } from "./plinth.js";
import { t, or, number } from "./lang.js";

const API = "https://static.sketchfab.com/api/sketchfab-viewer-1.12.1.js";
const LENS = 24; // degrees. The same lens for every car, long enough not to bend its lines.
const PATIENCE = 60000;
const touch = window.matchMedia("(pointer: coarse)");
// Where to look from: the angle around the car, 0 at its nose, and the height above the ground, in radians.
const ANGLES = [
    [t("Front", "Delante"), 0.62, 0.15], [t("Side", "Lado"), Math.PI / 2, 0.08],
    [t("Back", "Detrás"), Math.PI - 0.62, 0.15], [t("Above", "Arriba"), Math.PI / 2 - 0.3, 1.05]
];

let models;
let script;
const getModels = () => (models ||= load(t("/data/models.json", "/data/models-es.json")).catch((error) => { models = null; throw error; }));
const getScript = () => (script ||= new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = API;
    tag.onload = resolve;
    tag.onerror = () => { script = null; tag.remove(); reject(new Error("no viewer")); };
    document.head.append(tag);
}));

/* One car in its viewer */
const half = Math.tan((LENS * Math.PI) / 360);
const UP = 0.02; // The camera looks a little under the middle of the car, to leave room for the platform.
// How far away the camera has to be for the car and its platform to fit from any side, in lengths of the car.
function distance(model, rise, frame) {
    const shape = frame.clientWidth / frame.clientHeight;
    const up = model.high * Math.cos(rise) + 2 * (RADIUS / model.size) * Math.sin(rise) + DEEP;
    const across = RADIUS / model.size / (half * shape * 0.93); // the whole platform, with some air at both sides
    return Math.max(across, up / (2 * half * 0.82) + 0.3 * Math.cos(rise));
}

function viewer(model, frame) {
    let api;
    let light;
    let box;
    const floor = plinth(frame, model);
    const [cos, sin] = [Math.cos(model.nose), Math.sin(model.nose)];
    // Between the axes of the model and those of the car: x to its nose, in lengths of the car.
    const inside = (point) => { const [x, y, z] = point.map((value, axis) => (value - model.at[axis]) / model.long); return [cos * x + sin * y, cos * y - sin * x, z]; };
    const outside = ([x, y, z]) => [cos * x - sin * y, sin * x + cos * y, z].map((value, axis) => value * model.long + model.at[axis]);
    // An answer that never comes must not stop the car from showing.
    const ask = (method, ...args) => new Promise((resolve) => { setTimeout(resolve, 2500, null); api[method](...args, (error, value) => resolve(error ? null : value)); });
    // Where the camera is: the angle around the car, the height, how far, and the point it looks at.
    const place = ({ turn, rise, far, target }) => {
        const eye = [Math.cos(turn) * Math.cos(rise), Math.sin(turn) * Math.cos(rise), Math.sin(rise)].map((value, axis) => value * far + target[axis]);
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
    const shine = (angle) => { if (light) api.setEnvironment({ rotation: light.rotation - angle }); };
    const start = () => new Promise((resolve, reject) => {
        box = document.createElement("iframe");
        box.title = t(`${model.name} in 3D`, `${model.name} en 3D`);
        box.allow = "autoplay; fullscreen; xr-spatial-tracking";
        frame.append(box);
        const late = setTimeout(() => reject(new Error("too slow")), PATIENCE);
        new window.Sketchfab(box).init(model.uid, {
            autostart: 1, preload: 1, camera: 0, dnt: 1, ui_stop: 0, ui_theme: "dark", annotations_visible: 0, max_texture_size: window.innerWidth < 760 ? 1024 : 2048,
            success(ready) {
                api = ready;
                api.start();
                api.addEventListener("viewerready", async () => {
                    clearTimeout(late);
                    // Some models come with beams of light in front of the headlights, longer than the car.
                    if (model.hide) Object.values((await ask("getNodeMap")) || {}).filter((node) => node.type === "MatrixTransform" && `${node.name}`.startsWith(model.hide)).forEach((node) => api.hide(node.instanceID));
                    // A few open their doors on a loop. They stay as they start: closed and still.
                    if ((await ask("getAnimations"))?.length) { await ask("pause"); await ask("seekTo", 0); }
                    if (model.paint || model.clear) {
                        const [materials, tools] = await Promise.all([ask("getMaterialList"), import("./paint.js")]);
                        if (materials && model.paint) tools.paint(api, materials, model.paint);
                        if (materials && model.clear) tools.clear(api, materials, model.clear);
                    }
                    light = await ask("getEnvironment");
                    if (!light?.enabled) light = null;
                    // The car keeps its own light. What goes is its background, which turns black so that the platform shows through (see .turn__frame in the styles), the glow, the darkened border and the blur, which would show where the page ends and the viewer starts.
                    await Promise.all([ask("setFov", LENS), ask("setBackground", { color: [0, 0, 0] }), ask("setPostProcessing", { bloomEnable: false, vignetteEnable: false, grainEnable: false, chromaticAberrationEnable: false, dofEnable: false }), ask("setWireframe", false)]);
                    resolve();
                });
            },
            error() { clearTimeout(late); reject(new Error("no model")); }
        });
    });
    // The viewer keeps its drawing of a hand until someone touches it. The first drag is passed on.
    const touched = (x, y) => { api.mouseDown({ x, y }); api.mouseUp({ x, y }); };
    // Its buttons hide while the camera moves. This brings them back, as moving the mouse over the car would.
    const wake = () => api.mouseMove({ x: frame.clientWidth / 2, y: frame.clientHeight / 2 });
    return { model, frame, start, place, read, shine, touched, wake, gone: floor.gone, get box() { return box; } };
}

/* What moves the cars: your hand, the buttons, or nobody, and then they turn by themselves. With two, both move at once. */
const SPEED = 0.17; // radians a second: a whole turn in 37 seconds
const REST = 2500; // how long they wait after you let go, in ms
const STUDY = 9000; // the same, when you have come close to look at something
const MENU = 30000; // and when you have opened one of the viewer's own menus
const LOW = 0.03;
const HIGH = 1.45;
const mix = (from, to, part) => from + (to - from) * part;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const soften = (part) => 1 - (1 - part) ** 4;

function motion(views, isOpen, onSpin) {
    const [, across, rise] = ANGLES[0];
    const pose = { turn: across + 0.9, rise: rise + 0.07, zoom: 1.12, aside: [0, 0, 0] };
    let near = null; // how close the wheel or the fingers have asked to be
    let spins = !calm.matches;
    let speed = 0; // of the turn, in radians a second. Yours when you let go, and then its own.
    let sense = -1; // which way it turns: the way you last turned it
    let trip = null; // on the way to an angle chosen with the buttons
    let held = false;
    let since = 0; // the last time someone did something
    let before = 0;
    let slow = 0;
    let lit = null;
    let guest = null; // while someone uses the viewer itself: its menus, or the car without our hand in between
    let tabbed = 0;
    let poked = 0;

    // Both cars at the scale of the one that needs more room, so the longer one looks longer.
    function measure() {
        const scale = Math.max(...views.map((view) => distance(view.model, clamp(pose.rise, 0, 1.1), view.frame) * view.model.size));
        views.forEach((view) => { view.base = scale / view.model.size; });
    }
    // And both on the same ground: the camera looks at the same height above it, a little under the middle of the taller one.
    const eyeline = Math.max(...views.map((view) => view.model.high * view.model.size)) / 2 - UP;
    views.forEach((view) => { view.level = eyeline / view.model.size - view.model.high / 2; });
    const put = (but) => views.forEach((view) => {
        if (view === but) return;
        const part = 1 / view.model.size;
        view.place({ turn: pose.turn, rise: pose.rise, far: view.base * pose.zoom, target: pose.aside.map((value, axis) => value * part + (axis === 2 ? view.level : 0)) });
    });

    // Coming closer goes towards what is under the pointer; going away returns to the middle.
    function closer(times, spot) {
        const next = clamp((near?.zoom ?? pose.zoom) * times, 1.05 / Math.max(...views.map((view) => view.base)), 1.35);
        near = { zoom: next, spot: spot || near?.spot || [0, 0] };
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
        views.forEach((view) => view.frame.classList.remove("is-lent"));
        // With the focus back, the next touch on the viewer can be noticed.
        if (views.some((view) => view.box === document.activeElement)) panel.focus({ preventScroll: true });
        since = 0;
        onSpin(spins);
    }
    // The car obeys the viewer; the platform, the light and the other car follow.
    async function follow() {
        const { view } = guest;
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

    function step(now) {
        if (!isOpen()) return;
        const past = Math.min(now - before, 60);
        before = now;
        const used = views.find((view) => view.box === document.activeElement || view.box === document.fullscreenElement);
        // The first drag is passed on to the viewer, which then takes the focus. That is not someone opening a menu.
        if (used && (held || now - poked < 900)) panel.focus({ preventScroll: true });
        else if (used && (guest?.view !== used || guest.wait < MENU && !guest.focused)) { lend(used, now - tabbed < 600 ? Infinity : MENU); guest.focused = true; }
        if (guest && !trip) {
            if (document.fullscreenElement === guest.view.box) guest.since = now;
            if (!spins || now - guest.since < guest.wait) {
                follow();
                if (slow < 40 && (lit === null || Math.abs(pose.turn - lit) > 0.0015)) { lit = pose.turn; views.forEach((view) => view.shine(lit - across)); }
                views.forEach((view) => { if (view !== guest?.view) view.read(); });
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
            const idle = spins && now - since > (pose.zoom < 0.8 ? STUDY : REST);
            // What is left of your push dies down; its own turn comes up slowly.
            speed = mix(speed, idle ? sense * SPEED : 0, 1 - Math.exp(-past / (idle ? 700 : 260)));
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
        if (slow < 40 && (lit === null || Math.abs(pose.turn - lit) > 0.0015)) { lit = pose.turn; views.forEach((view) => view.shine(lit - across)); }
        views.forEach((view) => { view.read(); });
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
            pose.turn -= x * pace;
            pose.rise = clamp(pose.rise + y * pace * 0.8, LOW, HIGH);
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
            const over = event.pointerType === "mouse" && !event.buttons && (event.clientY < box.top + 52 || event.clientY > box.bottom - 52);
            if (!over) leave(); else dwell ||= setTimeout(() => { dwell = 0; if (!guest && !held && isOpen()) lend(view, STUDY, { hover: true }); }, 160);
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
            if (event.type === "pointerup" && path < 6) lend(view, STUDY);
        };
        ["pointerup", "pointercancel", "lostpointercapture"].forEach((name) => pad.addEventListener(name, drop));
        // After a touch the browser sends a click to whatever is there by then: with this layer gone, the viewer.
        pad.addEventListener("touchend", (event) => { if (event.cancelable) event.preventDefault(); }, { passive: false });
        pad.addEventListener("wheel", (event) => {
            event.preventDefault();
            trip = null;
            since = performance.now();
            closer(Math.exp(clamp(event.deltaY * (event.deltaMode ? 30 : 1) * (event.ctrlKey ? 5 : 1), -160, 160) * 0.0014), spot(event.clientX, event.clientY));
        }, { passive: false });
    }
    views.forEach(grip);

    measure();
    put();
    return {
        begin() { before = performance.now(); requestAnimationFrame(step); },
        go(index, time = 1300) {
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
            if (turns) { trip = null; pose.turn += turns[0]; pose.rise = clamp(pose.rise + turns[1], LOW, HIGH); if (turns[0]) sense = Math.sign(turns[0]); measure(); put(); } else if (name === "+" || name === "-") closer(name === "+" ? 0.88 : 1.14); else return false;
            since = performance.now();
            return true;
        },
        fit() { measure(); put(); },
        // The mouse came out of the viewer without touching anything.
        out(target) { if (guest?.hover && !guest.focused && !guest.view.frame.contains(target)) take(); },
        spin() { spins = guest ? true : !spins; if (guest) take(); since = 0; onSpin(spins); }
    };
}

/* The view itself: a panel as big as the window */
let panel;
let views = [];
let drive = null;

const spinner = (on) => (on ? `${icon.pause}<span>${t("Stop", "Parar")}</span>` : `${icon.spin}<span>${t("Turn", "Girar")}</span>`);
const credit = (model) => `${model.shows ? `${t("Shows the", "Muestra el")} ${model.shows}. ` : ""}${t("3D model published by", "Modelo 3D publicado por")} <a href="https://sketchfab.com/3d-models/${model.uid}" target="_blank" rel="noopener">${model.by}</a> ${t("on Sketchfab", "en Sketchfab")}, <a href="https://creativecommons.org/licenses/${model.licence}/4.0/" target="_blank" rel="noopener">CC\u00a0${model.licence.toUpperCase()}</a>${model.paint ? t(". It came in white; the colors are ours", ". Venía en blanco; los colores son nuestros") : ""}.`;
const weight = (list) => number(Math.max(1, Math.round(list.reduce((sum, model) => sum + model.mb, 0))));

function build() {
    panel = document.createElement("dialog");
    panel.className = "turn";
    panel.tabIndex = -1;
    document.body.append(panel);
    panel.addEventListener("click", (event) => {
        if (event.target.closest("[data-shut]")) panel.close();
        const angle = event.target.closest("[data-angle]");
        if (angle) drive?.go(Number(angle.dataset.angle));
        if (event.target.closest("[data-spin]")) drive?.spin();
    });
    panel.addEventListener("pointerover", (event) => drive?.out(event.target));
    panel.addEventListener("keydown", (event) => { if (!event.ctrlKey && !event.metaKey && !event.altKey && drive?.key(event.key)) event.preventDefault(); });
    panel.addEventListener("close", () => {
        hold(false);
        views.forEach((view) => view.gone());
        views = [];
        drive = null;
        // The viewers go with the panel, so they stop using the graphics card.
        setTimeout(() => { if (!panel.open) panel.innerHTML = ""; }, 200);
        if (window.location.hash === "#3d") window.history.replaceState(null, "", window.location.pathname + window.location.search);
    });
    let wait;
    window.addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(() => { if (panel.open) drive?.fit(); }, 200); });
}

async function openTurn(ids) {
    if (!panel) build();
    const all = await getModels();
    const list = ids.filter((id) => all[id]).slice(0, 2).map((id) => ({ id, ...all[id] }));
    if (!list.length) return;
    const names = list.map((model) => model.name);
    // Sizes are compared only when both cars list their length.
    const longest = list.length > 1 && list.every((model) => model.inches) ? Math.max(...list.map((model) => model.inches)) : 0;
    list.forEach((model) => { model.size = longest ? model.inches / longest : 1; });
    panel.setAttribute("aria-label", t(`${names.join(" and ")} in 3D`, `${names.join(" y ")} en 3D`));
    panel.classList.remove("is-ready");
    panel.innerHTML = `<div class="turn__top"><p class="turn__title">${list.length > 1 ? or(...names) : names[0]}</p><button class="turn__shut" type="button" data-shut autofocus>${icon.close}<span>${t("Close", "Cerrar")}</span></button></div>
<div class="turn__cars" style="--n:${list.length}">${list.map((model) => `<div class="turn__car"><div class="turn__frame"><img src="${photoOf(model, window.innerWidth < 600 ? "tall" : "wide")}" alt=""></div></div>`).join("")}</div>
<p class="turn__wait" role="status">${t(`Bringing in the 3D ${list.length > 1 ? "cars" : "car"}, about ${weight(list)} MB`, `Trayendo ${list.length > 1 ? "los coches" : "el coche"} en 3D, unos ${weight(list)} MB`)}<i></i></p>
<div class="turn__foot"><div class="turn__angles" role="group" aria-label="${t("Look from", "Mirar desde")}">${ANGLES.map(([label], index) => `<button class="chip" type="button" data-angle="${index}">${label}</button>`).join("")}<button class="chip" type="button" data-spin>${spinner(!calm.matches)}</button></div><div class="turn__notes">${list.map((model) => `<p>${list.length > 1 ? `<b>${model.name}</b>. ` : ""}${credit(model)}${window.location.pathname === carUrl(model) ? "" : ` <a href="${carUrl(model)}">${t(`Figures of the ${model.name}`, `Ficha del ${model.name}`)}</a>.`}</p>`).join("")}${longest ? `<p>${t("Both at the same scale. Turn one and the other follows.", "Los dos a la misma escala. Gira uno y el otro le sigue.")}</p>` : `<p>${touch.matches ? t("Drag to turn it, pinch to get closer, tap to stop it.", "Arrastra para girarlo, pellizca para acercarte, toca para pararlo.") : t("Drag to turn it, scroll to get closer.", "Arrastra para girarlo, usa la rueda para acercarte.")}</p>`}</div></div>`;
    hold(true);
    panel.showModal();

    const mine = [...panel.querySelectorAll(".turn__frame")].map((frame, index) => viewer(list[index], frame));
    const current = () => panel.open && views === mine;
    views = mine;
    try {
        await getScript();
        if (!current()) return;
        await Promise.all(mine.map((view) => view.start()));
        if (!current()) return;
        const engine = motion(mine, current, (on) => { $("[data-spin]", panel).innerHTML = spinner(on); });
        await new Promise((resolve) => { setTimeout(resolve, 260); });
        if (!current()) return;
        engine.begin();
        drive = engine;
        panel.classList.add("is-ready");
        engine.go(0, 2200);
    } catch {
        if (!current()) return;
        const wait = $(".turn__wait", panel);
        wait.classList.add("is-lost");
        wait.innerHTML = `${t("The 3D view did not load. Check your connection, or", "La vista en 3D no se ha cargado. Comprueba la conexión, o")} <a href="https://sketchfab.com/3d-models/${list[0].uid}" target="_blank" rel="noopener">${t("open it on Sketchfab", "ábrela en Sketchfab")}</a>.`;
    }
}

export { openTurn, getModels };
