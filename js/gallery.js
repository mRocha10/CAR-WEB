// The page with every car in 3D: finds one by name or body style. Without JavaScript the whole list is there.
import { $, $$ } from "./site.js";
import { plain } from "./search.js";
import { flow } from "./flow.js";

const list = $("[data-gallery]");
const cards = $$("a", list).map((node) => ({ node, name: plain($("b", node).textContent).replace(/ /g, ""), shapes: node.dataset.shapes.split(" ") }));
const more = $("[data-gallery-more]");
const input = $("#turn-filter");
const chips = $$("[data-shape]");
let shape = "";
let all = false;

function draw() {
    const query = plain(input.value).replace(/ /g, "");
    const found = cards.filter((card) => card.name.includes(query) && (!shape || card.shapes.includes(shape)));
    const shown = new Set(all || query || shape ? found : found.slice(0, Number(list.dataset.first)));
    cards.forEach((card) => { card.node.hidden = !shown.has(card); });
    $("[data-gallery-none]").hidden = found.length > 0;
    more.hidden = shown.size === found.length;
}
const change = () => flow(() => cards.map((card) => card.node), draw);

$("[data-gallery-tools]").hidden = false;
draw();
input.addEventListener("input", change);
chips.forEach((chip) => chip.addEventListener("click", () => {
    shape = chip.dataset.shape;
    chips.forEach((other) => other.setAttribute("aria-pressed", String(other === chip)));
    change();
}));
$("button", more).addEventListener("click", () => {
    const next = cards.find((card) => card.node.hidden);
    all = true;
    change();
    next?.node.focus({ preventScroll: true });
});
