// The page of the motorcycles that are no longer made: the filter by country. Without JavaScript they are all there. The address keeps the choice.
import { $, $$ } from "./site.js";
import { flow } from "./flow.js";
import { t } from "./lang.js";

const tools = $("[data-classics-tools]");
const chips = $$("button[data-land]", tools);
const decades = $$("[data-decade]").map((node) => ({ node, cards: $$("a[data-land]", node) }));
const cards = decades.flatMap((decade) => decade.cards);
const asked = new URLSearchParams(window.location.search).get("land") || "";
let land = chips.some((chip) => chip.dataset.land === asked) ? asked : "";

function draw() {
    cards.forEach((card) => { card.hidden = Boolean(land) && card.dataset.land !== land; });
    decades.forEach(({ node, cards: own }) => { node.hidden = own.every((card) => card.hidden); });
    const count = cards.filter((card) => !card.hidden).length;
    $("[data-classics-count]", tools).textContent = count === 1 ? t("1 motorcycle", "1 moto") : t(`${count} motorcycles`, `${count} motos`);
    chips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.land === land)));
}

if (land) draw();
chips.forEach((chip) => chip.addEventListener("click", () => {
    land = chip.dataset.land;
    flow(() => cards, draw);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${land ? `?land=${land}` : ""}${window.location.hash}`);
}));
