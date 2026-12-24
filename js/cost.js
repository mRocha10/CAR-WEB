// What a car costs a month: the loan and what it burns. An estimate made from the figures of the site and from numbers the visitor can change.
import { es, t, dollars } from "./lang.js";

// Starting values, all averages for the United States:
//   apr    average rate of a new-car loan, third quarter of 2026 (Experian)
//   miles  average miles per licensed driver in 2024 (Federal Highway Administration)
//   gas    dollars for a gallon of regular, middle of December 2026 (EIA)
//   power  dollars for a kWh at home, average of 2026 (EIA)
// The Spanish pages ask for the same things in kilometers and liters: 22,000 km a year and $0.90 a liter.
const DEFAULTS = { down: 10, apr: 6.4, term: 72, miles: es ? 22000 : 13700, gas: es ? 0.9 : 3.39, power: 0.18 };
const FIELDS = [["down", t("Down payment, %", "Entrada, %"), 0, 90, 1], ["apr", t("Loan rate, % a year", "Interés, % al año"), 0, 30, 0.1], ["term", t("Months", "Meses"), 12, 96, 12], ["miles", t("Miles a year", "Kilómetros al año"), 0, es ? 100000 : 60000, 100], ["gas", t("Gas, $ a gallon", "Gasolina, $ por litro"), 0, es ? 4 : 15, 0.01], ["power", t("Electricity, $ a kWh", "Luz, $ por kWh"), 0, 2, 0.01]];
const [MILES, GALLONS] = es ? [1 / 1.609344, 3.78541] : [1, 1]; // from what the form asks for to what the sums use
const KWH_PER_GALLON = 33.7; // how the EPA turns electricity into MPGe

function loan(price, { down, apr, term }) {
    const owed = price * (1 - down / 100);
    const rate = apr / 1200;
    return rate ? (owed * rate) / (1 - (1 + rate) ** -term) : owed / term;
}
// Dollars of gas or electricity in a month, or null when the car has no figure to work with.
function energy(car, { miles, gas, power }) {
    const month = (miles * MILES) / 12;
    if (car.mpg !== null) return (month / car.mpg) * gas * GALLONS;
    if (car.kwh) return (month / 100) * car.kwh * power;
    if (car.mpge !== null) return (month / car.mpge) * KWH_PER_GALLON * power;
    const battery = parseFloat((String(car.tank || "").match(/([\d.,]+) kWh/) || [])[1]?.replace(",", "."));
    return car.range && battery ? month * (battery / car.range) * power : null;
}
function monthly(car, values = DEFAULTS, price = car.price) {
    const pay = price ? loan(price, values) : null;
    const run = energy(car, values);
    return { loan: pay, energy: run, total: pay === null ? null : pay + (run || 0) };
}
// The price whose loan costs this much a month.
const priceFor = (amount, values) => amount / loan(1, values);

const KEY = t("money", "money-km");
const read = () => {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY)) || {};
        return Object.fromEntries(FIELDS.map(([key, , min, max]) => [key, saved[key] >= min && saved[key] <= max ? saved[key] : DEFAULTS[key]]));
    } catch { return { ...DEFAULTS }; }
};
const save = (values) => { try { localStorage.setItem(KEY, JSON.stringify(values)); } catch { /* Private mode: the numbers last until the page closes. */ } };
const fields = (values = DEFAULTS, keys = FIELDS.map(([key]) => key)) => FIELDS.filter(([key]) => keys.includes(key)).map(([key, label, min, max, step]) => `<div class="field"><label for="cost-${key}">${label}</label><input id="cost-${key}" name="${key}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" value="${values[key]}"></div>`).join("");
// Reads the form. A field left empty or out of range counts as its starting value.
const values = (form, base = DEFAULTS) => Object.fromEntries(FIELDS.map(([key, , min, max]) => {
    const value = form.elements[key]?.value;
    return [key, value !== undefined && value !== "" && Number(value) >= min && Number(value) <= max ? Number(value) : base[key]];
}));

export { DEFAULTS, FIELDS, loan, energy, monthly, priceFor, read, save, dollars as money, fields, values };
