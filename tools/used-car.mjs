// What a used one is worth for the Spanish tax office, year by year, and the tax on it: a section of the page of each car, only in Spanish.
// The prices are those of data/values/ and the rules those of js/tax.js, the same as the calculator. content/spain-used.json says which versions of the table are really this car, and until when they were sold.
import { es, euros } from "../js/lang.js";
import { YEAR, ORDER, REGIONS, share, tax, official, percent } from "../js/tax.js";
import { json, cars } from "./data.mjs";
import { esc, button } from "./parts.mjs";
import { familyOf, versionsOf, taxUrl } from "./tax-page.mjs";

const RULES = json("content/spain-used.json");
Object.keys(RULES).forEach((id) => { if (id !== "about" && !cars.some((car) => car.id === id)) throw new Error(`${id}: in content/spain-used.json, but not among the cars`); });
const HYBRIDS = ["GyE", "DyE", "SyE", "PHEV"];
const LAST = YEAR - 1; // the newest one that can be bought used
const OLDEST = YEAR - 13; // from here back the value does not go down any more
const HOME = "madrid"; // what is shown before anyone chooses

// The versions of this car whose price in the order does not fit the others: its own ones in spain-used.json and those of the rest of the table in spain-odd.json. The calculator warns about the same ones.
const ODD = json("content/spain-odd.json");
function oddOf(car, family) {
    const rule = RULES[car.id] || {};
    const only = rule.only && new RegExp(rule.only, "i"), skip = rule.skip && new RegExp(rule.skip, "i");
    const has = ([name, fresh]) => versionsOf(family).some((version) => version[0] === name && version[7] === fresh);
    (rule.odd || []).forEach((entry) => { if (!has(entry)) throw new Error(`content/spain-used.json: ${entry[0]} at ${entry[1]} is not in the table any more (${car.id})`); });
    return [...(rule.odd || []), ...(ODD[family.slug] || []).filter((entry) => has(entry) && (!only || only.test(entry[0])) && (!skip || !skip.test(entry[0])))];
}

// Whether a version counts for this car, and the last year it was sold.
function sellable(car, family) {
    const rule = RULES[car.id] || {};
    const only = rule.only && new RegExp(rule.only, "i"), skip = rule.skip && new RegExp(rule.skip, "i");
    const spans = (rule.spans || []).map(([name, end]) => [new RegExp(name, "i"), end]);
    const odd = oddOf(car, family).map(([name, fresh]) => `${name}|${fresh}`);
    const list = versionsOf(family).filter(([name, from, , , , , , fresh]) => from && !odd.includes(`${name}|${fresh}`) && (!only || only.test(name)) && (!skip || !skip.test(name)) && (!rule.since || from >= rule.since));
    if ((only || skip) && !list.length) throw new Error(`content/spain-used.json: nothing left in the table for ${car.id}`);
    return list.map((version) => {
        const [name, from, to] = version;
        // The table leaves many versions open, or closes a whole brand in the same year. Those end with their generation.
        const loose = !to || to - from >= 11 || (family.slug === "volkswagen" && to === 2022);
        const cap = Math.min(rule.end || Infinity, spans.find(([known]) => known.test(name))?.[1] || (loose && rule.renewed?.find((year) => year > from)) || Infinity);
        // Some are registered the year after, from stock: the calculator counts them too.
        return { version, from, to: Math.min(to || Infinity, cap), last: Math.min(to ? to + 1 : Infinity, cap) };
    }).filter((entry) => entry.last >= entry.from);
}
const vehicle = ([, , , cc, fuel, , fiscal, fresh], over) => {
    const electric = fuel === "Elc" || fuel === "H";
    // The label each one gets unless its owner says otherwise, as in the calculator.
    return { kind: "car", fresh, over, cc, kw: 0, fiscal: Math.abs(fiscal), electric, hybrid: HYBRIDS.includes(fuel), label: electric || fuel === "PHEV" ? "0" : HYBRIDS.includes(fuel) || fuel === "S" ? "eco" : "", hired: false, paid: 0 };
};

export function usedYears(car) {
    const family = familyOf(car);
    if (!family) return null;
    const all = sellable(car, family);
    const rows = [];
    for (let year = LAST; year >= OLDEST; year -= 1) {
        const oldest = year === OLDEST;
        const own = all.filter((entry) => entry.from <= year && (oldest || entry.last >= year)).sort((a, b) => a.version[7] - b.version[7]);
        if (!own.length) continue;
        const over = LAST - year;
        const middle = own[(own.length - 1) >> 1];
        // The oldest row takes all those before it, and some rules change again at fifteen years.
        const ages = (entry) => (oldest ? [LAST - Math.min(entry.last, year), LAST - entry.from] : [over]);
        const worth = own.map((entry) => official(vehicle(entry.version, over)).value);
        const end = oldest ? Math.min(year, Math.max(...own.map((entry) => entry.to))) : year;
        rows.push({
            year: end, before: oldest && own.some((entry) => entry.from < end), left: share("car", over), count: own.length,
            value: [official(vehicle(middle.version, over)).value, worth[0], worth[worth.length - 1]], middle: middle.version,
            versions: own.map((entry) => entry.version),
            tax: Object.fromEntries(REGIONS.map((region) => {
                const due = (entry, age) => tax(region, vehicle(entry.version, age)).due;
                if (region.main === null) return [region.id, null];
                const every = own.flatMap((entry) => ages(entry).map((age) => due(entry, age)));
                return [region.id, [due(middle, ages(middle)[0]), Math.min(...every), Math.max(...every)]];
            }))
        });
    }
    return rows.length > 1 ? rows : null;
}

const cents = (value) => Math.round(value);
const span = ([, low, high]) => (cents(low) === cents(high) ? "" : `${euros(cents(low)).replace(/\s?€$/, "")} – ${euros(cents(high))}`);
const figures = (list) => (list ? `<b>${euros(cents(list[0]))}</b><small>${span(list)}</small>` : "<b>—</b><small></small>");

const known = new Map();
export const usedOf = (car) => { if (!es) return null; if (!known.has(car.id)) known.set(car.id, usedYears(car)); return known.get(car.id); };

export function usedSection(car) {
    const rows = usedOf(car);
    if (!rows) return "";
    const most = Math.max(...rows.map((row) => row.value[2]));
    const at = (value) => (value / most).toFixed(4);
    // Many regions ask for the same: each different answer is written once.
    const sums = [], which = {};
    REGIONS.forEach((region) => {
        const answer = JSON.stringify(rows.map((row) => row.tax[region.id]?.map(cents) ?? null));
        if (!sums.includes(answer)) sums.push(answer);
        which[region.id] = sums.indexOf(answer);
    });
    const home = REGIONS.find((region) => region.id === HOME);
    const say = (region) => `${region.main === null ? "" : `${percent(region.main)}. `}${region.line}`;
    const fuels = new Set(rows.flatMap((row) => row.versions.map((version) => version[4])));
    const zero = fuels.has("PHEV") || fuels.has("Elc"), eco = ["GyE", "DyE", "SyE", "S"].some((fuel) => fuels.has(fuel));
    const labels = zero || eco ? ` Donde la etiqueta cambia el impuesto, contamos ${[zero ? "con la 0 los que la tabla da como eléctricos o enchufables" : "", eco ? `con la ECO los que ${zero ? "" : "la tabla "}da como híbridos o de gas` : ""].filter(Boolean).join(" y ")}.` : "";
    const url = taxUrl(car);
    const rule = RULES[car.id] || {};
    const odd = oddOf(car, familyOf(car));
    return `<section class="section" id="used"><div class="wrap"><div class="section__head section__head--split"><h2>Lo que vale para Hacienda</h2><p class="lead">No es el precio de mercado. Es la cifra sobre la que pagas el impuesto si lo compras usado a un particular, salvo que te cueste más.</p></div>
<div class="worn" data-used='{"which":${JSON.stringify(which)},"sums":[${sums.join(",")}]}'>
<div class="worn__top" data-js><div class="field"><label for="used-region">Tu comunidad</label><select id="used-region" autocomplete="off">${REGIONS.map((region) => `<option value="${region.id}" data-line="${esc(say(region))}"${region.id === HOME ? " selected" : ""}>${region.name}</option>`).join("")}</select></div><p data-used-line role="status">${say(home)}</p></div>
<table><caption>${esc(car.name)} de segunda mano: valor de Hacienda e ITP de ${YEAR}, por año de matriculación</caption><thead><tr><th scope="col">Año</th><th scope="col">Valor de Hacienda</th><th scope="col">Impuesto<noscript> en ${home.name}</noscript></th></tr></thead>
<tbody>${rows.map((row) => `<tr><th scope="row"><b>${row.year}</b>${row.before ? "<span> o antes</span>" : ""}<small>${percent(row.left)}</small></th><td><div class="worn__value"><span>${figures(row.value)}</span><span class="worn__plot" aria-hidden="true" style="--a:${at(row.value[1])};--b:${at(row.value[2])};--m:${at(row.value[0])}">${row.count > 1 ? "<i></i>" : ""}<b></b></span></div></td><td data-due>${figures(row.tax[HOME])}</td></tr>`).join("")}</tbody></table></div>
<p class="mores">${button(url, "Calcula el de tu versión")}</p>
<p class="note worn__note">${rows.some((row) => row.count > 1) ? "En grande, la versión del medio de las que hay en la tabla para ese año. Debajo, de la más barata a la más cara. " : ""}El porcentaje es lo que queda del valor de nuevo por su edad, contada hasta su aniversario de ${YEAR}: desde el día siguiente baja un escalón.${labels}${rule.note ? ` ${rule.note}` : rule.only ? " La tabla lo agrupa con otros modelos: aquí solo están sus versiones." : ""}${odd.length ? ` La orden da a ${odd.length > 1 ? "algunas versiones" : "una versión"} un precio que no cuadra con las demás (${esc(odd[0][0])}, ${euros(odd[0][1])} de nuevo). Aquí no ${odd.length > 1 ? "las" : "la"} contamos; en la calculadora ${odd.length > 1 ? "salen como están" : "sale como está"} en la orden, con un aviso.` : ""} Valores de la <a href="${ORDER.url}">${ORDER.name}</a>.${rule.renewed || rule.end || rule.spans ? " Hemos quitado las versiones que la tabla deja abiertas cuando ya no se vendían." : ""} Basado en datos de la <a href="https://www.boe.es">Agencia Estatal Boletín Oficial del Estado</a>.</p></div></section>`;
}
