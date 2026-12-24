// Reads the figures in data/car-data.json. Shared by the build and the comparison tool.

import { es, t, number as say, dollars, metric as units } from "./lang.js";

const number = (text) => {
    const match = String(text || "").replace(/(\d),(?=\d{3})/g, "$1").match(/\d+(\.\d+)?/);
    return match ? parseFloat(match[0]) : null;
};

// Turns one raw record into plain numbers. Missing figures stay null, never zero.
function readSpecs(raw) {
    const economy = String(raw.mpg || "");
    const figures = (economy.match(/\d+(\.\d+)?/g) || []).map(Number);
    const isRange = /range/i.test(economy);
    const isMpge = /mpge|equivalent/i.test(economy);
    const pair = figures.length > 1 ? (figures[0] + figures[1]) / 2 : /combined/i.test(economy) ? figures[0] : null;
    const everySeat = String(raw.cargoCapacity || "").match(/([\d.]+) cu ft \(all seats up\)/);
    const seconds = String(raw.acceleration || "").match(/(\d+(?:\.\d+)?)\s*sec/i);
    const size = String(raw.dimensions || "").match(/([\d.]+)" L x ([\d.]+)" W x ([\d.]+)" H/);

    return {
        price: number(raw.price),
        hp: number(raw.horsepower),
        torque: number(raw.torque),
        sec: seconds ? parseFloat(seconds[1]) : null,
        top: number(raw.topSpeed),
        lbs: number(raw.weight),
        // Cargo space with five seats in use. With three rows that means the last one folded; cargo3 is what is left with every seat up.
        cargo: number(raw.cargoCapacity),
        cargo3: everySeat ? parseFloat(everySeat[1]) : null,
        bed: /\(bed\)/.test(raw.cargoCapacity),
        // Gas economy, MPG-equivalent and electric range measure different things and stay apart.
        mpg: !isRange && !isMpge ? pair : null,
        mpge: isMpge ? pair : null,
        range: isRange ? figures[0] : null,
        // The same car goes further in the Chinese test (CLTC) than in the European one (WLTP), and further in that than in the American one (EPA).
        test: isRange ? (economy.match(/EPA|WLTP|CLTC/) || [null])[0] : null,
        // kWh every 100 miles in the American test, charging losses included.
        kwh: raw.kwh ?? null,
        L: size ? parseFloat(size[1]) : null,
        W: size ? parseFloat(size[2]) : null,
        H: size ? parseFloat(size[3]) : null
    };
}

const SPRINT = t("0-60 mph", "0-96 km/h");
const NONE = t("n/a", "sin dato");

// What the comparison ranks, and which direction is better.
const METRICS = [
    { key: "price", label: t("Starting price", "Precio de partida"), better: "low", show: dollars },
    { key: "hp", label: t("Power", "Potencia"), better: "high", show: (v) => (es ? `${say(units.cv(v))}\u00a0CV` : `${say(v)} hp`) },
    { key: "torque", label: t("Torque", "Par motor"), better: "high", show: (v) => (es ? `${say(units.nm(v))}\u00a0Nm` : `${say(v)} lb-ft`) },
    { key: "sec", label: SPRINT, better: "low", show: (v) => (es ? `${say(v, 1)}\u00a0s` : `${v.toFixed(1)} s`) },
    { key: "top", label: t("Top speed", "Velocidad máxima"), better: "high", show: (v) => (es ? `${units.kmh(v)}\u00a0km/h` : `${v} mph`) },
    // The ranking always uses miles per gallon. Liters every 100 km run the other way, so the bars need to know what the visitor sees.
    { key: "mpg", label: t("Fuel economy", "Consumo"), better: "high", show: (v) => (es ? `${say(units.l100(v), 1)}\u00a0l/100\u00a0km` : `${Math.round(v)} mpg`), ...(es && { seen: units.l100, seenBetter: "low" }) },
    { key: "mpge", label: t("Electric efficiency", "Eficiencia eléctrica"), better: "high", show: (v) => `${Math.round(v)} MPGe` },
    { key: "range", label: t("Electric range", "Autonomía eléctrica"), better: "high", show: (v) => (es ? `${units.km(v)}\u00a0km` : `${v} mi`) },
    { key: "cargo", label: t("Cargo space", "Maletero"), better: "high", show: (v) => (es ? `${say(units.liters(v))}\u00a0litros` : `${v} cu ft`) },
    { key: "lbs", label: t("Weight", "Peso"), better: "low", show: (v) => (es ? `${say(units.kg(v))}\u00a0kg` : `${say(v)} lb`) }
];

const metric = (key) => METRICS.find((entry) => entry.key === key);

// Index of every car that wins a metric. Empty when fewer than two cars have a figure or all are equal.
function winners(key, cars) {
    const { better } = metric(key);
    const values = cars.map((car) => car[key]);
    const known = values.filter((value) => value !== null && value !== undefined);
    if (known.length < 2 || Math.min(...known) === Math.max(...known)) {
        return [];
    }
    const best = better === "low" ? Math.min(...known) : Math.max(...known);
    return values.flatMap((value, index) => (value === best ? [index] : []));
}

const show = (key, car) => (car[key] === null || car[key] === undefined ? NONE : metric(key).show(car[key]));

// Economy in whichever unit the car has.
const economy = (car) => (car.range !== null ? `${show("range", car)}${car.test ? ` (${car.test})` : ""}` : car.mpge !== null ? show("mpge", car) : car.mpg !== null ? show("mpg", car) : NONE);

const economyLabel = (car) => (car.range !== null ? t("Range", "Autonomía") : t("Economy", "Consumo"));

// The one economy unit every car in the group shares, or null when they cannot be ranked against each other.
// Ranges only rank when they come from the same test.
const economyKey = (cars) => ["mpg", "range", "mpge"].find((key) => cars.every((car) => car[key] !== null && car.test === cars[0].test)) || null;

// The car that wins the most figures. Null when two cars draw level.
function leader(keys, cars) {
    const wins = cars.map(() => 0);
    keys.filter(Boolean).forEach((key) => winners(key, cars).forEach((index) => { wins[index] += 1; }));
    const most = Math.max(...wins);
    const first = wins.indexOf(most);
    return { wins, total: keys.filter(Boolean).length, index: most > 0 && wins.lastIndexOf(most) === first ? first : null };
}

// The four figures shown under each car. They also decide the leader everywhere on the site:
// power, torque and top speed rise together, so counting them all would favor fast cars three times over.
function headline(cars) {
    const fuel = economyKey(cars);
    const keys = ["price", "sec", fuel, "cargo"];
    const labels = [t("Price", "Precio"), SPRINT, null, t("Cargo", "Maletero")];
    return {
        ...leader(keys, cars),
        facts: cars.map((car, index) => keys.map((key, i) => ({
            label: i === 2 ? economyLabel(car) : labels[i], text: i === 2 ? economy(car) : show(key, car), best: Boolean(key) && winners(key, cars).includes(index)
        })))
    };
}

const metres = (inches) => (es ? `${say(inches * 0.0254, 2)}\u00a0m` : `${(inches * 0.0254).toFixed(2)} m`);

export { readSpecs, METRICS, metric, winners, metres, show, economy, economyLabel, economyKey, leader, headline, SPRINT, NONE };
