// The figures inside the brand texts come from the data, so they cannot drift apart.
//   {XF price}                    a figure of a model of this brand
//   {lexus/ES price}              the same for another brand
//   {Stelvio vs Giulia lbs}       the difference between two models
//   {XF low price}, {XF high hp}  the model's name; the build stops if it is not the lowest or highest of its brand
import { inches } from "./parts.mjs";
import { modelOf } from "./data.mjs";

const SAY = {
    price: (v) => `$${v.toLocaleString("en-US")}`, hp: (v) => `${v.toLocaleString("en-US")} hp`, torque: (v) => `${v.toLocaleString("en-US")} lb-ft`,
    sec: (v) => `${v.toFixed(1)} seconds`, mpg: (v) => `${Math.round(v)} mpg`, range: (v) => `${v} miles`,
    cargo: (v) => `${v} cu ft`, cargo3: (v) => `${v} cu ft`, lbs: (v) => `${v.toLocaleString("en-US")} lb`, L: (v) => inches(v), H: (v) => inches(v)
};
const TOKEN = new RegExp(`\\{([^{}]+?) (?:(low|high) )?(${Object.keys(SAY).join("|")})\\}`, "g");

export function fill(value, brand, list) {
    const text = value.replace(TOKEN, (token, name, edge, key) => {
        const [first, second] = name.split(" vs ").map((entry) => modelOf(entry, brand));
        const figures = [first, second].filter(Boolean).map((car) => car[key]);
        if (figures.some((figure) => figure === null)) throw new Error(`${brand.slug}: no figure for ${token}`);
        if (edge) {
            const all = list.map((car) => car[key]).filter((figure) => figure !== null);
            if (first[key] !== Math[edge === "low" ? "min" : "max"](...all)) throw new Error(`${brand.slug}: ${token} is not true`);
            return first.model;
        }
        return SAY[key](second ? Math.round(Math.abs(figures[0] - figures[1]) * 10) / 10 : figures[0]);
    });
    if (/[{}]/.test(text)) throw new Error(`${brand.slug}: unread token in "${text}"`);
    return text;
}
