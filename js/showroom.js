// Brand page: the garage of the brand. You pick a car in the row at the foot and its photo is there at once. Its 3D model loads behind the photo and takes over by itself when it is ready.
import { $, $$ } from "./site.js";
import { motion, touch } from "./turntable.js";
import { seat, onMesh, whenSeen, sparing, calm } from "./live.js";
import { icon } from "./icons.js";
import { t } from "./lang.js";

const garage = $("[data-garage]");
const track = $("[data-walk]", garage);
const index = $("[data-walk-index]", garage);
const links = $$("a", index);
// Every car in 3D takes a good piece of the graphics card. A computer keeps the last two, so going back is immediate.
const KEEP = touch.matches ? 1 : 2;
const START = 0.05; // the least the line of a car shows while it loads
let now = 0;
let inView = false;
let begun = false;
let timer = 0;
let order = []; // the cars in 3D, the last one seen at the end
const NEAR = touch.matches ? 1 : 2; // the photos that wait ready at each side of the one on screen. The rest are not asked for yet
const near = () => cars.forEach((car, i) => { car.near ||= Math.abs(i - now) <= NEAR; car.bay.classList.toggle("is-far", !car.near); });

const say = (car, text) => { car.note.textContent = text; };
const label = (car, text) => { const place = $("[data-label]", car.larger); if (place) place.textContent = text; }; // a photo on the platform always says the same
const line = (car, part) => { if (part === null) car.link.style.removeProperty("--load"); else car.link.style.setProperty("--load", Math.max(START, part).toFixed(3)); };
// seat: where its 3D model goes. A car without one stays as a photo.
const cars = $$(".bay", track).map((bay, i) => {
    const car = { bay, link: links[i], note: $("[data-said]", bay), tail: $("[data-tail]", bay), tries: 0, larger: $("[data-turn]", bay), get state() { return car.seat ? car.seat.state : "still"; } };
    if (car.larger) car.seat = seat({ id: bay.dataset.car, host: bay, photo: $(".bay__photo", bay), onLoad: (part) => line(car, part), onSpin: () => car.engine.spin() });
    return car;
});
const isOpen = (car) => car === cars[now] && car.state === "ready" && inView && !$("dialog[open]");
const resume = () => { if (isOpen(cars[now])) cars[now].engine.begin(); };

function drop(car) {
    car.engine?.rest();
    car.engine = null;
    car.seat.drop();
    order = order.filter((other) => other !== car);
    label(car, t("In 3D", "En 3D"));
    say(car, "");
    car.bay.classList.remove("is-still");
    line(car, 0);
}

async function bring(car) {
    if (!("relief" in car.bay.dataset)) say(car, t("Loading it in 3D…", "Cargando en 3D…"));
    car.bay.classList.remove("is-still");
    const came = await car.seat.bring();
    if (came === null) return; // sent away in the meantime
    if (!came) {
        line(car, null);
        say(car, car.seat.why);
        car.tail.textContent = car.seat.why;
        car.bay.classList.add("is-still");
        // A line that failed once is often back a moment later.
        car.tries += 1;
        if (!sparing() && car.tries < 6) setTimeout(() => { if (car.state !== "still") return; car.seat.state = ""; if (car === cars[now]) follow(0); }, 5000 * car.tries);
        return;
    }
    const { posed } = car.seat;
    car.tail.textContent = car.seat.model?.relief ? "" : t("Drag it to turn it.", car.seat.model?.kind === "bike" ? "Arrástrala para girarla." : "Arrástralo para girarlo.");
    car.engine = motion([car.seat.view], { inline: true, posed, isOpen: () => isOpen(car), onMesh, onSpin: (on) => car.seat.spinning(on) });
    label(car, t("Enlarge", "Ampliar"));
    say(car, "");
    line(car, null);
    order.push(car);
    order.filter((other) => other !== car && other !== cars[now]).slice(0, Math.max(0, order.length - KEEP)).forEach(drop);
    if (posed) car.engine.home(); else car.engine.go(0, 2200);
    resume();
}

// The car on screen comes in, and whatever nobody is waiting for any more stops loading.
function follow(wait) {
    clearTimeout(timer);
    const car = cars[now];
    cars.forEach((other) => {
        if (other === car || !other.seat) return;
        if (other.state === "loading") { other.seat.halt(); line(other, 0); say(other, ""); }
        // The one that leaves stays on its platform while it fades out.
        if (other.seat.posed && other.state !== "ready") setTimeout(() => { if (other !== cars[now] && other.state !== "ready" && other.state !== "loading") drop(other); }, 800);
    });
    car.seat?.pose();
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
    near();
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

/* A long row slides. Someone with a mouse gets a button at each end; fingers and the keyboard already move it. */
const ends = [["back", -1], ["next", 1]].map(([name, way]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `walk__more walk__more--${name} is-off`;
    button.tabIndex = -1;
    button.setAttribute("aria-hidden", "true");
    button.innerHTML = icon.arrow;
    button.addEventListener("click", () => index.scrollBy({ left: way * index.clientWidth * 0.6, behavior: calm.matches ? "auto" : "smooth" }));
    index.after(button);
    return button;
});
function reach() {
    const rest = index.scrollWidth - index.clientWidth;
    ends[0].classList.toggle("is-off", index.scrollLeft < 8);
    ends[1].classList.toggle("is-off", index.scrollLeft > rest - 8);
}
index.addEventListener("scroll", reach, { passive: true });

/* Picking a car: the row, the arrow keys, or a swipe anywhere but on a car that is already in 3D */
links.forEach((link, i) => {
    link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        pick(i);
    });
    link.addEventListener("pointerdown", () => { cars[i].near = true; near(); });
    // A mouse that stops over a car is probably about to pick it.
    let soon = 0;
    link.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "mouse") return;
        cars[i].near = true;
        near();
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
    from = event.button || words || event.target.closest("a, button, .live") ? null : [event.clientX, event.clientY];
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
window.addEventListener("resize", () => { clearTimeout(fits); fits = setTimeout(() => { reach(); order.forEach((car) => car.engine.fit()); const { seat: on } = cars[now]; if (on?.posed && on.state !== "ready") on.align(); }, 200); });

/* The start. The first photo comes before anything else, and then its car on the platform. */
cars.forEach((car, i) => { car.bay.classList.toggle("is-on", i === 0); car.bay.inert = i !== 0; });
near();
garage.classList.add("is-live");
reach();
if (window.location.hash) pick(cars.findIndex((car) => `#${car.bay.id}` === window.location.hash));
requestAnimationFrame(() => requestAnimationFrame(() => garage.classList.add("is-set")));
whenSeen(() => { begun = true; follow(0); });
