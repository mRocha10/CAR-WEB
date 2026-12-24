// The comparison page. The address holds the cars, so every comparison can be shared.
// The page arrives finished for its own pair of cars; this file takes over when someone changes one.
import { $, getCars, openSheet, compareUrl, readList } from "./site.js";
import { createStage } from "./stage.js";
import { rivals } from "./rivals.js";
import { results, sizes, GARAGE, dollars } from "./verdict.js";
import { card } from "./photo.js";
import { icon } from "./icons.js";

const root = $('[data-stage="compare"]');
const tools = $("[data-tools]");
const box = $("[data-results]");
const heading = $("[data-pair-title]");
const own = root.dataset.cars.split(",");
const home = window.location.pathname;
const firstTitle = document.title;
const firstHeading = heading?.textContent;
const stage = createStage(root, { removable: true, sizes: "(max-width: 760px) 92vw, 46vw" });

let cars;
try {
    cars = await getCars();
} catch {
    document.documentElement.classList.remove("is-swapping");
    tools.insertAdjacentHTML("beforeend", '<p class="note">The car list did not load, so these two cannot be changed. Check your connection and reload the page.</p>');
    throw new Error("cars.json did not load");
}
const byId = Object.fromEntries(cars.map((car) => [car.id, car]));

const garage = { ...GARAGE };
try {
    const saved = JSON.parse(localStorage.getItem("garage")) || {};
    Object.keys(GARAGE).forEach((key) => { if (saved[key] >= 5 && saved[key] <= 60) garage[key] = saved[key]; });
} catch { /* Private mode: the garage starts with the example sizes. */ }

function fromAddress() {
    const query = new URLSearchParams(window.location.search);
    const ids = [1, 2, 3].map((n) => `${query.get(`c${n}b`)}.${query.get(`c${n}m`)}`).filter((id, index, all) => byId[id] && all.indexOf(id) === index);
    if (ids.length) return ids;
    // A page made for one pair always opens with that pair.
    const saved = heading ? [] : readList().filter((id) => byId[id]);
    return saved.length ? saved : own;
}
const isOwn = (list) => list.map((car) => car.id).join() === own.join();

const suggest = (car) => `<section class="section"><div class="wrap"><div class="section__head section__head--split"><h2>Compare it with</h2><p class="lead">The closest to the ${car.name} in body, price and size. Or choose any other car above.</p></div><div class="duels">${rivals(car, cars, 6).map((other) => `<button class="duel" type="button" data-rival="${other.id}"><span class="photo photo--one">${card(other, { sizes: "(max-width: 760px) 92vw, 410px" })}</span><b>${other.name}</b><span>${Math.abs(other.price - car.price) < 100 ? "About the same price" : `${dollars(Math.abs(other.price - car.price))} ${other.price > car.price ? "more" : "less"}`}</span></button>`).join("")}</div></div></section>`;

const toolbar = (count) => `${count === 2 ? `<button class="btn btn--line" type="button" data-new>${icon.plus}Add a third car</button>` : ""}${count > 1 ? `<button class="btn btn--line" type="button" data-copy>${icon.link}<span>Copy link</span></button>` : ""}`;

function update(next, { replace = false } = {}) {
    if (next.length > 1 && next.length === stage.cars.length) stage.change(next);
    else stage.render(next);
    if (next.length < 2) root.insertAdjacentHTML("beforeend", `<div class="slot"><button class="slot__empty" type="button" data-new>${icon.plus}Choose a car to compare</button></div>`);
    tools.innerHTML = toolbar(next.length);
    box.innerHTML = next.length > 1 ? results(next, garage) : next.length ? suggest(next[0]) : "";
    const pair = next.map((car) => car.name).join(" vs ");
    if (heading) heading.textContent = isOwn(next) ? firstHeading : next.length > 1 ? next.map((car) => car.model).join(" or ") : "Compare cars";
    document.title = isOwn(next) ? firstTitle : next.length > 1 ? `${pair} | Engine Starters` : "Compare Cars Side by Side | Engine Starters";
    const url = isOwn(next) && heading ? home : compareUrl(next);
    if (window.location.pathname + window.location.search !== url) window.history[replace ? "replaceState" : "pushState"](null, "", url);
    document.documentElement.classList.remove("is-swapping");
}

const choose = (index) => openSheet({
    exclude: stage.cars.map((car) => car.id),
    pick: (id) => {
        update(index < stage.cars.length ? stage.cars.map((car, i) => (i === index ? byId[id] : car)) : [...stage.cars, byId[id]]);
        focusSlot(index);
    }
});
// The row may have been rebuilt, so the keyboard goes back to the car that changed.
const focusSlot = (index) => setTimeout(() => root.children[Math.min(index, root.children.length - 1)]?.querySelector("button")?.focus({ preventScroll: true }), 0);
root.addEventListener("click", (event) => {
    const index = [...root.children].indexOf(event.target.closest(".slot"));
    if (event.target.closest("[data-drop]")) {
        update(stage.cars.filter((_, i) => i !== index));
        focusSlot(index);
    } else if (event.target.closest("[data-pick], [data-new]")) choose(index);
});
tools.addEventListener("click", async (event) => {
    if (event.target.closest("[data-new]")) choose(stage.cars.length);
    const copy = event.target.closest("[data-copy]");
    if (copy) {
        const label = $("span", copy);
        try {
            await navigator.clipboard.writeText(isOwn(stage.cars) && heading ? window.location.origin + home : window.location.origin + compareUrl(stage.cars));
            label.textContent = "Link copied";
        } catch {
            label.textContent = "Copy it from the address bar";
        }
        setTimeout(() => { label.textContent = "Copy link"; }, 2400);
    }
});
box.addEventListener("click", (event) => {
    const rival = event.target.closest("[data-rival]");
    if (!rival) return;
    update([...stage.cars, byId[rival.dataset.rival]]);
    root.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    focusSlot(1);
});
const drawSizes = () => { $("[data-sizes]", box).innerHTML = sizes(stage.cars, garage); };
box.addEventListener("input", (event) => {
    if (!event.target.closest("[data-garage]")) return;
    const value = Number(event.target.value);
    if (!(value >= 5 && value <= 60)) return;
    garage[event.target.name] = value;
    try { localStorage.setItem("garage", JSON.stringify(garage)); } catch { /* Private mode: the size lasts until the page closes. */ }
    drawSizes();
});
box.addEventListener("submit", (event) => event.preventDefault());
window.addEventListener("popstate", () => update(fromAddress().map((id) => byId[id]), { replace: true }));

const first = fromAddress().map((id) => byId[id]);
if (isOwn(first)) {
    stage.adopt(first);
    document.documentElement.classList.remove("is-swapping");
    if (Object.keys(GARAGE).some((key) => garage[key] !== GARAGE[key])) {
        Object.keys(GARAGE).forEach((key) => { $(`#garage-${key}`, box).value = garage[key]; });
        drawSizes();
    }
} else update(first, { replace: true });
