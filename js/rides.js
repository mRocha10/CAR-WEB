// The finder of the motorcycles page: by license, type and what matters first. Without JavaScript the whole list is there, from the cheapest up. The address keeps the choice, so it can be shared.
import { $, $$ } from "./site.js";
import { flow } from "./flow.js";
import { t } from "./lang.js";

const list = $("[data-rides]");
const more = $("[data-rides-more]");
const figure = (text) => (text ? Number(text) : null);
const cards = $$("a", list).map((node, index) => {
    const { types, licence, price, hp, lbs, seat } = node.dataset;
    const line = $("span", node);
    return { node, index, line, says: line.textContent, types: types.split(" "), licence: licence.split(" "), price: figure(price), hp: figure(hp), lbs: figure(lbs), seat: figure(seat) };
});
const chips = (name) => $$(`button[data-${name}]`, $("[data-rides-tools]"));
const NAMES = ["licence", "type", "order"];
// The A license rides everything; the A2 rides what the A1 does too. A three-wheeler goes with a car license.
const OPENS = { A: ["A", "A2", "A1"], A2: ["A2", "A1"], A1: ["A1"], B: ["B"] };
const asked = new URLSearchParams(window.location.search);
const choice = Object.fromEntries(NAMES.map((name) => {
    const value = asked.get(name) || "";
    return [name, chips(name).some((chip) => chip.dataset[name] === value) ? value : name === "order" ? "price" : ""];
}));
let all = false;

function draw() {
    const { licence, type, order } = choice;
    const found = cards.filter((card) => (!licence || OPENS[licence].some((key) => card.licence.includes(key))) && (!type || card.types.includes(type)));
    const sign = order === "hp" ? -1 : 1;
    // The ones without the figure go last.
    const sorted = [...found].sort((a, b) => (a[order] === null) - (b[order] === null) || sign * (a[order] - b[order]) || a.index - b.index);
    const shown = new Set(all ? sorted : sorted.slice(0, Number(list.dataset.first)));
    cards.forEach((card) => { card.node.hidden = !shown.has(card); });
    // In order of seat height, that is the first figure of the card.
    cards.forEach((card) => { card.line.textContent = order === "seat" && card.seat ? [t(`${card.seat} in seat`, `Asiento a ${Math.round(card.seat * 25.4)} mm`), ...card.says.split(", ").slice(1)].join(", ") : card.says; });
    sorted.forEach((card) => list.append(card.node));
    $("[data-rides-none]").hidden = found.length > 0;
    more.hidden = shown.size === found.length;
    $("button", more).textContent = t(`Show all ${found.length}`, `Ver las ${found.length}`);
    $("[data-rides-count]").textContent = found.length === 1 ? t("1 motorcycle", "1 moto") : t(`${found.length} motorcycles`, `${found.length} motos`);
    NAMES.forEach((name) => chips(name).forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset[name] === choice[name]))));
}
const change = () => flow(() => cards.map((card) => card.node), draw);

$("[data-rides-tools]").hidden = false;
draw();
NAMES.forEach((name) => chips(name).forEach((chip) => chip.addEventListener("click", () => {
    choice[name] = chip.dataset[name];
    all = false;
    change();
    const query = new URLSearchParams(NAMES.filter((key) => choice[key] && !(key === "order" && choice[key] === "price")).map((key) => [key, choice[key]])).toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
})));
$("button", more).addEventListener("click", () => {
    const next = $$("a", list).find((node) => node.hidden);
    all = true;
    change();
    next?.focus({ preventScroll: true });
});
