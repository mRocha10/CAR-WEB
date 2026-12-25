// Brand page: the garage of the brand. You pick a car in the row at the foot and its photo is there at once. Its 3D model loads behind the photo and takes over by itself when it is ready.
import { $, $$ } from "./site.js";
import { viewer, motion, getModels, getScript, spinner, touch } from "./turntable.js";
import { t } from "./lang.js";

const garage = $("[data-garage]");
const track = $("[data-walk]", garage);
const index = $("[data-walk-index]", garage);
const links = $$("a", index);
// state: nothing yet, "loading", "ready", or "still" when it stays as a photo.
const cars = $$(".bay", track).map((bay, i) => ({ bay, link: links[i], id: bay.dataset.car, note: $("[data-said]", bay), larger: $("[data-turn]", bay), state: $("[data-turn]", bay) ? "" : "still" }));
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
// Every car in 3D takes a good piece of the graphics card. A computer keeps the last two, so going back is immediate.
const KEEP = touch.matches ? 1 : 2;
const START = 0.05; // the least the line of a car shows while it loads
let now = 0;
let inView = false;
let begun = false;
let timer = 0;
let order = []; // the cars in 3D, the last one seen at the end

// With little data, a slow line or little memory the photo stays, and the 3D view is one tap away.
function sparing(model) {
    const net = navigator.connection;
    return Boolean(net?.saveData) || /2g|3g/.test(net?.effectiveType || "") || navigator.deviceMemory < 3 || (net?.type === "cellular" && model.mb > 20);
}
const say = (car, text) => { car.note.textContent = text; };
const label = (car, text) => { $("[data-label]", car.larger).textContent = text; };
const line = (car, part) => { if (part === null) car.link.style.removeProperty("--load"); else car.link.style.setProperty("--load", Math.max(START, part).toFixed(3)); };
const isOpen = (car) => car === cars[now] && car.state === "ready" && inView && !$("dialog[open]");
const resume = () => { if (isOpen(cars[now])) cars[now].engine.begin(); };

function drop(car) {
    car.visit = null;
    car.engine?.rest();
    car.view?.gone();
    car.stage?.remove();
    car.stop?.remove();
    car.stage = null;
    car.view = null;
    car.engine = null;
    car.stop = null;
    car.state = "";
    car.bay.classList.remove("is-ready");
    order = order.filter((other) => other !== car);
    label(car, t("In 3D", "En 3D"));
    say(car, "");
    line(car, 0);
}

async function bring(car) {
    const visit = {};
    const gone = () => car.visit !== visit; // dropped in the meantime
    car.visit = visit;
    car.state = "loading";
    line(car, 0);
    say(car, t("Loading it in 3D…", "Cargándolo en 3D…"));
    try {
        const all = await getModels();
        if (gone()) return;
        const model = { size: 1, ...all[car.id] };
        if (sparing(model)) {
            car.state = "still";
            line(car, null);
            say(car, t(`To save data it does not load in 3D by itself: it is about ${Math.round(model.mb)} MB.`, `Para ahorrar datos no se carga solo en 3D: son unos ${Math.round(model.mb)} MB.`));
            return;
        }
        await getScript();
        if (gone()) return;
        car.stage = document.createElement("div");
        car.stage.className = "bay__stage";
        car.stage.tabIndex = -1;
        car.stage.inert = true; // until it can be seen
        car.stage.innerHTML = '<div class="turn__frame"></div>';
        $(".bay__photo", car.bay).after(car.stage);
        car.view = viewer(model, car.stage.firstChild, { inline: true, onLoad(part) { if (!gone()) line(car, part * 0.96); } });
        await car.view.start();
        if (gone()) return;
        car.stop = document.createElement("button");
        car.stop.type = "button";
        car.stop.className = "btn btn--line bay__stop";
        car.stop.innerHTML = spinner(!calm.matches);
        car.stop.addEventListener("click", () => car.engine.spin());
        car.engine = motion([car.view], { home: car.stage, inline: true, isOpen: () => isOpen(car), onSpin(on) { car.stop.innerHTML = spinner(on); } });
        await new Promise((resolve) => { setTimeout(resolve, 260); });
        if (gone()) return;
        car.larger.before(car.stop);
        label(car, t("Enlarge", "Ampliar"));
        say(car, "");
        line(car, null);
        car.state = "ready";
        car.stage.inert = false;
        car.bay.classList.add("is-ready");
        order.push(car);
        order.filter((other) => other !== car && other !== cars[now]).slice(0, Math.max(0, order.length - KEEP)).forEach(drop);
        car.engine.go(0, 2200);
        resume();
    } catch {
        if (gone()) return;
        drop(car);
        car.state = "still";
        line(car, null);
        say(car, t("The 3D model did not load, so the photo stays.", "El 3D no ha cargado, así que se queda la foto."));
    }
}

// The car on screen comes in, and whatever nobody is waiting for any more stops loading.
function follow(wait) {
    clearTimeout(timer);
    const car = cars[now];
    cars.forEach((other) => { if (other !== car && other.state === "loading") drop(other); });
    if (car.state === "ready") {
        order = [...order.filter((other) => other !== car), car];
        resume();
    } else if (!car.state && begun) {
        const start = () => { if (!car.state) bring(car); }; // the mouse may have asked for it already
        timer = setTimeout(() => {
            if (KEEP > 1 || !order.length) return start();
            // On a phone the last one goes first, and not before now: it was still fading out. Closing one and opening another at once would hold the page.
            order.forEach(drop);
            timer = setTimeout(start, 450);
        }, wait);
    }
}

function pick(to, wait = 700) { // the 3D starts to load once the photo has faded in
    if (to === now || !cars[to]) return;
    cars[now].engine?.rest();
    now = to;
    cars.forEach((car, i) => {
        car.bay.classList.toggle("is-on", i === now);
        car.bay.inert = i !== now;
        if (i === now) car.link.setAttribute("aria-current", "true"); else car.link.removeAttribute("aria-current");
    });
    const { link, bay } = cars[now];
    index.scrollTo({ left: link.offsetLeft - (index.clientWidth - link.offsetWidth) / 2, behavior: calm.matches ? "auto" : "smooth" });
    window.history.replaceState(window.history.state, "", `#${bay.id}`);
    follow(wait);
}

/* Picking a car: the row, the arrow keys, or a swipe anywhere but on a car that is already in 3D */
links.forEach((link, i) => {
    link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        pick(i);
    });
    // A mouse that stops over a car is probably about to pick it.
    let soon = 0;
    link.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "mouse") return;
        soon = setTimeout(() => {
            if (!begun || cars[i].state || cars[now].state === "loading") return;
            cars.forEach((other) => { if (other.state === "loading") drop(other); });
            bring(cars[i]);
        }, 220);
    });
    link.addEventListener("pointerleave", () => clearTimeout(soon));
});
garage.addEventListener("keydown", (event) => {
    if (event.key === "Tab") cars[now].engine?.key("Tab");
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step || event.ctrlKey || event.metaKey || event.altKey || !(event.target === track || index.contains(event.target))) return;
    event.preventDefault();
    pick(now + step);
    if (event.target !== track) cars[now].link.focus({ preventScroll: true });
});
let from = null;
track.addEventListener("pointerdown", (event) => {
    const words = event.pointerType === "mouse" && event.target.closest(".bay__in"); // someone may be selecting them
    from = event.button || words || event.target.closest("a, button, .bay__stage") ? null : [event.clientX, event.clientY];
});
track.addEventListener("pointerup", (event) => {
    if (!from) return;
    const [x, y] = [event.clientX - from[0], event.clientY - from[1]];
    from = null;
    if (Math.abs(x) > 44 && Math.abs(x) > Math.abs(y) * 1.4) pick(now - Math.sign(x));
});
track.addEventListener("pointercancel", () => { from = null; });

/* When it moves: only with the garage on screen and nothing open over it */
new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; resume(); }, { threshold: 0.15 }).observe(garage);
document.addEventListener("close", () => { if (!cars[now].state) follow(0); resume(); }, true);
// On a phone two viewers of the same car are too much: this one makes room for the full screen one.
if (KEEP === 1) garage.addEventListener("click", (event) => { if (event.target.closest("[data-turn]") && cars[now].state === "ready") drop(cars[now]); });
let fits = 0;
window.addEventListener("resize", () => { clearTimeout(fits); fits = setTimeout(() => order.forEach((car) => car.engine.fit()), 200); });

/* The start. The first photo comes before anything else; the 3D waits until the page has loaded. */
cars.forEach((car, i) => { car.bay.classList.toggle("is-on", i === 0); car.bay.inert = i !== 0; });
garage.classList.add("is-live");
if (window.location.hash) pick(cars.findIndex((car) => `#${car.bay.id}` === window.location.hash));
requestAnimationFrame(() => requestAnimationFrame(() => garage.classList.add("is-set")));
const soon = window.requestIdleCallback || ((run) => setTimeout(run, 200));
const begin = () => soon(() => { begun = true; follow(0); }, { timeout: 1500 });
if (document.readyState === "complete") begin(); else window.addEventListener("load", begin, { once: true });
