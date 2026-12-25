// The car finder page. The address holds the filters, so a search can be shared or found again with the back button.
import { $, $$, getCars, readList } from "./site.js";
import { finder, finderCard, BODIES, FUELS, WANTS, PRICES, MONTHS, START } from "./finder.js";
import { es, t, list as sayList } from "./lang.js";
import { read, save, values, money, FIELDS } from "./cost.js";
import { flow } from "./flow.js";

const form = $("[data-finder]");
const list = $("[data-found-list]");
const count = $$("[data-found-count]");
const moreButton = $("[data-found-more]");
const none = $("[data-found-none]");
const slider = form.elements.max;
const PAGE = 12;
let shown = PAGE;
let costs = read();
let first = true; // the page arrives with its list already drawn
const cars = await getCars();

function fromAddress() {
    const query = new URLSearchParams(window.location.search);
    const known = (key, list_) => (query.get(key) || "").split(",").filter((entry) => list_.includes(entry));
    const by = query.get("by") === "month" ? "month" : "price";
    const max = Number(query.get("max"));
    return { by, max: (by === "month" ? MONTHS : PRICES).includes(max) ? max : null, body: known("body", BODIES.map(([key]) => key)), fuel: known("fuel", FUELS.map(([key]) => key)), rows: query.get("rows") === "3", want: known("want", Object.keys(WANTS)), us: es ? query.get("us") === "1" : query.get("all") !== "1" };
}
let state = fromAddress();

const steps = () => (state.by === "month" ? MONTHS : PRICES);
function toForm() {
    $$("[name=by]", form).forEach((radio) => { radio.checked = radio.value === state.by; });
    slider.value = steps().indexOf(state.max);
    ["body", "fuel", "want"].forEach((key) => $$(`[name=${key}]`, form).forEach((box) => { box.checked = state[key].includes(box.value); }));
    form.elements.rows.checked = state.rows;
    form.elements.us.checked = state.us;
    FIELDS.forEach(([key]) => { if (form.elements[key]) form.elements[key].value = costs[key]; });
}
function toAddress() {
    const query = [];
    if (state.max !== null) query.push(...(state.by === "month" ? ["by=month"] : []), `max=${state.max}`);
    ["body", "fuel", "want"].forEach((key) => state[key].length && query.push(`${key}=${state[key].join(",")}`));
    if (state.rows) query.push("rows=3");
    if (state.us !== START.us) query.push(es ? "us=1" : "all=1");
    const next = window.location.pathname + (query.length ? `?${query.join("&")}` : "");
    if (next !== window.location.pathname + window.location.search) window.history.replaceState(null, "", next);
}

function draw() {
    const { found, counts } = finder(cars, state, costs);
    const cap = state.max === null ? t("Any", "Sin límite") : `${t("Up to", "Hasta")} ${money(state.max)}${state.by === "month" ? t(" a month", " al mes") : ""}`;
    $("[data-max]").textContent = cap;
    slider.setAttribute("aria-valuetext", cap);
    slider.style.setProperty("--v", slider.value / slider.max);
    ["body", "fuel"].forEach((key) => $$(`[name=${key}]`, form).forEach((box) => {
        const left = counts[key][box.value];
        box.nextElementSibling.querySelector("small").textContent = left;
        box.disabled = !left && !box.checked;
    }));
    $("[data-rows-count]").textContent = counts.rows;
    count.forEach((node) => { node.textContent = `${found.length} ${found.length === 1 ? t("car", "coche") : t("cars", "coches")}`; });
    const picked = readList();
    // Cards already on the page keep their photo; only their order and numbers change.
    const old = Object.fromEntries([...list.children].map((node) => [node.dataset.found, node]));
    flow(() => (first ? [] : [...list.children]), () => list.replaceChildren(...found.slice(0, shown).map((entry, index) => {
        const holder = document.createElement("template");
        holder.innerHTML = finderCard(entry, index);
        const node = holder.content.firstElementChild;
        const before = old[entry.car.id];
        if (before) node.querySelector("img").replaceWith(before.querySelector("img"));
        const add = node.querySelector("[data-add]");
        const on = picked.includes(entry.car.id);
        add.setAttribute("aria-pressed", String(on));
        if (on) add.textContent = t("Added", "Añadido");
        return node;
    })), { key: (node) => node.dataset.found });
    first = false;
    none.hidden = found.length > 0;
    moreButton.hidden = found.length <= shown;
    moreButton.textContent = t(`Show ${Math.min(PAGE, found.length - shown)} more`, `Ver ${Math.min(PAGE, found.length - shown)} más`);
    $("[data-order]").textContent = state.want.length ? `${t("Best first on", "Primero los mejores en")} ${sayList(state.want.map((key) => WANTS[key][1]))}.` : `${t("Cheapest first", "Primero los más baratos")}${state.by === "month" ? t(", counting the loan and the fuel", ", contando el préstamo y el combustible") : ""}.`;
    $("[data-reset]").hidden = JSON.stringify(state) === JSON.stringify(START);
}

form.addEventListener("input", (event) => {
    const { name } = event.target;
    if (FIELDS.some(([key]) => key === name)) {
        costs = values(form, costs);
        save(costs);
    } else {
        const by = form.elements.by.value;
        // Changing between price and month starts the budget again: the two scales have nothing in common.
        const max = by === state.by ? steps()[Number(slider.value)] : null;
        const all = (key) => $$(`[name=${key}]:checked`, form).map((box) => box.value);
        state = { by, max, body: all("body"), fuel: all("fuel"), rows: form.elements.rows.checked, want: all("want"), us: form.elements.us.checked };
        if (name === "by") slider.value = slider.max;
        shown = PAGE;
        toAddress();
    }
    draw();
});
form.addEventListener("submit", (event) => event.preventDefault());
moreButton.addEventListener("click", () => {
    const first = shown;
    shown += PAGE;
    draw();
    $("a", list.children[first])?.focus({ preventScroll: true });
});
const reset = () => { state = structuredClone(START); shown = PAGE; toForm(); toAddress(); draw(); };
$$("[data-reset], [data-reset-all]").forEach((button) => button.addEventListener("click", reset));
window.addEventListener("popstate", () => { state = fromAddress(); toForm(); draw(); });
toForm();
draw();

// On a phone the results sit under the filters, so a bar keeps the count in view until you reach them.
const bar = $("[data-found-bar]");
new IntersectionObserver(([entry]) => bar.classList.toggle("is-away", entry.isIntersecting || entry.boundingClientRect.top < 0)).observe($("[data-found-top]"));
