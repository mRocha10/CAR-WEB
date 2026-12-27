// Home page: the slider of the same trip in four vehicles.
import { $, $$ } from "./site.js";
import { REACH, yearly, money, tooFar } from "./trip.js";
import { t } from "./lang.js";

const root = $("[data-trip]");
const range = $("input", root);
const rows = $$("[data-burns]", root).map((node) => ({ node, burns: Number(node.dataset.burns), power: node.dataset.power === "1", reach: Number(node.dataset.reach) || null }));
const top = Number(root.dataset.most);

function draw() {
    const day = Number(range.value);
    $("[data-trip-day]", root).textContent = t(`${day} ${day === 1 ? "mile" : "miles"} a day`, `${day} km al día`);
    range.style.setProperty("--at", (day - REACH.least) / (REACH.most - REACH.least));
    range.setAttribute("aria-valuetext", $("[data-trip-day]", root).textContent);
    rows.forEach((row) => {
        const value = yearly(row, day);
        row.node.classList.toggle("is-out", value === null);
        $("i", row.node).style.setProperty("--v", value === null ? 0 : Math.max(0.004, value / top).toFixed(4));
        $("strong", row.node).textContent = value === null ? tooFar(row) : money(value);
    });
}
range.addEventListener("input", draw);
draw();
