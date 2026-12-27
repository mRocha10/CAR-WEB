// The e-scooter list: what your trip asks for, and which come first. Without JavaScript the whole list is there, from the farthest down.
import { $, $$ } from "./site.js";
import { flow } from "./flow.js";
import { t } from "./lang.js";

const list = $("[data-reach]");
const lines = $$("[data-reach-item]", list).map((node, index) => ({ node, index, kg: Number(node.dataset.kg), real: Number(node.dataset.real), w: Number(node.dataset.w) }));
const NAMES = ["trip", "carry", "order"];
const chips = (name) => $$(`button[data-${name}]`, $("[data-reach-tools]"));
const choice = { trip: "", carry: "", order: "real" };
// A trip should leave a third of the battery: cold, hills and age take their part.
const SPARE = 1.5;

function draw() {
    const sign = choice.order === "kg" ? 1 : -1;
    const passes = (line) => (!choice.trip || line.real >= Number(choice.trip) * SPARE) && (!choice.carry || line.kg <= Number(choice.carry));
    const sorted = [...lines].sort((a, b) => sign * (a[choice.order] - b[choice.order]) || a.index - b.index);
    const found = sorted.filter(passes);
    sorted.forEach((line) => { line.node.hidden = !found.includes(line); list.append(line.node); });
    $("[data-reach-none]").hidden = found.length > 0;
    $("[data-reach-count]").textContent = found.length === 1 ? t("1 e-scooter does it", "1 patinete lo hace") : found.length === lines.length ? t(`${lines.length} e-scooters`, `${lines.length} patinetes`) : t(`${found.length} e-scooters do it`, `${found.length} patinetes lo hacen`);
    NAMES.forEach((name) => chips(name).forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset[name] === choice[name]))));
}

$("[data-reach-tools]").hidden = false;
NAMES.forEach((name) => chips(name).forEach((chip) => chip.addEventListener("click", () => {
    choice[name] = chip.dataset[name];
    flow(() => lines.map((line) => line.node), draw);
})));
