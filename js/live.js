// A photo of a car that turns into the car: the 3D model loads behind the photo and takes its place by itself when it is ready.
// The garage of each brand (js/showroom.js) uses one seat() per car. On the other pages every big photo of a car is a seat, and settle() decides which one loads next.
import { $, $$ } from "./site.js";
import { viewer, motion, getModels, getScript, spinner, touch } from "./turntable.js";
import { paints, connect, shade, nearest, wornBy } from "./colors.js";
import { credit } from "./credit.js";
import { switcher } from "./lamps.js";
import { t } from "./lang.js";

// With little data, a very slow line or little memory the photo stays, and the 3D view is one tap away.
const sparing = () => {
    const net = navigator.connection;
    return Boolean(net?.saveData) || /2g/.test(net?.effectiveType || "") || navigator.deviceMemory < 3;
};
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });

/* One car in its place */
// host: what gets the class is-ready. photo: the picture it stands in front of. onLoad: how much of it has arrived, from 0 to 1.
// state: nothing yet, "loading", "ready", or "still" when it stays as a photo.
function seat({ id, host, photo, onLoad = () => {}, onSpin = () => {} }) {
    let visit = null;
    const it = {
        id, host, state: "", why: "", view: null, stage: null, model: null, size: 1,
        // Gives back true when the car is there, and false when it was sent away in the meantime or stays as a photo (why says the reason).
        async bring() {
            const mine = {};
            const gone = () => visit !== mine;
            visit = mine;
            it.state = "loading";
            onLoad(0);
            try {
                const all = await getModels();
                if (gone()) return false;
                it.model = { size: it.size, ...all[id], id };
                if (sparing()) {
                    it.state = "still";
                    it.why = t(`To save data it does not load in 3D by itself: it is about ${Math.round(it.model.mb)} MB.`, `Para ahorrar datos no se carga solo en 3D: son unos ${Math.round(it.model.mb)} MB.`);
                    return false;
                }
                await getScript();
                if (gone()) return false;
                it.stage = document.createElement("div");
                it.stage.className = "live";
                it.stage.tabIndex = -1;
                it.stage.inert = true; // until it can be seen
                it.stage.innerHTML = `<div class="turn__frame"></div><div class="rig">${it.model.body ? paints(it.model) : ""}${it.model.lamps ? switcher() : ""}<button class="rig__stop" type="button" data-stop>${spinner(!calm.matches)}</button></div>`;
                photo.after(it.stage);
                it.view = viewer(it.model, it.stage.firstChild, { inline: true, color: shade(wornBy(it.model), it.model), onLoad(part) { if (!gone()) onLoad(part * 0.96); } });
                it.view.seat = it;
                it.view.away = it.seen === false;
                await it.view.start();
                if (!it.view.away) await it.view.quiet();
                if (gone()) return false;
                const row = $("[data-paints]", it.stage);
                if (row) it.wear = connect(row, it.model, () => it.view);
                $("[data-stop]", it.stage).addEventListener("click", () => onSpin());
                it.state = "ready";
                const show = () => { it.stage.inert = false; host.classList.add("is-ready"); };
                // Off the screen browsers do not let the viewer draw. The photo stays until someone gets there and the car has been drawn once.
                if (it.view.away) it.late = async () => { it.late = null; await it.view.quiet(); if (!gone()) show(); };
                else show();
                return true;
            } catch {
                if (gone()) return false;
                it.drop();
                it.state = "still";
                it.why = t("The 3D model did not load, so the photo stays.", "El 3D no ha cargado, así que se queda la foto.");
                return false;
            }
        },
        drop() {
            visit = null;
            it.view?.gone();
            it.stage?.remove();
            it.view = null;
            it.stage = null;
            it.wear = null;
            it.late = null;
            it.state = "";
            it.why = "";
            host.classList.remove("is-ready");
        },
        spinning(on) { const button = it.stage && $("[data-stop]", it.stage); if (button) button.innerHTML = spinner(on); }
    };
    made.push(it);
    return it;
}
// A color picked in the full screen view is there when it closes.
const made = [];
document.addEventListener("close", () => made.forEach((it) => it.wear?.(wornBy(it.model))), true);
// Whoever picks a color in the viewer's own menu means the car, not the lines of its mesh.
const onMesh = (view, code) => { view.plain(); view.seat?.wear?.(nearest(code)); };

/* The big photos of a page. Those side by side turn as one and stand at the same scale. */
const KEEP = touch.matches ? 2 : 4; // each car in 3D takes a good piece of the graphics card
const rows = [];
let busy = null;
let begun = false;
const open = () => $("dialog[open]");
const all = () => rows.flatMap((row) => row.seats);

// The next one to load: first what is on screen, then what is close to it. One at a time, so the page never stutters.
async function settle() {
    if (!begun || open()) return;
    if (busy) {
        // It went off the screen halfway, where it hardly moves on, and another one is being looked at.
        if (!busy.seen && all().some((it) => it.seen && !it.state)) busy.row.empty(busy);
        return;
    }
    const next = all().filter((it) => !it.state && it.near).sort((a, b) => b.seen - a.seen)[0];
    if (!next) return;
    const up = all().filter((it) => it.state === "ready");
    const far = up.length < KEEP ? null : up.find((it) => !it.near) || (next.seen ? up.find((it) => !it.seen) : null);
    if (up.length >= KEEP && !far) return;
    busy = next;
    if (far) {
        far.row.empty(far);
        await wait(300);
        if (busy !== next) return;
    }
    next.row.say(next, t("Loading it in 3D…", "Cargándolo en 3D…"));
    const came = await next.bring();
    if (busy !== next) return; // it was sent away in the meantime, and another one may be loading
    busy = null;
    if (came) next.row.join(next);
    else if (next.state === "still") {
        next.row.say(next, next.why);
        // A line that failed once is often back a moment later.
        next.tries = (next.tries || 0) + 1;
        if (!sparing() && next.tries < 4) setTimeout(() => { if (next.state === "still") { next.state = ""; settle(); } }, 5000 * next.tries);
    }
    settle();
}

// find: gives the cars of the row as they are now, [{ id, host, photo, note, length }].
function row(find) {
    const own = { seats: [] };
    let engine = null;
    const ready = () => own.seats.filter((it) => it.state === "ready");
    const isOpen = () => ready().some((it) => it.seen) && !open();
    // Two cars turning leave the next one so little of the computer that it takes four times as long. They stop for it, and all set off together.
    const waits = () => Boolean(busy?.seen) && ready().filter((it) => it.seen).length > 1;
    const near = new IntersectionObserver((entries) => { entries.forEach((entry) => { entry.target.seat.near = entry.isIntersecting; }); settle(); }, { rootMargin: "70% 0px" });
    const seen = new IntersectionObserver((entries) => {
        entries.forEach((entry) => { const it = entry.target.seat; it.seen = entry.isIntersecting; if (it.view) it.view.away = !it.seen; if (it.seen) it.late?.(); });
        if (isOpen()) { engine.fit(); engine.begin(); }
        settle();
    }, { threshold: 0.1 });
    let fits = 0;
    const frames = new ResizeObserver(() => { clearTimeout(fits); fits = setTimeout(() => engine?.fit(), 120); });
    // Two cars, two lengths: the longest fills the platform. Cars that do not list theirs stand at full size.
    const scale = () => {
        const list = own.seats.map((it) => it.length);
        const longest = list.length > 1 && list.every(Boolean) ? Math.max(...list) : 0;
        own.seats.forEach((it) => { it.size = longest ? it.length / longest : 1; if (it.model) it.model.size = it.size; });
    };
    Object.assign(own, {
        say(it, text) { if (it.note) it.note.innerHTML = text; },
        join(it) {
            const first = !engine;
            engine ||= motion([], { isOpen, waits, inline: true, onMesh, onSpin: (on) => ready().forEach((other) => other.spinning(on)) });
            const alone = ready().length === 1;
            it.view.away = !it.seen;
            scale();
            engine.seat(ready().map((other) => other.view));
            it.spinning(engine.spins);
            frames.observe(it.stage.firstChild);
            own.say(it, `${it.host.dataset.called ? `<b>${it.host.dataset.called}.</b> ` : ""}${credit(it.model)}`);
            $$(`[data-turn]`, it.host).forEach((link) => { const label = $("[data-label]", link); if (label) label.textContent = t("Enlarge", "Ampliar"); });
            if (alone) engine.go(0, first ? 2200 : 1300);
            engine.begin();
        },
        empty(it) {
            if (busy === it) { busy = null; setTimeout(settle, 0); }
            if (it.stage) frames.unobserve(it.stage.firstChild);
            it.drop();
            engine?.seat(ready().map((other) => other.view));
            own.say(it, "");
            $$(`[data-turn]`, it.host).forEach((link) => { const label = $("[data-label]", link); if (label) label.textContent = t("In 3D", "En 3D"); });
        },
        // The cars on the page have changed.
        update() {
            const now = find();
            const kept = now.map((place) => own.seats.find((it) => it.id === place.id && it.host === place.host));
            own.seats.filter((it) => !kept.includes(it)).forEach((it) => { own.empty(it); if (!now.some((place) => place.host === it.host)) { near.unobserve(it.host); seen.unobserve(it.host); } });
            own.seats = now.map((place, i) => {
                if (kept[i]) return kept[i];
                const before = place.host.seat;
                const it = Object.assign(seat({ ...place, onSpin: () => engine.spin(), onLoad: (part) => place.host.style.setProperty("--load", Math.max(0.05, part).toFixed(3)) }), { row: own, note: place.note, length: place.length, near: before?.near, seen: before?.seen });
                place.host.seat = it;
                if (!before) {
                    place.host.addEventListener("keydown", (event) => { if (event.key === "Tab") engine?.key("Tab"); });
                    near.observe(place.host);
                    seen.observe(place.host);
                }
                return it;
            });
            scale();
            if (ready().length) engine.seat(ready().map((it) => it.view));
            settle();
        }
    });
    rows.push(own);
    own.update();
    // Something open over the page stops the cars. When it closes they go on.
    document.addEventListener("close", () => { if (isOpen()) engine.begin(); settle(); }, true);
    return own;
}
// On a phone the full screen view needs the room the cars of the page take.
if (KEEP < 3) document.addEventListener("click", (event) => { if (event.target.closest("[data-turn]")) all().filter((it) => it.state === "ready" || it.state === "loading").forEach((it) => it.row.empty(it)); }, true);
window.addEventListener("online", () => { all().forEach((it) => { if (it.state === "still" && !sparing()) it.state = ""; }); settle(); });

// The photos come first: nothing is asked for until the page has loaded and the browser has a moment.
const idle = window.requestIdleCallback || ((run) => setTimeout(run, 200));
const whenIdle = (run) => { const soon = () => idle(run, { timeout: 1500 }); if (document.readyState === "complete") soon(); else window.addEventListener("load", soon, { once: true }); };
whenIdle(() => { begun = true; settle(); });

// The openings with one car: the page of a car, of a body style and others. The build marks them with data-live.
$$("[data-live]").forEach((host) => row(() => [{ id: host.dataset.live, host, photo: $(".bay__photo, .band__photo", host), note: $("[data-said]", host) }]));

export { seat, row, onMesh, whenIdle, sparing, calm };
