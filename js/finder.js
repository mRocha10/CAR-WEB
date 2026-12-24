// The car finder: which cars pass the filters, in what order, and why. Pure functions, shared by the build and the page.
import { show, economy, economyLabel } from "./specs.js";
import { monthly, money, DEFAULTS } from "./cost.js";
import { carUrl, card } from "./photo.js";

const BODIES = [["hatchback", "Hatchback"], ["sedan", "Sedan"], ["crossover", "Crossover"], ["suv", "SUV"], ["pickup", "Pickup"], ["minivan", "Minivan"], ["sports", "Sports"], ["muscle", "Muscle"], ["convertible", "Convertible"]];
const FUELS = [["gas", "Gas"], ["hybrid", "Plug-in hybrid"], ["electric", "Electric"]];
// What matters most. The number is what gets ranked: higher is always better.
const WANTS = {
    price: ["A low price", "price", ({ car }) => (car.price ? -car.price : null)],
    run: ["Low fuel cost", "fuel cost", ({ cost }) => (cost.energy === null ? null : -cost.energy)],
    space: ["Cargo space", "space", ({ car }) => (car.bed ? null : car.cargo)],
    park: ["Easy parking", "easy parking", ({ car }) => (car.L ? -car.L : null)],
    pace: ["Quick", "pace", ({ car }) => (car.sec === null ? null : -car.sec)]
};
const PRICES = [20000, 25000, 30000, 35000, 40000, 50000, 60000, 80000, 100000, 150000, 250000, null];
const MONTHS = [300, 400, 500, 600, 700, 800, 1000, 1250, 1500, 2000, 3000, null];
const START = { by: "price", max: null, body: [], fuel: [], rows: false, want: [], us: true };

function finder(cars, state = START, values = DEFAULTS) {
    const all = cars.filter((car) => car.price).map((car) => ({ car, cost: monthly(car, values) }));
    const fits = (entry, skip) => (skip === "max" || state.max === null || (state.by === "month" ? entry.cost.total : entry.car.price) <= state.max)
        && (skip === "body" || !state.body.length || state.body.some((body) => entry.car.styles.includes(body)))
        && (skip === "fuel" || !state.fuel.length || state.fuel.includes(entry.car.fuel === "diesel" ? "gas" : entry.car.fuel))
        && (!state.us || !entry.car.abroad)
        && (skip === "rows" || !state.rows || entry.car.cargo3 !== null);
    const found = all.filter((entry) => fits(entry));
    const wants = state.want.filter((key) => WANTS[key]);
    // For each priority a car scores from 0 to 1 by how many of the others it beats. A car without the figure scores 0.
    wants.forEach((key) => {
        const known = found.map((entry) => WANTS[key][2](entry)).filter((value) => value !== null).sort((a, b) => a - b);
        found.forEach((entry) => {
            const value = WANTS[key][2](entry);
            (entry.scores ||= {})[key] = value === null ? 0 : known.length < 2 ? 1 : known.filter((other) => other < value).length / (known.length - 1);
        });
    });
    found.forEach((entry) => {
        entry.score = wants.length ? wants.reduce((sum, key) => sum + entry.scores[key], 0) / wants.length : 0;
        const good = wants.filter((key) => entry.scores[key] >= 0.75);
        entry.why = good.length ? `Strong on ${good.map((key) => WANTS[key][1]).join(" and ")}` : "";
    });
    found.sort((a, b) => b.score - a.score || (state.by === "month" ? a.cost.total - b.cost.total : a.car.price - b.car.price));
    // How many cars each choice would give, with the rest of the filters as they are.
    const count = (key, test) => all.filter((entry) => fits(entry, key) && test(entry.car)).length;
    return {
        found,
        counts: {
            body: Object.fromEntries(BODIES.map(([key]) => [key, count("body", (car) => car.styles.includes(key))])),
            fuel: Object.fromEntries(FUELS.map(([key]) => [key, count("fuel", (car) => (car.fuel === "diesel" ? "gas" : car.fuel) === key)])),
            rows: count("rows", (car) => car.cargo3 !== null)
        }
    };
}

const finderCard = ({ car, cost, why }, index = 9) => `<li class="found" data-found="${car.id}"><a href="${carUrl(car)}"><div class="photo">${card(car, { eager: index < 2, sizes: "(max-width: 760px) 92vw, (max-width: 1100px) 44vw, 300px" })}</div><b>${car.name}</b><span>${car.version && !car.version.includes(car.model) ? car.version : car.engine}</span></a><p class="found__cost"><b>${show("price", car)}</b><span data-month>${money(cost.total)} a month</span></p><dl><div><dt>${economyLabel(car)}</dt><dd>${economy(car)}</dd></div><div><dt>0-60 mph</dt><dd>${show("sec", car)}</dd></div><div><dt>Cargo</dt><dd>${show("cargo", car)}</dd></div></dl>${why ? `<p class="found__why">${why}</p>` : ""}<button class="add" type="button" data-add="${car.id}" aria-pressed="false" aria-label="Add ${car.name} to comparison">Compare</button></li>`;

export { finder, finderCard, BODIES, FUELS, WANTS, PRICES, MONTHS, START };
