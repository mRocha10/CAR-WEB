// Where one vehicle stands among those of its kind: a strip for each figure, with a dot for every rival. Used by the page of a car and by the one of a motorcycle.
import { metric, show } from "../js/specs.js";
import { es } from "../js/lang.js";
import { esc } from "./parts.mjs";

export const ordinal = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"}`;
// "The 4th roomiest" in English, "el 4.º con más maletero" and "la 4.ª más barata" in Spanish.
export const place = (n, word, she) => (es ? (n === 1 ? `${she ? "la" : "el"} ${word}` : `${she ? "la" : "el"} ${n}.${she ? "ª" : "º"} ${word}`) : n === 1 ? `the ${word}` : `the ${ordinal(n)} ${word}`);
const value = (entry, key) => (key === "price" && es && entry.eur ? entry.eur : entry[key] ?? null);

// ranks: [key, label, word, topic, log, low, text]. group: { name, list }. poolOf(key) gives another group for a figure that needs it.
export function standing(car, group, ranks, poolOf = () => null) {
    return ranks.flatMap(([key, label, word, topic, log, less, text = (entry) => show(key, entry)]) => {
        if (value(car, key) === null) return [];
        const pool = poolOf(key) || group;
        const known = pool.list.filter((other) => value(other, key) !== null);
        if (known.length < 4) return [];
        const low = less ?? metric(key).better === "low";
        const own = value(car, key);
        const sorted = [...known].sort((a, b) => (low ? value(a, key) - value(b, key) : value(b, key) - value(a, key)));
        const rank = 1 + known.filter((other) => (low ? value(other, key) < own : value(other, key) > own)).length;
        const f = log ? Math.log : (number) => number;
        const [best, worst] = [sorted[0], sorted.at(-1)];
        const at = (number) => (value(best, key) === value(worst, key) ? 0.5 : (f(number) - f(value(worst, key))) / (f(value(best, key)) - f(value(worst, key))));
        return [{ key, label, word, topic, rank, text, of: known.length, share: (rank - 1) / (known.length - 1), best, worst, x: at(own), dots: [...new Set(known.map((other) => Math.round(at(value(other, key)) * 1000)))], pool: pool.name }];
    });
}
export const strips = (car, list) => {
    const she = car.kind === "bike";
    const first = (row) => (es ? `${place(row.rank, row.word, she).replace(/^(el|la) /, row.rank === 1 ? (she ? "La " : "El ") : "")} de ${row.of}` : `${row.rank === 1 ? `The ${row.word}` : `${ordinal(row.rank)} ${row.word}`} of ${row.of}`);
    return `<ul class="strips">${list.map((row) => `<li class="strip${row.rank === 1 ? " is-best" : ""}"><h3>${row.label}</h3><p class="strip__say"><b>${row.text(car)}</b> ${first(row)}</p>
<div class="strip__plot"><svg viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true"><path d="${row.dots.map((x) => `M${x} 5h0`).join("")}"/></svg><i style="--x:${row.x.toFixed(4)}"></i></div>
<p class="strip__ends"><span>${row.worst === car ? "" : `${esc(row.worst.name)}, ${row.text(row.worst)}`}</span><span>${row.best === car || row.rank === 1 ? "" : `${esc(row.best.name)}, ${row.text(row.best)}`}</span></p></li>`).join("")}</ul>`;
};
