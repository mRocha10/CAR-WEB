// Brand page: the room with all the cars of the brand, for the brands whose cars all have a 3D model. This decides where the camera goes, when each light comes on and what the page says; js/room.js draws it.
// Nobody has to touch it: the lights come on, and the camera walks along the room by itself. A drag, the arrows or a name take it to a car.
import { $, $$ } from "./site.js";
import { room, EYE, STEP, SIDE } from "./room.js";
import { STOP } from "./track.js";
import { grain } from "./plinth.js";
import { calm } from "./flow.js";
import { whenIdle, sparing } from "./live.js";
import { icon } from "./icons.js";
import { worn } from "./colors.js";
import { getModels } from "./turntable.js";
import { power, fileOf } from "./lamps.js";
import { t } from "./lang.js";

const hall = $("[data-room]");
const view = $("[data-room-view]", hall);
const names = $$("[data-room-go]", hall); // the first is the whole room
const cards = $$("[data-room-card]", hall); // the same
const [back, next, walk] = ["back", "next", "walk"].map((name) => $(`[data-room-${name}]`, hall));
const cars = cards.slice(1).map((card) => ({ id: card.dataset.roomCard, name: $("h3", card).textContent, side: Number(card.dataset.side), size: card.dataset.size.split(",").map(Number), file: card.dataset.file }));
const last = cars.length - 1;
// With the mouse or the focus on the buttons of a car, the room waits: they would leave under your hand.
const reading = () => cards[0].parentElement.matches(":hover, :focus-within");
const touch = window.matchMedia("(pointer: coarse)").matches;

const PACE = 0.15; // cars a second when it walks by itself: about half a meter a second
const REST = 16000; // how long it waits before walking on after someone moves it, in ms
const DOOR = 5000; // how long you see the whole room before it starts to walk
const GAP = 210; // from one light to the next
const AWAY = 25000; // on a phone, how long the room waits off the screen before it gives its memory back

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const mix = (from, to, part) => from + (to - from) * part;
const smooth = (part) => part * part * (3 - 2 * part);

let made = null; // the room, while it is there
let canvas;
let at = -1; // where the camera is, in cars: -1 is the door, 0 the first car
let goal = -1;
let pace = 0;
let walks = !calm.matches;
let rested = 0; // from when it may walk by itself
let homeward = false; // at the end, on its way back to the door
let inView = false;
let running = false;
let before = 0;
let base = 0;
let aside = 0; // the camera leans a little with the mouse
let lean = 0;
let held = null;
let told = null;
let slow = 0;
let ratio = 0; // how many pixels it draws while it moves, as a part of all of them
let sharp = false;
let leaving = 0;
let later = 0;
let since = [];
const lights = cars.map(() => 0);

/* The camera */
let covered = 0; // how much of the picture the words take, beyond what they take on a normal screen
const measure = () => { covered = clamp((view.getBoundingClientRect().bottom - $(".room__foot", hall).getBoundingClientRect().top) / Math.max(1, view.clientHeight) - 0.24, 0, 0.3) * 1.6; };
function pose(where) {
    const shape = view.clientWidth / Math.max(1, view.clientHeight);
    const wide = clamp((shape - 0.62) / 1.08, 0, 1);
    const door = mix(15.8, 12.6, wide);
    const turn = Math.atan(SIDE / STOP) * mix(1, 0.6, wide);
    const near = clamp(where + 1, 0, 1);
    const y = where < 0 ? mix(-door, -STOP, where + 1) : where * STEP - STOP;
    const first = clamp(Math.floor(where), 0, last);
    const second = Math.min(last, first + 1);
    const yaw = where < 0 ? cars[0].side * turn * smooth(near) : mix(cars[first].side, cars[second].side, smooth(clamp(where - first, 0, 1))) * turn;
    // On a low, wide screen the lens opens until a whole car fits, and the camera looks down a little more, so that the words stand under the car and not over it.
    const up1 = Math.max(mix(mix(0.37, 0.6, wide), mix(0.325, 0.52, wide), smooth(near)) / shape, mix(0.34, 0.3, smooth(near)));
    const across = up1 * shape;
    const pitch = -Math.atan(up1 * (mix(0.1, 0.2, wide) + covered * mix(0.5, 1, smooth(near))));
    const flat = Math.cos(pitch);
    const ahead = [Math.sin(yaw) * flat, Math.cos(yaw) * flat, Math.sin(pitch)];
    const right = [Math.cos(yaw), -Math.sin(yaw), 0];
    const up = [right[1] * ahead[2], -right[0] * ahead[2], right[0] * ahead[1] - right[1] * ahead[0]];
    return { eye: [lean, y, EYE], ahead, right, up, lens: [across, up1] };
}

/* What the page says */
const now = () => clamp(Math.round(at), -1, last);
function tell() {
    const index = now();
    if (index === told) return;
    told = index;
    hall.classList.toggle("is-at", index >= 0);
    cards.forEach((card, i) => { const on = i === index + 1; card.classList.toggle("is-on", on); card.inert = !on; });
    names.forEach((name, i) => { if (i === index + 1) name.setAttribute("aria-current", "true"); else name.removeAttribute("aria-current"); });
    const name = names[index + 1];
    const row = name.parentElement;
    row.scrollTo({ left: name.offsetLeft - (row.clientWidth - name.offsetWidth) / 2, behavior: calm.matches ? "auto" : "smooth" });
    back.disabled = index < 0;
}
const say = () => { cards[0].parentElement.setAttribute("aria-live", walks ? "off" : "polite"); walk.innerHTML = walks ? `${icon.pause}<span class="sr">${t("Stop the walk", "Parar el paseo")}</span>` : `${icon.play}<span class="sr">${t("Walk along the room", "Pasear por la sala")}</span>`; };

/* The names over the cars, seen from the door */
const tags = cars.map((car) => { const tag = document.createElement("span"); tag.className = "room__tag"; tag.textContent = car.name; tag.setAttribute("aria-hidden", "true"); return tag; });
function pin(camera) {
    const [w, h] = [view.clientWidth, view.clientHeight];
    const shown = clamp(1 - (at + 1) * 2.2, 0, 1);
    const edge = { "-1": -Infinity, 1: Infinity }; // where the last name on each side ends, from the nearest car to the farthest
    cars.forEach((car, i) => {
        const [x, y, away] = made.project([car.side * SIDE, i * STEP, car.size[2] + 0.16], camera);
        const [left, top] = [(x + 1) / 2 * w, (1 - y) / 2 * h];
        const half = tags[i].offsetWidth / 2 + 5;
        const free = car.side < 0 ? left - half > edge[-1] : left + half < edge[1];
        const seen = shown * lights[i] * (free && away > 0 && left - half > 0 && left + half < w ? 1 : 0);
        if (seen) edge[car.side] = car.side < 0 ? left + half : left - half;
        tags[i].style.opacity = seen.toFixed(2);
        tags[i].style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) translate(-50%, -100%)`;
    });
}

/* The pictures. The nearest cars first, two at a time, and the big ones only around the camera. */
const absent = new Set(); // the cars whose pictures did not come: their light stays off
async function fill(own) {
    const small = window.innerWidth < 760 ? "-small" : "";
    const queue = cars.map((_, i) => i);
    const work = async () => {
        while (queue.length && made === own) {
            const index = queue.shift();
            const get = () => own.take(index, `${cars[index].file}${small}.avif`);
            await get().catch(() => new Promise((done) => { setTimeout(done, 2500); }).then(get)).catch(() => absent.add(index));
            wake();
        }
    };
    // The headlights come with them. Without theirs, a car stays with its lights off.
    getModels(cars.map((car) => car.id)).then((all) => Promise.all(cars.map((car, i) => all[car.id]?.lamps && own.dress(i, all[car.id].lamps, fileOf(car.id)).then(wake)))).catch(() => {});
    await Promise.all([work(), work()]);
    if (made === own && absent.size === cars.length) fail();
}
const asked = new Set();
function sharpen() {
    const own = made;
    cars.forEach((car, i) => {
        const close = Math.abs(i - Math.max(0, goal ?? at)) <= 1 || Math.abs(i - at) <= 1.4;
        if (close && own.has(i) && !own.has(i, "near") && !asked.has(i)) {
            asked.add(i);
            own.take(i, `${car.file}-near.avif`, { near: true }).then(wake, () => {}).finally(() => asked.delete(i));
        } else if (!close && own.has(i, "near") && Math.abs(i - at) > 3) own.leave(i);
    });
}

// A tube of light coming on: a flash, almost nothing, and then all of it.
const spark = (past) => (past <= 0 ? 0 : past < 70 ? (past / 70) * 0.8 : past < 150 ? mix(0.8, 0.15, (past - 70) / 80) : past < 230 ? mix(0.15, 0.9, (past - 150) / 80) : past < 300 ? mix(0.9, 0.55, (past - 230) / 70) : mix(0.55, 1, smooth(clamp((past - 300) / 420, 0, 1))));

function size() {
    const full = grain(view, touch ? 1.9e6 : 3.2e6);
    const part = sharp ? 1 : ratio;
    const [w, h] = [Math.round(view.clientWidth * full * part), Math.round(view.clientHeight * full * part)];
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}
const open = () => made && ready && inView && !$("dialog[open]") && !document.hidden;

function step(time) {
    if (!open()) { running = false; return; }
    const past = Math.min(time - before, 50);
    const real = time - before;
    before = time;
    const dt = past / 1000;
    let moves = false;
    let settled = false; // almost there: it already looks still

    base = Math.min(1, base + dt / 1.1);
    if (base < 1) moves = true;
    const beam = power();
    if (beam > 0 && beam < 1) moves = true;
    // Each light waits for its car and for the one before it.
    cars.forEach((_, i) => {
        const here = made.has(i) || absent.has(i);
        if (!since[i] && here && (!i || (since[i - 1] && time - since[i - 1] > GAP))) since[i] = time;
        const on = !since[i] || absent.has(i) ? 0 : calm.matches ? smooth(clamp((time - since[i]) / 500, 0, 1)) : spark(time - since[i]);
        if (!since[i] ? here : time - since[i] < 760) moves = true;
        // At a car, the rest of the room goes down a little.
        const far = smooth(clamp(Math.abs(i - at) - 0.15, 0, 1)) * smooth(clamp(at + 1, 0, 1));
        lights[i] = on * (1 - 0.4 * far);
        made.lights[i] = lights[i];
        // Its headlights come on after the ring over it.
        const ahead = !since[i] ? 0 : calm.matches ? 1 : smooth(clamp((time - since[i] - 650) / 800, 0, 1));
        if (since[i] && ahead < 1) moves = true;
        made.lamps[i] = ahead * beam;
    });
    const lit = since.filter(Boolean).length === cars.length;

    if (held) { moves = true; } else if (walks && lit && time > begins() && !reading()) {
        // By itself: along the room, a stop at the end, and back to the door.
        if (homeward) {
            goal = -1;
            if (at < -0.985 && Math.abs(pace) < 0.02) { homeward = false; rested = time + DOOR; }
        } else {
            goal = null;
            pace = mix(pace, PACE * (at > last - 0.6 ? Math.max(0.12, (last - at) / 0.6) : 1), 1 - Math.exp(-dt / 0.9));
            at = Math.min(last, at + pace * dt);
            if (at > last - 0.012) { homeward = true; pace = 0; goal = last; rested = time + 4200; }
        }
        moves = true;
    }
    if (!held && goal !== null) {
        // A spring with no bounce, and a top speed for the long way back.
        const pull = 2.7;
        pace += (pull * pull * (goal - at) - 2 * pull * pace) * dt;
        const most = homeward ? 1.5 : 4.5; // by itself it goes back at a walk, not at a run
        pace = clamp(pace, -most, most);
        at += pace * dt;
        const left = Math.abs(goal - at);
        if (left < 0.0008 && Math.abs(pace) < 0.002) { at = goal; pace = 0; } else moves = true;
        settled = left < 0.03 && Math.abs(pace) < 0.09;
    }
    const sway = aside * 0.3;
    if (Math.abs(sway - lean) > 0.001) { lean = mix(lean, sway, 1 - Math.exp(-dt / 0.35)); moves = true; } else lean = sway;

    // While it moves it draws as many pixels as this device can keep up with. Still, it draws them all.
    if (moves && lit && real < 200) {
        slow = real > 27 ? slow + 1 : Math.max(0, slow - 0.5);
        if (slow > 14 && ratio > 0.5) { ratio = Math.max(0.5, ratio * 0.84); slow = 0; }
    }
    sharp = !moves || (settled && lit && Math.abs(sway - lean) < 0.01);
    size();
    const camera = pose(at);
    if (!made.draw(camera, smooth(base))) { fail(); return; }
    canvas.classList.add("is-on");
    pin(camera);
    tell();
    sharpen();
    if (moves) { requestAnimationFrame(step); return; }
    // Nothing moves, so nothing is drawn until someone does something or it is time to walk on.
    running = false;
    clearTimeout(later);
    if (walks && lit) later = setTimeout(wake, Math.max(500, begins() - time + 20));
}
const begins = () => Math.max(rested, since[last] + DOOR);
function wake() { if (running || !open()) return; running = true; before = performance.now(); requestAnimationFrame(step); }

/* Where to */
function go(index, wait = REST) {
    goal = clamp(index, -1, last);
    homeward = false;
    rested = performance.now() + wait;
    if (calm.matches) { at = goal; pace = 0; }
    wake();
}
names.forEach((name, i) => name.addEventListener("click", () => go(i - 1)));
back.addEventListener("click", () => go(Math.ceil((goal ?? at) - 0.001) - 1));
next.addEventListener("click", () => { const to = Math.floor((goal ?? at) + 0.001) + 1; go(to > last ? -1 : to); });
walk.addEventListener("click", () => { walks = !walks; rested = 0; if (!walks) goal = at; say(); wake(); });
view.addEventListener("keydown", (event) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!way || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    (way > 0 ? next : back).click();
});

// Which car is under a point of the screen. The nearest one wins.
function under(x, y) {
    if (!made) return -1;
    const area = view.getBoundingClientRect();
    const camera = pose(at);
    const [px, py] = [((x - area.left) / area.width) * 2 - 1, 1 - ((y - area.top) / area.height) * 2];
    return cars.findIndex((car, i) => {
        const [cx, cy, away] = made.project([car.side * SIDE, i * STEP, car.size[2] / 2], camera);
        return away > 1.5 && lights[i] > 0.1 && Math.abs(px - cx) < 2.35 / away / camera.lens[0] && Math.abs(py - cy) < (car.size[2] / 2 + 0.35) / away / camera.lens[1];
    });
}
view.addEventListener("pointerdown", (event) => {
    if (event.button || !made) return;
    held = { id: event.pointerId, x: event.clientX, y: event.clientY, from: event.clientX, path: 0, speed: 0, time: event.timeStamp };
    pace = 0;
});
view.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse" && !held) {
        aside = (event.clientX / window.innerWidth) * 2 - 1;
        view.classList.toggle("is-over", under(event.clientX, event.clientY) >= 0);
        wake();
    }
    if (held?.id !== event.pointerId) return;
    const x = event.clientX - held.from;
    held.path += Math.abs(x);
    held.from = event.clientX;
    if (held.path < 5) return;
    if (!view.hasPointerCapture(event.pointerId)) { view.setPointerCapture(event.pointerId); view.classList.add("is-held"); }
    // Half a screen is one car, and past the ends it gives way less and less.
    const push = -x / clamp(view.clientWidth * 0.5, 170, 460);
    at = clamp(at + push * (at < -1 || at > last ? 0.3 : 1), -1.25, last + 0.25);
    const passed = Math.max(4, event.timeStamp - held.time);
    held.speed = mix(held.speed, (push * 1000) / passed, 0.4);
    held.time = event.timeStamp;
    wake();
});
const drop = (event) => {
    if (held?.id !== event.pointerId || (event.type === "lostpointercapture" && event.target !== view)) return; // a finger starts out held by the canvas, which then lets go of it
    const { path, speed, time } = held;
    held = null;
    view.classList.remove("is-held");
    if (event.type === "pointerup" && path < 5) {
        const car = under(event.clientX, event.clientY);
        if (car >= 0) go(car); else wake();
        return;
    }
    if (path < 5) { goal = clamp(Math.round(at), -1, last); wake(); return; }
    pace = event.timeStamp - time < 80 ? clamp(speed, -4, 4) : 0;
    go(Math.round(at + clamp(pace * 0.35, -1.4, 1.4)));
};
["pointerup", "pointercancel", "lostpointercapture"].forEach((name) => view.addEventListener(name, drop));
view.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse") { aside = 0; view.classList.remove("is-over"); wake(); } });

/* The room itself is prepared while the page is idle, and the pictures of the cars come with the first scroll. Without WebGL, or to spare data, there is a picture of the room instead. */
function fail() {
    made?.gone();
    made = null;
    running = false;
    canvas?.remove();
    if (hall.classList.contains("is-still")) return;
    hall.classList.add("is-still");
    const still = Object.assign(document.createElement("img"), { className: "room__still", src: hall.dataset.still, alt: hall.dataset.alt, loading: "lazy" });
    view.replaceChildren(still);
    ["tabindex", "role", "aria-label"].forEach((name) => view.removeAttribute(name));
    cards.forEach((card) => { card.inert = false; });
}
let ready = false;
let lost = 0;
let near = false; // the same as inView, but it does not change when the room is rebuilt
let coming = false; // someone is on the way: time to bring the pictures
const come = () => { if (coming) return; coming = true; if (ready) fill(made); };
function build() {
    if (made || hall.classList.contains("is-still")) return;
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    view.prepend(canvas);
    measure();
    made = room(canvas, cars, hall.dataset.room);
    if (!made) { fail(); return; }
    ratio ||= touch ? 0.8 : 0.9;
    base = 0;
    since = [];
    absent.clear();
    asked.clear();
    const own = made;
    // A phone can take the memory back whenever it wants. The room is built again once, and after that the picture stays.
    canvas.addEventListener("webglcontextlost", () => {
        if (made !== own) return;
        if ((lost += 1) > 1) { fail(); return; }
        inView = false;
        shut();
        setTimeout(() => { inView = near; build(); if (near) come(); wake(); }, 1200);
    });
    // The name at the end of the room is written with the letters of the site.
    Promise.resolve(document.fonts?.load('700 200px "Mona Sans"', hall.dataset.room)).catch(() => {}).then(() => own.warm()).then((works) => { if (made !== own) return; if (!works) { fail(); return; } ready = true; if (coming) fill(own); wake(); });
}
function shut() {
    if (!made || inView) return;
    const old = made;
    made = null;
    ready = false;
    coming = false;
    old.gone();
    canvas.remove();
}
view.append(...tags);
$$('a[href="#room"]').forEach((link) => link.addEventListener("click", (event) => { event.preventDefault(); hall.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" }); }));
// The full screen view opens each car in the color it has here.
hall.addEventListener("click", (event) => { const card = event.target.closest("[data-turn]")?.closest("[data-color]"); if (card) worn.set(card.dataset.roomCard, card.dataset.color); }, true);
say();
tell();
hall.classList.add("is-live");
measure();
if (sparing()) fail();
else {
    whenIdle(() => {
        new IntersectionObserver(([entry]) => { if (entry.isIntersecting) build(); }, { rootMargin: "70% 0px" }).observe(hall);
        new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            near = inView;
            clearTimeout(leaving);
            if (inView) { build(); come(); wake(); } else if (touch) leaving = setTimeout(shut, AWAY);
        }, { threshold: 0.12 }).observe(hall);
    });
    window.addEventListener("scroll", () => { if (window.scrollY > 40) come(); }, { passive: true });
    document.addEventListener("close", wake, true);
    document.addEventListener("lights", wake);
    document.addEventListener("visibilitychange", wake);
    let fits = 0;
    window.addEventListener("resize", () => { clearTimeout(fits); fits = setTimeout(() => { measure(); wake(); }, 120); });
}
