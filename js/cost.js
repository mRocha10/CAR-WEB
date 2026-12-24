// What a car costs a month: the loan and what it burns. An estimate made from the figures of the site and from numbers the visitor can change.
// Starting values, all averages for the United States:
//   apr    average rate of a new-car loan, third quarter of 2026 (Experian)
//   miles  average miles per licensed driver in 2024 (Federal Highway Administration)
//   gas    dollars for a gallon of regular, middle of December 2026 (EIA)
//   power  dollars for a kWh at home, average of 2026 (EIA)
const DEFAULTS = { down: 10, apr: 6.4, term: 72, miles: 13700, gas: 3.39, power: 0.18 };
const FIELDS = [["down", "Down payment, %", 0, 90, 1], ["apr", "Loan rate, % a year", 0, 30, 0.1], ["term", "Months", 12, 96, 12], ["miles", "Miles a year", 0, 60000, 100], ["gas", "Gas, $ a gallon", 0, 15, 0.01], ["power", "Electricity, $ a kWh", 0, 2, 0.01]];
const KWH_PER_GALLON = 33.7; // how the EPA turns electricity into MPGe

function loan(price, { down, apr, term }) {
    const owed = price * (1 - down / 100);
    const rate = apr / 1200;
    return rate ? (owed * rate) / (1 - (1 + rate) ** -term) : owed / term;
}
// Dollars of gas or electricity in a month, or null when the car has no figure to work with.
function energy(car, { miles, gas, power }) {
    const month = miles / 12;
    if (car.mpg !== null) return (month / car.mpg) * gas;
    if (car.kwh) return (month / 100) * car.kwh * power;
    if (car.mpge !== null) return (month / car.mpge) * KWH_PER_GALLON * power;
    const battery = parseFloat((String(car.tank || "").match(/([\d.]+) kWh/) || [])[1]);
    return car.range && battery ? month * (battery / car.range) * power : null;
}
function monthly(car, values = DEFAULTS, price = car.price) {
    const pay = price ? loan(price, values) : null;
    const run = energy(car, values);
    return { loan: pay, energy: run, total: pay === null ? null : pay + (run || 0) };
}
// The price whose loan costs this much a month.
const priceFor = (amount, values) => amount / loan(1, values);

const read = () => {
    try {
        const saved = JSON.parse(localStorage.getItem("money")) || {};
        return Object.fromEntries(FIELDS.map(([key, , min, max]) => [key, saved[key] >= min && saved[key] <= max ? saved[key] : DEFAULTS[key]]));
    } catch { return { ...DEFAULTS }; }
};
const save = (values) => { try { localStorage.setItem("money", JSON.stringify(values)); } catch { /* Private mode: the numbers last until the page closes. */ } };
const money = (value) => `$${Math.round(value).toLocaleString("en-US")}`;
const fields = (values = DEFAULTS, keys = FIELDS.map(([key]) => key)) => FIELDS.filter(([key]) => keys.includes(key)).map(([key, label, min, max, step]) => `<div class="field"><label for="cost-${key}">${label}</label><input id="cost-${key}" name="${key}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" value="${values[key]}"></div>`).join("");
// Reads the form. A field left empty or out of range counts as its starting value.
const values = (form, base = DEFAULTS) => Object.fromEntries(FIELDS.map(([key, , min, max]) => {
    const value = form.elements[key]?.value;
    return [key, value !== undefined && value !== "" && Number(value) >= min && Number(value) <= max ? Number(value) : base[key]];
}));

export { DEFAULTS, FIELDS, loan, energy, monthly, priceFor, read, save, money, fields, values };
