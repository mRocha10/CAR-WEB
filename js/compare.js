// The comparison page. The address holds the cars, so every comparison can be shared.
// The page arrives finished for its own pair of cars; this file takes over when someone changes one.
import { $, getAll, openSheet, compareUrl, readList } from "./site.js";
import { createStage } from "./stage.js";
import { rivals } from "./rivals.js";
import { results, sizes, GARAGE, LIMITS, dollars } from "./verdict.js";
import { isRide } from "./specs.js";
import { cut } from "./photo.js";
import { icon } from "./icons.js";
import { appear, shift } from "./flow.js";
import { watch } from "./draw.js";
import { t, or, euros, span } from "./lang.js";
import { figure, inEuros } from "./specs.js";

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
    cars = await getAll();
} catch {
    document.documentElement.classList.remove("is-swapping");
    tools.insertAdjacentHTML("beforeend", `<p class="note">${t("The list did not load, so these two cannot be changed. Check your connection and reload the page.", "La lista no se ha cargado, así que no puedes cambiar estos dos. Comprueba la conexión y recarga la página.")}</p>`);
    throw new Error("cars.json did not load");
}
const byId = Object.fromEntries(cars.map((car) => [car.id, car]));

const GARAGE_KEY = t("garage", "garage-m");
const garage = { ...GARAGE };
try {
    const saved = JSON.parse(localStorage.getItem(GARAGE_KEY)) || {};
    Object.keys(GARAGE).forEach((key) => { if (saved[key] >= LIMITS[0] && saved[key] <= LIMITS[1]) garage[key] = saved[key]; });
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

function dearer(car, other) {
    const [own, its] = [car, other].map((entry) => figure("price", entry, [car, other]));
    if (own === null || its === null) return other.years ? span(other.years) : t("No price", "Sin precio");
    return Math.abs(its - own) < (car.kind ? 40 : 100) ? t("About the same price", "Casi el mismo precio") : `${(inEuros([car, other]) ? euros : dollars)(Math.abs(its - own))} ${its > own ? t("more", "más") : t("less", "menos")}`;
}
const suggest = (car) => `<section class="section"><div class="wrap"><div class="section__head section__head--split"><h2>${t("Compare it with", "Compáralo con")}</h2><p class="lead">${t(`The closest to the ${car.name} in body, price and size. Or choose any other car above.`, `Los más parecidos al ${car.name} en forma, precio y tamaño. O elige cualquier otro arriba.`).replace("al ", car.kind === "bike" ? "a la " : "al ")}</p></div><div class="duels">${rivals(car, cars, 6).map((other) => `<button class="duel" type="button" data-rival="${other.id}"><span class="photo">${cut(other, { pose: "r", sizes: "(max-width: 760px) 92vw, 410px" })}</span><b>${other.name}</b><span>${dearer(car, other)}</span></button>`).join("")}</div></div></section>`;

// Two can be turned side by side. With three, or with one that is only a photo, there is no button.
const both = () => (stage.cars.length === 2 && stage.cars.every((car) => car.turn || car.relief) ? `<button class="btn btn--line" type="button" data-turn="${stage.cars.map((car) => car.id).join()}">${stage.cars.every((car) => car.turn) ? `${icon.cube}${t("Both in 3D", stage.cars.every((car) => car.kind === "bike") ? "Las dos en 3D" : "Los dos en 3D")}` : `${icon.expand}${t("Enlarge both", stage.cars.every((car) => car.kind === "bike") ? "Ampliar las dos" : "Ampliar los dos")}`}</button>` : "");
const toolbar = (count) => `${count === 2 ? `<button class="btn btn--line" type="button" data-new>${icon.plus}${t("Add a third one", "Añadir otro más")}</button>` : ""}${count > 1 ? `<button class="btn btn--line" type="button" data-copy>${icon.link}<span>${t("Copy link", "Copiar enlace")}</span></button>` : ""}${both()}`;

function draw(next, { replace = false } = {}) {
    if (next.length > 1 && next.length === stage.cars.length) stage.change(next);
    else stage.render(next);
    if (next.length < 2) root.insertAdjacentHTML("beforeend", `<div class="slot"><button class="slot__empty" type="button" data-new>${icon.plus}${t("Choose one to compare", "Elige otro para comparar")}</button></div>`);
    tools.innerHTML = toolbar(next.length);
    box.innerHTML = next.length > 1 ? results(next, garage) : next.length ? suggest(next[0]) : "";
    if (!replace && next.length > 1) appear(box);
    watch(box, { fresh: true });
    const pair = next.map((car) => car.name).join(" vs ");
    if (heading) heading.textContent = isOwn(next) ? firstHeading : next.length > 1 ? (next.length === 2 ? or(next[0].model, next[1].model) : next.map((car) => car.model).join(t(" or ", ", "))) : t("Compare", "Comparar");
    // The bar with the parts of the page says which cars these are, and has nothing to link to until there are two.
    $("[data-local-name]").textContent = next.map((car) => car.model).join(" vs ");
    $(".local").hidden = next.length < 2;
    // Motorcycles are compared by size and cars by whether they fit; when nobody has the sizes there is no such part.
    let fits = $('.local a[href="#fits"]');
    if (!fits && document.getElementById("fits")) {
        fits = $('.local a[href="#details"]').cloneNode();
        fits.setAttribute("href", "#fits");
        fits.removeAttribute("aria-current");
        $('.local a[href="#details"]').before(fits);
    }
    if (fits) {
        fits.textContent = next.every(isRide) ? t("Size", "Tamaño") : t("In your garage", "En tu garaje");
        fits.hidden = next.length > 1 && !document.getElementById("fits");
    }
    document.title = isOwn(next) ? firstTitle : next.length > 1 ? `${pair} | Engine Starters` : t("Compare Side by Side | Engine Starters", "Comparador | Engine Starters");
    const url = isOwn(next) && heading ? home : compareUrl(next);
    if (window.location.pathname + window.location.search !== url) window.history[replace ? "replaceState" : "pushState"](null, "", url);
    document.documentElement.classList.remove("is-swapping");
}

// With one car more or fewer, each car slides to its new place in the row.
const mark = (on) => [...root.children].forEach((node) => { node.style.viewTransitionName = on && node.dataset.slot ? `car-${node.dataset.slot.replace(/\W/g, "-")}` : ""; });
async function update(next, { top = false } = {}) {
    if (next.length === stage.cars.length) return draw(next);
    mark(true);
    const move = shift(() => {
        draw(next);
        mark(true);
        if (top) window.scrollTo({ top: 0, behavior: "instant" });
    });
    move.finished.then(() => mark(false));
    return move.done;
}

const choose = (index) => openSheet({
    exclude: stage.cars.map((car) => car.id), kind: (stage.cars[index] || stage.cars[0])?.kind || "car",
    pick: async (id) => {
        await update(index < stage.cars.length ? stage.cars.map((car, i) => (i === index ? byId[id] : car)) : [...stage.cars, byId[id]]);
        focusSlot(index);
    }
});
// The row may have been rebuilt, so the keyboard goes back to the car that changed.
const focusSlot = (index) => setTimeout(() => root.children[Math.min(index, root.children.length - 1)]?.querySelector("button")?.focus({ preventScroll: true }), 0);
root.addEventListener("click", async (event) => {
    const index = [...root.children].indexOf(event.target.closest(".slot"));
    if (event.target.closest("[data-drop]")) {
        await update(stage.cars.filter((_, i) => i !== index));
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
            label.textContent = t("Link copied", "Enlace copiado");
        } catch {
            label.textContent = t("Copy it from the address bar", "Cópialo de la barra de direcciones");
        }
        setTimeout(() => { label.textContent = t("Copy link", "Copiar enlace"); }, 2400);
    }
});
box.addEventListener("click", async (event) => {
    const rival = event.target.closest("[data-rival]");
    if (!rival) return;
    await update([...stage.cars, byId[rival.dataset.rival]], { top: true });
    focusSlot(1);
});
const drawSizes = () => { $("[data-sizes]", box).innerHTML = sizes(stage.cars, garage); };
box.addEventListener("input", (event) => {
    if (!event.target.closest("[data-garage]")) return;
    const value = Number(event.target.value);
    if (!(value >= LIMITS[0] && value <= LIMITS[1])) return;
    garage[event.target.name] = value;
    try { localStorage.setItem(GARAGE_KEY, JSON.stringify(garage)); } catch { /* Private mode: the size lasts until the page closes. */ }
    drawSizes();
});
box.addEventListener("submit", (event) => event.preventDefault());
window.addEventListener("popstate", () => draw(fromAddress().map((id) => byId[id]), { replace: true }));

const first = fromAddress().map((id) => byId[id]);
if (isOwn(first)) {
    stage.adopt(first);
    document.documentElement.classList.remove("is-swapping");
    if ($("[data-garage]", box) && Object.keys(GARAGE).some((key) => garage[key] !== GARAGE[key])) {
        Object.keys(GARAGE).forEach((key) => { $(`#garage-${key}`, box).value = garage[key]; });
        drawSizes();
    }
} else draw(first, { replace: true });
