// A photo of a car that turns into the car. First a picture of its 3D model takes the place of the photo, already on its platform. The model loads behind it and comes in over it, in the same place, when it is ready.
// The garage of each brand (js/showroom.js) uses one seat() per car. On the other pages every big photo of a car is a seat, and settle() decides which one loads next.
import { $, $$ } from "./site.js";
import { viewer, motion, side, getModels, getScript, spinner, touch, ANGLES } from "./turntable.js";
import { paints, connect, shade, nearest, wornBy } from "./colors.js";
import { credit } from "./credit.js";
import { switcher } from "./lamps.js";
import { t } from "./lang.js";

// A photo with relief (js/relief.js) is a small file of ours: it neither waits for its turn nor asks anything of Sketchfab.
let known = null;
const light = (it) => Boolean(known?.[it.id]?.relief);
// With little data, a very slow line or little memory the photo stays, and the 3D view is one tap away.
const sparing = () => {
    const net = navigator.connection;
    return Boolean(net?.saveData) || /2g/.test(net?.effectiveType || "") || navigator.deviceMemory < 3;
};
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const wait = (time) => new Promise((resolve) => { setTimeout(resolve, time); });

// Its picture shows the car as its model comes. One that wears another color has to wait for the viewer.
const posable = (model) => Boolean(model.pose) && wornBy(model) === (model.body?.start || "own");

/* One car in its place */
// host: what gets the class is-posed when the car is on its platform in a picture, and is-ready when it is there in 3D. photo: the photo it stands in front of.
// onLoad: how much of it has arrived, from 0 to 1. align: puts it at its scale; a car on its own does not need it.
// state: nothing yet, "loading", "ready", or "still" when it stays as a picture.
function seat({ id, host, photo, onLoad = () => {}, onSpin = () => {}, align = null }) {
    let visit = null;
    let posing = null;
    const line = (part) => { host.style.setProperty("--part", part.toFixed(3)); onLoad(part); };
    const it = {
        id, host, state: "", why: "", view: null, stage: null, model: null, size: 1, posed: false, stood: null,
        build(posed = false) {
            if (it.stage) return;
            it.stage = document.createElement("div");
            it.stage.className = "live";
            it.stage.tabIndex = -1;
            it.stage.inert = true; // until it can be used
            it.stage.innerHTML = `<div class="turn__frame"></div><i class="live__load"></i><div class="rig">${it.model.body ? paints(it.model) : ""}${it.model.lamps ? switcher() : ""}<button class="rig__stop" type="button" data-stop>${spinner(!calm.matches)}</button></div>`;
            photo.after(it.stage);
            it.view = viewer(it.model, it.stage.firstChild, { inline: true, posed, onLoad(part) { if (visit) line(part * 0.96); } });
            it.view.seat = it;
            $("[data-stop]", it.stage).addEventListener("click", () => onSpin());
        },
        align() { if (align) { align(); return; } side([it.view], ANGLES[0][2]); it.view.stand(); },
        // The car on its platform, in a picture of this same model, as soon as the page opens. One in another color, or without its picture, keeps its photo until the viewer comes.
        pose() { if (!posing && it.state !== "ready") it.stood = it.goes(); },
        async goes() {
            const mine = {};
            posing = mine;
            try {
                const all = await getModels();
                if (posing !== mine || sparing()) return;
                it.model ||= { size: it.size, ...all[id], id };
                if (!posable(it.model)) return;
                it.build(true);
                if (!await it.view.pose() || posing !== mine || it.state === "ready") return;
                it.posed = true;
                it.align();
                host.classList.add("is-posed");
                it.row?.say(it);
                // Its lamps come on, and someone may switch them.
                await new Promise((next) => { requestAnimationFrame(() => setTimeout(next, 0)); }); // it is on screen
                if (posing !== mine) return;
                const shine = () => { if (posing !== mine || it.state === "ready") return; if (it.seen !== false) it.view.stand(); requestAnimationFrame(shine); };
                shine();
                await it.view.lit();
            } catch { /* the photo stays */ }
        },
        // Gives back true when the car is there, false when it stays as a picture (why says the reason), and null when it was sent away in the meantime. after: something to wait for.
        async bring(after) {
            const mine = {};
            const gone = () => visit !== mine;
            visit = mine;
            it.state = "loading";
            line(0);
            try {
                await after;
                const all = await getModels();
                if (gone()) return null;
                it.model ||= { size: it.size, ...all[id], id };
                if (sparing() && !it.model.relief) {
                    visit = null;
                    it.state = "still";
                    it.why = t(`To save data it does not load in 3D by itself: it is about ${Math.round(it.model.mb)} MB.`, `Para ahorrar datos no se carga solo en 3D: son unos ${Math.round(it.model.mb)} MB.`);
                    return false;
                }
                // First its picture and its platform, which take the graphics card for a moment. The viewer would leave them waiting for many seconds.
                await Promise.all([it.model.relief ? null : getScript(), Promise.race([it.stood, wait(2500)])]);
                if (gone()) return null;
                it.build();
                it.view.dress(shade(wornBy(it.model), it.model));
                it.view.away = it.seen === false;
                host.classList.add("is-loading");
                await it.view.start();
                if (gone()) return null;
                if (it.posed) { it.align(); it.view.hold(); }
                if (!it.view.away) await it.view.quiet();
                if (gone()) return null;
                const row = $("[data-paints]", it.stage);
                if (row) it.wear = connect(row, it.model, () => it.view);
                it.state = "ready";
                host.classList.remove("is-loading");
                const show = () => { it.stage.inert = false; host.classList.add("is-ready"); const { view } = it; setTimeout(() => view.bare(), 1600); };
                // Off the screen browsers do not let the viewer draw. The picture stays until someone gets there and the car has been drawn once.
                if (it.view.away) it.late = async () => { it.late = null; await it.view.quiet(); if (!gone()) show(); };
                else show();
                return true;
            } catch {
                if (gone()) return null;
                it.halt();
                it.state = "still";
                it.why = it.model?.relief ? "" : it.posed ? t("The 3D view is not loading right now.", "El 3D no carga ahora mismo.") : t("The 3D model did not load, so the photo stays.", "El 3D no ha cargado, así que se queda la foto.");
                return false;
            }
        },
        // Stops loading. A car that is on its platform stays there.
        halt() {
            if (!it.posed) { it.drop(); return; }
            visit = null;
            it.state = "";
            host.classList.remove("is-loading");
            it.view.hush();
        },
        drop() {
            visit = null;
            posing = null;
            it.stood = null;
            it.view?.gone();
            it.stage?.remove();
            it.posed = false;
            it.view = null;
            it.stage = null;
            it.wear = null;
            it.late = null;
            it.state = "";
            it.why = "";
            host.classList.remove("is-ready", "is-posed", "is-loading");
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
const AT_ONCE = touch.matches ? 1 : 2; // how many load at the same time, when both are on screen
const TOGETHER = 6000; // how long the first car waits for the one at its side to set off, in ms
const rows = [];
let begun = false;
const open = () => $("dialog[open]");
const all = () => rows.flatMap((row) => row.seats);

// First every car that is near goes on its platform, in a picture. Then their 3D models load: what is on screen, and after it what is close to it.
function settle() {
    if (open()) return;
    const list = all();
    list.forEach((it) => { if (it.near) it.pose(); else if (it.posed && !it.state) it.row.empty(it); });
    if (!begun) return;
    const next = list.filter((it) => !it.state && it.near).sort((a, b) => light(b) - light(a) || b.seen - a.seen)[0];
    if (!next) return;
    // One went off the screen halfway, where it hardly moves on, and another one is being looked at.
    const lost = next.seen && list.find((it) => it.state === "loading" && !it.seen);
    if (lost) lost.row.empty(lost, true);
    const on = list.filter((it) => it.state === "loading");
    if (!light(next) && on.filter((it) => !light(it)).length >= (next.seen ? AT_ONCE : 1)) return;
    const up = list.filter((it) => it.state === "ready");
    let far = null;
    if (up.length + on.length >= KEEP) {
        far = up.find((it) => !it.near) || (next.seen ? up.find((it) => !it.seen) : null);
        if (!far) return;
        far.row.empty(far);
    }
    fetchIn(next, far && wait(300));
    settle();
}
async function fetchIn(next, after) {
    next.row.say(next, next.posed || light(next) ? "" : t("Loading it in 3D…", "Cargando en 3D…"));
    const came = await next.bring(after);
    if (came === null) return; // it was sent away in the meantime
    if (came) next.row.join(next);
    else {
        next.row.say(next, next.why);
        // A line that failed once is often back a moment later.
        next.tries = (next.tries || 0) + 1;
        if (!sparing() && next.tries < 6) setTimeout(() => { if (next.state === "still") { next.state = ""; settle(); } }, 5000 * next.tries);
    }
    settle();
}

// find: gives the cars of the row as they are now, [{ id, host, photo, note, length }].
function row(find) {
    const own = { seats: [] };
    let engine = null;
    const ready = () => own.seats.filter((it) => it.state === "ready");
    const isOpen = () => ready().some((it) => it.seen) && !open();
    let since = 0; // when the first one was ready
    const waits = () => {
        const here = own.seats.filter((it) => it.seen);
        // Two cars turning leave the next one so little of the computer that it takes four times as long. They stop for it, and all set off together.
        if (here.filter((it) => it.state === "ready").length > 1 && all().some((it) => it.state === "loading" && it.seen)) return true;
        return performance.now() - since < TOGETHER && here.some((it) => it.posed && it.state === "loading");
    };
    const near = new IntersectionObserver((entries) => { entries.forEach((entry) => { entry.target.seat.near = entry.isIntersecting; }); settle(); }, { rootMargin: "70% 0px" });
    const seen = new IntersectionObserver((entries) => {
        entries.forEach((entry) => { const it = entry.target.seat; it.seen = entry.isIntersecting; if (it.view) it.view.away = !it.seen; if (it.seen) it.late?.(); });
        if (isOpen()) { engine.fit(); engine.begin(); }
        settle();
    }, { threshold: 0.1 });
    let fits = 0;
    const frames = new ResizeObserver(() => { clearTimeout(fits); fits = setTimeout(() => { stand(); engine?.fit(); }, 120); });
    // Two cars, two lengths: the longest fills the platform. Cars that do not list theirs stand at full size.
    const scale = () => {
        const list = own.seats.map((it) => it.length);
        const longest = list.length > 1 && list.every(Boolean) ? Math.max(...list) : 0;
        own.seats.forEach((it) => { it.size = longest ? it.length / longest : 1; if (it.model) it.model.size = it.size; });
    };
    // The ones in a picture, at the same scale as the rest.
    const stand = () => {
        const there = own.seats.filter((it) => it.view);
        if (!there.length) return;
        scale();
        side(there.map((it) => it.view), ANGLES[0][2]);
        there.filter((it) => it.posed && it.state !== "ready").forEach((it) => { it.view.stand(); frames.observe(it.stage.firstChild); });
    };
    Object.assign(own, {
        // Under the car: who made its model, from the moment it is seen in any form, and what is going on with it.
        say(it, text = "") {
            if (!it.note) return;
            const { called } = it.host.dataset;
            it.note.innerHTML = it.posed || it.state === "ready" ? `${called ? `<b>${called}.</b> ` : ""}${credit(it.model)} ${text}` : text;
        },
        join(it) {
            const first = !engine;
            engine ||= motion([], { isOpen, waits, inline: true, onMesh, posed: it.posed, mates: () => own.seats.filter((other) => other.posed && other.view).map((other) => other.view), onSpin: (on) => ready().forEach((other) => other.spinning(on)) });
            const alone = ready().length === 1;
            if (alone) since = performance.now();
            it.view.away = !it.seen;
            scale();
            engine.seat(ready().map((other) => other.view));
            it.spinning(engine.spins);
            frames.observe(it.stage.firstChild);
            own.say(it);
            $$(`[data-turn]`, it.host).forEach((link) => { const label = $("[data-label]", link); if (label) label.textContent = t("Enlarge", "Ampliar"); });
            if (it.posed) { if (alone) engine.home(); else engine.stay(); } else if (alone) engine.go(0, first ? 2200 : 1300);
            engine.begin();
        },
        // half: it only stops loading, and stays on its platform.
        empty(it, half = false) {
            if (it.state === "loading" && !half) setTimeout(settle, 0);
            if (half) { it.halt(); own.say(it); return; }
            if (it.stage) frames.unobserve(it.stage.firstChild);
            it.drop();
            engine?.seat(ready().map((other) => other.view));
            own.say(it, "");
            $$(`[data-turn]`, it.host).forEach((link) => { const label = $("[data-label]", link); if (label && !it.model?.relief) label.textContent = t("In 3D", "En 3D"); });
        },
        // The cars on the page have changed.
        update() {
            const now = find();
            const kept = now.map((place) => own.seats.find((it) => it.id === place.id && it.host === place.host));
            own.seats.filter((it) => !kept.includes(it)).forEach((it) => { own.empty(it); if (!now.some((place) => place.host === it.host)) { near.unobserve(it.host); seen.unobserve(it.host); } });
            own.seats = now.map((place, i) => {
                if (kept[i]) return kept[i];
                const before = place.host.seat;
                const it = Object.assign(seat({ ...place, onSpin: () => engine.spin(), align: stand }), { row: own, note: place.note, length: place.length, near: before?.near, seen: before?.seen });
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
            stand();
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

// Nothing heavy is asked for until the page has loaded and the browser has a moment. For the rooms, which come later in the page.
const idle = window.requestIdleCallback || ((run) => setTimeout(run, 200));
const whenIdle = (run) => { const soon = () => idle(run, { timeout: 1500 }); if (document.readyState === "complete") soon(); else window.addEventListener("load", soon, { once: true }); };
// The cars do not wait that long. Only for the first photo, which is what people see meanwhile, and never more than a second.
const whenSeen = (run) => {
    const first = $("[data-live] img, .slot__photo img, .bay__photo img");
    Promise.race([first ? first.decode().catch(() => {}) : null, wait(1000)]).then(run);
    getModels().then((all) => { known = all; settle(); }).catch(() => {});
    // The way to Sketchfab is open by then, if any of them comes from there.
    if (sparing() || !first || !$("[data-live]:not([data-relief]), .slot:not([data-relief]), .bay[data-car]:not([data-relief])")) return;
    ["https://sketchfab.com", "https://static.sketchfab.com", "https://media.sketchfab.com"].forEach((href) => document.head.append(Object.assign(document.createElement("link"), { rel: "preconnect", href })));
    getScript().catch(() => {});
};
whenSeen(() => { begun = true; settle(); });

// The openings with one car: the page of a car, of a body style and others. The build marks them with data-live.
$$("[data-live]").forEach((host) => row(() => [{ id: host.dataset.live, host, photo: $(".bay__photo, .band__photo", host), note: $("[data-said]", host) }]));

export { seat, row, onMesh, posable, whenIdle, whenSeen, sparing, calm };
