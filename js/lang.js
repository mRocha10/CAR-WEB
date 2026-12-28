// The language of the page, shared by the build and the browser. Every phrase carries its two versions side by side: t("Price", "Precio").
// Pages in English live at the root and pages in Spanish under /es/, with the same addresses after it.
const page = typeof document === "undefined" ? null : document.documentElement.lang;
const es = (page ?? process.env.SITE_LANG) === "es";
const t = (english, spanish) => (es ? spanish : english);
// The build writes every address without /es, and page() in tools/parts.mjs adds it at the end. In the browser it is added here.
const base = page !== null && es ? "/es" : "";
const number = (value, digits) => value.toLocaleString(es ? "es-ES" : "en-US", digits === undefined ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits });
const dollars = (value) => (es ? `${number(Math.round(value))}\u00a0$` : `$${number(Math.round(value))}`);
// Motorcycles and scooters are sold in Spain, so there they have their own price in euros.
const euros = (value) => (es ? `${number(Math.round(value))}\u00a0€` : `€${number(Math.round(value))}`);
// The European Central Bank's rate of December 24, 2026, in dollars for a euro.
const RATE = 1.0695;
// What a vehicle costs in the money of the page: only to filter, to sort and to place it on a scale. What is shown is always its own price (show() in js/specs.js).
// In Spanish, a car with no price in Spain counts with its American one turned into euros.
const worth = (car) => (es ? car.eur ?? (car.price === null ? null : car.price / RATE) : car.price);
// Spanish changes "y" and "o" before a word that starts with the same sound: "Ferrari e Infiniti", "Toyota u Honda".
const and = (before, after) => (es ? `${before} ${/^h?[ií](?![aeou])/i.test(after) ? "e" : "y"} ${after}` : `${before} and ${after}`);
const or = (before, after) => (es ? `${before} ${/^h?[oó]/i.test(after) ? "u" : "o"} ${after}` : `${before} or ${after}`);
const list = (names) => (names.length > 1 ? and(names.slice(0, -1).join(", "), names.at(-1)) : names[0]);

// The data keeps the American figures. The Spanish pages show them in metric units, and any difference is taken between the figures shown.
const round = (value, step = 1) => Math.round(value / step) * step;
const metric = {
    cv: (hp) => round(hp * 1.01387),
    nm: (lbft) => round(lbft * 1.35582),
    // 155 mph is how American sources write the usual 250 km/h limiter.
    kmh: (mph) => (mph === 155 ? 250 : round(mph * 1.609344)),
    km: (miles) => round(miles * 1.609344),
    l100: (mpg) => Math.round(2352.146 / mpg) / 10,
    liters: (cuft) => round(cuft * 28.3168),
    tank: (gallons) => round(gallons * 3.78541),
    kg: (lb) => round(lb * 0.453592),
    cm: (inches) => round(inches * 2.54)
};

// The years a motorcycle was made: "1969–1978", "since 1932" when it still is, and only the first one when nobody tells when it stopped.
const span = ([from, to]) => (!to ? `${from}` : to === "now" ? t(`since ${from}`, `desde ${from}`) : from === to ? `${from}` : `${from}–${to}`);

export { span, es, t, base, number, dollars, euros, RATE, worth, and, or, list, metric };
