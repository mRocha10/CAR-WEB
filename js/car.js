// The page of one car: the monthly cost follows the numbers you type.
import { read, save, values, monthly, money, FIELDS } from "./cost.js";

const box = document.querySelector("[data-cost]");
const car = JSON.parse(box.dataset.cost);
const form = box.querySelector("form");
const saved = read();
FIELDS.forEach(([key]) => { if (form.elements[key]) form.elements[key].value = saved[key]; });

const put = (name, text) => { const node = box.querySelector(`[data-${name}]`); if (node) node.textContent = text; };
function draw() {
    const now = values(form, saved);
    const price = Number(form.elements.price.value) || car.price;
    const cost = monthly(car, now, price);
    put("total", money(cost.total));
    put("loan", money(cost.loan));
    if (cost.energy !== null) put("energy", money(cost.energy));
    box.querySelector("[data-bar]").style.setProperty("--v", cost.loan / cost.total);
    return now;
}
form.addEventListener("input", () => save(draw()));
form.addEventListener("submit", (event) => event.preventDefault());
draw();
