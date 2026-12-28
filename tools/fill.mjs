// The figures inside the brand texts come from the data, so they cannot drift apart.
//   {XF price}                    a figure of a model of this brand
//   {lexus/ES price}              the same for another brand
//   {Stelvio vs Giulia lbs}       the difference between two models
//   {XF low price}, {XF high hp}  the model's name; the build stops if it is not the lowest or highest of its brand
import { inches } from "./parts.mjs";
import { es, number, dollars, euros, metric } from "../js/lang.js";
import { modelOf } from "./data.mjs";

// What each figure looks like in Spanish: the value it turns into and its unit. A difference is taken between the values on screen.
const SPANISH = {
    price: [(v) => v, dollars], hp: [metric.cv, (v) => `${number(v)} CV`], torque: [metric.nm, (v) => `${number(v)} Nm`], sec: [(v) => v, (v) => `${number(v, 1)} segundos`],
    mpg: [metric.l100, (v) => `${number(v, 1)} l/100 km`], range: [metric.km, (v) => `${number(v)} km`], cargo: [metric.liters, (v) => `${number(v)} litros`], cargo3: [metric.liters, (v) => `${number(v)} litros`],
    lbs: [metric.kg, (v) => `${number(v)} kg`], L: [metric.cm, (v) => `${number(v / 100, 2)} metros`], H: [metric.cm, (v) => `${number(v / 100, 2)} metros`]
};
const SAY = {
    price: (v) => `$${v.toLocaleString("en-US")}`, hp: (v) => `${v.toLocaleString("en-US")} hp`, torque: (v) => `${v.toLocaleString("en-US")} lb-ft`,
    sec: (v) => `${v.toFixed(1)} seconds`, mpg: (v) => `${Math.round(v)} mpg`, range: (v) => `${v} miles`,
    cargo: (v) => `${v} cu ft`, cargo3: (v) => `${v} cu ft`, lbs: (v) => `${v.toLocaleString("en-US")} lb`, L: (v) => inches(v), H: (v) => inches(v)
};
const TOKEN = new RegExp(`\\{([^{}]+?) (?:(low|high) )?(${Object.keys(SAY).join("|")})\\}`, "g");

export function fill(value, brand, list) {
    const text = value.replace(TOKEN, (token, name, edge, key) => {
        const [first, second] = name.split(" vs ").map((entry) => modelOf(entry, brand));
        const named = [first, second].filter(Boolean);
        const figures = named.map((car) => car[key]);
        if (figures.some((figure) => figure === null)) throw new Error(`${brand.slug}: no figure for ${token}`);
        if (edge) {
            // In Spanish, the cheapest of the brand is so among the ones with a price in Spain, or in dollars when it has none itself.
            const euro = key === "price" && es && first.eur;
            const all = list.map((car) => (euro ? car.eur ?? null : car[key])).filter((figure) => figure !== null);
            if ((euro ? first.eur : first[key]) !== Math[edge === "low" ? "min" : "max"](...all)) throw new Error(`${brand.slug}: ${token} is not true`);
            return first.model;
        }
        if (es) {
            // The price in Spain, if every car in the sentence has one.
            if (key === "price" && named.every((car) => car.eur)) return euros(second ? Math.abs(first.eur - second.eur) : first.eur);
            const [turn, tell] = SPANISH[key];
            const [one, two] = figures.map(turn);
            if (second && ["L", "H"].includes(key)) return `${number(Math.abs(one - two))} cm`;
            return tell(second ? Math.round(Math.abs(one - two) * 10) / 10 : one).replace(/ (?=\S+$)/, "\u00a0");
        }
        return SAY[key](second ? Math.round(Math.abs(figures[0] - figures[1]) * 10) / 10 : figures[0]);
    });
    if (/[{}]/.test(text)) throw new Error(`${brand.slug}: unread token in "${text}"`);
    return text;
}
