// Reads the figures in data/car-data.json. Shared by the build and the comparison tool.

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
        // Boot space with five seats in use. With three rows that means the last one folded; cargo3 is what is left with every seat up.
        cargo: number(raw.cargoCapacity),
        cargo3: everySeat ? parseFloat(everySeat[1]) : null,
        bed: /\(bed\)/.test(raw.cargoCapacity),
        // Petrol economy, MPG-equivalent and electric range measure different things and stay apart.
        mpg: !isRange && !isMpge ? pair : null,
        mpge: isMpge ? pair : null,
        range: isRange ? figures[0] : null,
        // The same car goes further in the Chinese test (CLTC) than in the European one (WLTP), and further in that than in the American one (EPA).
        test: isRange ? (economy.match(/EPA|WLTP|CLTC/) || [null])[0] : null,
        L: size ? parseFloat(size[1]) : null,
        W: size ? parseFloat(size[2]) : null,
        H: size ? parseFloat(size[3]) : null
    };
}

// What the comparison ranks, and which direction is better.
const METRICS = [
    { key: "price", label: "Starting price", better: "low", show: (v) => `$${v.toLocaleString("en-US")}` },
    { key: "hp", label: "Power", better: "high", show: (v) => `${v.toLocaleString("en-US")} hp` },
    { key: "torque", label: "Torque", better: "high", show: (v) => `${v.toLocaleString("en-US")} lb-ft` },
    { key: "sec", label: "0-60 mph", better: "low", show: (v) => `${v.toFixed(1)} s` },
    { key: "top", label: "Top speed", better: "high", show: (v) => `${v} mph` },
    { key: "mpg", label: "Fuel economy", better: "high", show: (v) => `${Math.round(v)} mpg` },
    { key: "mpge", label: "Electric efficiency", better: "high", show: (v) => `${Math.round(v)} MPGe` },
    { key: "range", label: "Electric range", better: "high", show: (v) => `${v} mi` },
    { key: "cargo", label: "Cargo space", better: "high", show: (v) => `${v} cu ft` },
    { key: "lbs", label: "Weight", better: "low", show: (v) => `${v.toLocaleString("en-US")} lb` }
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

const show = (key, car) => (car[key] === null || car[key] === undefined ? "n/a" : metric(key).show(car[key]));

// Economy in whichever unit the car has.
const economy = (car) => (car.range !== null ? `${show("range", car)}${car.test ? ` (${car.test})` : ""}` : car.mpge !== null ? show("mpge", car) : car.mpg !== null ? show("mpg", car) : "n/a");

const economyLabel = (car) => (car.range !== null ? "Range" : "Economy");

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

// Yellow is kept for the leader, so the colour always means the same thing.
const colours = (lead, count) => {
    const rest = lead === null ? ["ink", "steel", "white"] : ["ink", "steel"];
    return Array.from({ length: count }, (_, index) => (index === lead ? "yellow" : rest.shift()));
};

// The four figures shown under each car. They also decide the leader everywhere on the site:
// power, torque and top speed rise together, so counting them all would favour fast cars three times over.
function headline(cars) {
    const fuel = economyKey(cars);
    const keys = ["price", "sec", fuel, "cargo"];
    const labels = ["Price", "0-60 mph", null, "Cargo"];
    return {
        ...leader(keys, cars),
        facts: cars.map((car, index) => keys.map((key, i) => ({
            label: i === 2 ? economyLabel(car) : labels[i], text: i === 2 ? economy(car) : show(key, car), best: Boolean(key) && winners(key, cars).includes(index)
        })))
    };
}

const metres = (inches) => `${(inches * 0.0254).toFixed(2)} m`;

export { readSpecs, METRICS, metric, winners, metres, show, economy, economyLabel, economyKey, leader, colours, headline };
