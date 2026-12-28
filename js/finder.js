// The car finder: which cars pass the filters, in what order, and why. Pure functions, shared by the build and the page.
import { show, economy, economyLabel, SPRINT } from "./specs.js";
import { monthly, money, DEFAULTS } from "./cost.js";
import { carUrl, cut } from "./photo.js";
import { icon } from "./icons.js";
import { es, t, list, worth } from "./lang.js";

const BODIES = [["hatchback", "Hatchback"], ["sedan", t("Sedan", "Sedán")], ["crossover", "Crossover"], ["suv", "SUV"], ["pickup", "Pickup"], ["minivan", t("Minivan", "Monovolumen")], ["sports", t("Sports", "Deportivo")], ["muscle", t("Muscle", "Muscle car")], ["convertible", t("Convertible", "Descapotable")]];
const FUELS = [["gas", t("Gas", "Gasolina")], ["hybrid", t("Plug-in hybrid", "Híbrido enchufable")], ["electric", t("Electric", "Eléctrico")]];
// What matters most. The number is what gets ranked: higher is always better.
const WANTS = {
    price: [t("A low price", "Que cueste poco"), t("price", "precio"), ({ car }) => (car.price ? -worth(car) : null)],
    run: [t("Low fuel cost", "Que gaste poco"), t("fuel cost", "consumo"), ({ cost }) => (cost.energy === null ? null : -cost.energy)],
    space: [t("Cargo space", "Mucho maletero"), t("space", "espacio"), ({ car }) => (car.bed ? null : car.cargo)],
    park: [t("Easy parking", "Fácil de aparcar"), t("easy parking", "facilidad para aparcar"), ({ car }) => (car.L ? -car.L : null)],
    pace: [t("Quick", "Que corra"), t("pace", "aceleración"), ({ car }) => (car.sec === null ? null : -car.sec)]
};
const PRICES = [20000, 25000, 30000, 35000, 40000, 50000, 60000, 80000, 100000, 150000, 250000, null];
const MONTHS = [300, 400, 500, 600, 700, 800, 1000, 1250, 1500, 2000, 3000, null];
// It starts with the cars you can buy where the page is read: "us" is the ones sold in the United States, or in Spanish the ones with a price in Spain.
const START = { by: "price", max: null, body: [], fuel: [], rows: false, want: [], us: true };
const here = (car) => (es ? Boolean(car.eur) : !car.abroad);

function finder(cars, state = START, values = DEFAULTS) {
    const all = cars.filter((car) => car.price).map((car) => ({ car, cost: monthly(car, values) }));
    const fits = (entry, skip) => (skip === "max" || state.max === null || (state.by === "month" ? entry.cost.total : worth(entry.car)) <= state.max)
        && (skip === "body" || !state.body.length || state.body.some((body) => entry.car.styles.includes(body)))
        && (skip === "fuel" || !state.fuel.length || state.fuel.includes(entry.car.fuel === "diesel" ? "gas" : entry.car.fuel))
        && (!state.us || here(entry.car))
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
        entry.why = good.length ? t(`Strong on ${good.map((key) => WANTS[key][1]).join(" and ")}`, `Destaca en ${list(good.map((key) => WANTS[key][1]))}`) : "";
    });
    found.sort((a, b) => b.score - a.score || (state.by === "month" ? a.cost.total - b.cost.total : worth(a.car) - worth(b.car)));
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

const finderCard = ({ car, cost, why }, index = 9) => `<li class="found" data-found="${car.id}"><a href="${carUrl(car)}"><div class="photo">${cut(car, { eager: index < 2, sizes: "(max-width: 760px) 92vw, (max-width: 1100px) 44vw, 300px" })}</div><b>${car.name}</b><span>${car.version && !car.version.includes(car.model) ? car.version : car.engine}</span></a><p class="found__cost"><b>${show("price", car)}</b><span data-month>${money(cost.total)}${t(" a month", " al mes")}</span></p><dl><div><dt>${economyLabel(car)}</dt><dd>${economy(car)}</dd></div><div><dt>${SPRINT}</dt><dd>${show("sec", car)}</dd></div><div><dt>${t("Cargo", "Maletero")}</dt><dd>${show("cargo", car)}</dd></div></dl>${why ? `<p class="found__why">${why}</p>` : ""}<button class="add" type="button" data-add="${car.id}" aria-pressed="false" aria-label="${t(`Add ${car.name} to comparison`, `Añadir ${car.name} a la comparación`)}">${icon.plus}${icon.yes}<span>${t("Compare", "Comparar")}</span></button></li>`;

export { finder, finderCard, BODIES, FUELS, WANTS, PRICES, MONTHS, START, here };
