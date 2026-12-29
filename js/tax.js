// What a private buyer pays in Spain for a used vehicle (ITP, the transfer tax): the official value of 2027 and the rule of each region.
// Pure functions and data, shared by the build (tools/tax-page.mjs) and the calculator (js/tax-page.js). Every rule was read in the consolidated text of its own law at boe.es on December 29, 2026.
// To renew each December: YEAR, ORDER and the tables below, data/values/ (the prices, from the same order) and the laws one by one.
import { es, t, number, euros } from "./lang.js";

export const YEAR = 2027;
export const ORDER = { name: "Orden HAC/1394/2026", url: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-27418" };

// Annex IV: what is left of the price, in percent. The first one is up to a year from the first registration, the second up to two, and the last one from there on.
export const DROP = [100, 84, 67, 56, 47, 39, 34, 28, 24, 19, 17, 13, 10];
export const CAMPER_DROP = [100, 87, 77, 71, 65, 59, 53, 48, 43, 38, 33, 29, 25, 22, 19, 16, 14, 12, 10];
// Annex I: motorcycles have one price for each engine size (cc) or, if electric, for each power (kW). Up to and including the first figure.
export const BIKES = [[50, 950], [75, 1150], [125, 1650], [150, 1750], [200, 1950], [250, 2300], [350, 3150], [450, 3850], [550, 4200], [750, 6800], [1000, 10150], [1200, 12750], [Infinity, 15750]];
export const E_BIKES = [[2, 1450], [4, 2050], [6, 2800], [9, 3850], [12, 4550], [15, 5300], [20, 6100], [25, 6800], [30, 8650], [40, 11050], [55, 12500], [75, 18100], [90, 20600], [Infinity, 24800]];
// Cantabria: fixed amounts for motorcycles in their first year, for the same sizes.
const CANTABRIA_BIKES = [48, 60, 84, 90, 102, 120, 168, 210, 234, 384, 576, 726, 918];
const CANTABRIA_E_BIKES = [66, 90, 120, 150, 180, 210, 240, 270, 342, 510, 720, 870, 1107, 1200];

// A figure never stays at the end of a line without its sign.
const hard = (text) => text.replace(/(\d) ([%€])/g, "$1\u00a0$2");
const size = (vehicle) => (vehicle.electric ? vehicle.kw : vehicle.cc);
const rung = (vehicle) => (vehicle.electric ? E_BIKES : BIKES).findIndex(([limit]) => size(vehicle) <= limit);
export const bikePrice = (vehicle) => (vehicle.electric ? E_BIKES : BIKES)[rung(vehicle)][1];
export const share = (kind, over) => { const table = kind === "camper" ? CAMPER_DROP : DROP; return table[Math.min(over, table.length - 1)]; };
// A moped: up to 50 cc, or up to 4 kW.
const moped = (vehicle) => vehicle.kind === "bike" && size(vehicle) <= (vehicle.electric ? 4 : 50);

// The age, in whole years already gone: 0 up to the first anniversary, 1 up to the second… When this is the month of the anniversary, it has not come yet: soon says so.
export function age(from, now) {
    const months = (now.year - from.year) * 12 + now.month - from.month;
    const soon = months > 0 && months % 12 === 0;
    return { over: Math.max(0, soon ? months / 12 - 1 : Math.floor(months / 12)), soon, months };
}

/* What each rule answers: { rate } in percent or { fee } in euros, with the reason. free: there is nothing to file either. */
const by = (rate, why, more = {}) => ({ rate, why, ...more });
const fixed = (fee, why, more = {}) => ({ fee, why, ...more });
const zero = t("It has the 0 emissions label.", "Lleva la etiqueta 0 emisiones.");
const strong = t("It has more than 15 fiscal horsepower.", "Tiene más de 15 caballos fiscales.");
const old = (years) => t(`It is over ${years} years old: a fixed amount that depends on the engine size.`, `Tiene más de ${years} años: cuota fija según la cilindrada.`);
const usual = t("It is the general rate for a used vehicle.", "Es el tipo general para un vehículo usado.");
const MONTH = t("one month", "un mes");
const TWO = t("two months", "dos meses");
const WORKING = t("30 working days", "30 días hábiles");
const law = (id) => `https://www.boe.es/buscar/act.php?id=${id}`;
const isStrong = (vehicle) => vehicle.kind === "car" && vehicle.fiscal > 15;
const upTo = (cc, list) => list.find(([limit]) => cc <= limit)?.[1];

// line: what the page says about each one. term: how long there is to pay; own: false when the region sets no term of its own and the national one stands.
export const REGIONS = [
    {
        id: "andalucia", name: t("Andalusia", "Andalucía"), main: 4, zero: 1, term: TWO, law: ["Ley 5/2021, arts. 46 y 47", law("BOE-A-2021-17915")],
        line: t("8% above 15 fiscal horsepower. 1% with the 0 emissions label.", "8 % con más de 15 caballos fiscales. 1 % con etiqueta 0 emisiones."),
        rule: (vehicle) => (vehicle.label === "0" && vehicle.kind !== "camper" ? by(1, zero) : isStrong(vehicle) ? by(8, strong) : by(4, usual))
    },
    {
        id: "aragon", name: t("Aragon", "Aragón"), main: 4, term: MONTH, law: ["Decreto Legislativo 1/2005, art. 121-6", law("BOA-d-2005-90006")],
        line: t("Over 10 years old and up to 2,000 cc: €0, €20 or €30.", "Con más de 10 años y hasta 2000 cc: 0, 20 o 30 €."),
        rule: (vehicle) => { const fee = vehicle.over >= 10 && vehicle.cc ? upTo(vehicle.cc, [[1000, 0], [1500, 20], [2000, 30]]) : undefined; return fee === undefined ? by(4, usual) : fixed(fee, old(10)); }
    },
    {
        id: "asturias", name: "Asturias", main: 4, term: WORKING, own: false, law: ["Decreto Legislativo 2/2014, art. 32", law("BOE-A-2015-945")],
        line: t("8% above 15 fiscal horsepower, electric cars included.", "8 % con más de 15 caballos fiscales, también los eléctricos."),
        rule: (vehicle) => (isStrong(vehicle) ? by(8, strong) : by(4, usual))
    },
    {
        id: "baleares", name: t("Balearic Islands", "Illes Balears"), main: 4, zero: 0, term: MONTH, law: ["Decreto Legislativo 1/2014, art. 14", law("BOE-A-2014-6925")],
        line: t("8% above 15 fiscal horsepower. 0% with the 0 label and 2% with the ECO one. Mopeds, nothing.", "8 % con más de 15 caballos fiscales. 0 % con etiqueta 0 y 2 % con la ECO. Ciclomotores, nada."),
        rule: (vehicle) => (moped(vehicle) ? by(0, t("Mopeds do not pay.", "Los ciclomotores no pagan."), { free: true }) : vehicle.label === "0" ? by(0, zero) : vehicle.label === "eco" ? by(2, t("It has the ECO label.", "Lleva la etiqueta ECO."), isStrong(vehicle) ? { note: t("The law also asks for 8% above 15 fiscal horsepower, and does not say which one comes first. Ask the tax agency of the islands.", "La ley pide también un 8 % con más de 15 caballos fiscales y no dice cuál va antes. Pregúntalo en la ATIB.") } : {}) : isStrong(vehicle) ? by(8, strong) : by(4, usual))
    },
    {
        id: "canarias", name: t("Canary Islands", "Canarias"), main: 5.5, term: MONTH, law: ["Decreto Legislativo 1/2009, arts. 31 y 38 ter", law("BOC-j-2009-90008")],
        line: t("Cars over 10 years old and up to 2,000 cc: €40, €70 or €115.", "Coches de más de 10 años y hasta 2000 cc: 40, 70 o 115 €."),
        rule: (vehicle) => { const fee = vehicle.kind === "car" && vehicle.over >= 10 && vehicle.cc ? upTo(vehicle.cc, [[1000, 40], [1500, 70], [2000, 115]]) : undefined; return fee === undefined ? by(5.5, usual) : fixed(fee, old(10)); }
    },
    {
        id: "cantabria", name: "Cantabria", main: 6, term: WORKING, law: ["Decreto Legislativo 62/2008, art. 11", law("BOCT-c-2008-90028")],
        line: t("Cars over 10 years old and under 2,000 cc: €45, €60 or €90. Motorcycles in their first year, a fixed amount too.", "Coches de más de 10 años y menos de 2000 cc: 45, 60 o 90 €. Motos en su primer año, también cuota fija."),
        rule: (vehicle) => {
            const note = t("The law calls it a minimum amount. If 6% of the value comes to more, ask before you pay.", "La ley la llama cuota mínima. Si el 6 % del valor sale más alto, pregunta antes de pagar.");
            if (vehicle.kind === "bike" && vehicle.over < 1) return fixed((vehicle.electric ? CANTABRIA_E_BIKES : CANTABRIA_BIKES)[rung(vehicle)], t("It is a motorcycle in its first year: a fixed amount.", "Es una moto en su primer año: cuota fija."), { note });
            const fee = vehicle.kind === "car" && vehicle.over >= 10 && vehicle.cc ? upTo(vehicle.cc, [[999, 45], [1499, 60], [1999, 90]]) : undefined;
            return fee === undefined ? by(6, usual) : fixed(fee, old(10), { note });
        }
    },
    { id: "castilla-la-mancha", name: "Castilla-La Mancha", main: 6, term: MONTH, law: ["Ley 8/2013, art. 20", law("BOE-A-2014-1368")], line: t("The same for every vehicle.", "Lo mismo para todos los vehículos."), rule: () => by(6, usual) },
    {
        id: "castilla-y-leon", name: t("Castile and León", "Castilla y León"), main: 5, term: WORKING, own: false, law: ["Decreto Legislativo 1/2013, arts. 24 y 25", law("BOCL-h-2013-90254")],
        line: t("8% above 15 fiscal horsepower, electric cars included.", "8 % con más de 15 caballos fiscales, también los eléctricos."),
        rule: (vehicle) => (isStrong(vehicle) ? by(8, strong) : by(5, usual))
    },
    {
        id: "cataluna", name: t("Catalonia", "Cataluña"), main: 5, zero: 0, term: MONTH, law: ["Código tributario, arts. 641-1 y 683-6", law("BOE-A-2024-6951")],
        line: t("Ten years old or more, nothing to file or pay if it was worth under €40,000 new. 0% with the 0 emissions label.", "Con diez años o más no se presenta ni se paga, si de nuevo valía menos de 40.000 €. 0 % con etiqueta 0 emisiones."),
        rule: (vehicle) => (moped(vehicle) ? by(0, t("Mopeds have nothing to file.", "Los ciclomotores no tienen que presentar nada."), { free: true }) : vehicle.over >= 10 && vehicle.fresh < 40000 ? by(0, t("It is ten years old or more, and new it was worth under €40,000 in the table.", "Tiene diez años o más y en la tabla, de nuevo, vale menos de 40.000 €."), { free: true }) : vehicle.label === "0" ? by(0, zero) : by(5, usual))
    },
    {
        id: "ceuta-melilla", name: t("Ceuta and Melilla", "Ceuta y Melilla"), main: 2, term: WORKING, own: false, law: ["Real Decreto Legislativo 1/1993, arts. 11 y 57 bis", law("BOE-A-1993-25359")],
        line: t("The national 4%, halved for people who live there.", "El 4 % estatal, a la mitad para quien vive allí."),
        rule: () => by(2, t("It is the national 4% with the 50% discount for residents.", "Es el 4 % estatal con la bonificación del 50 % para residentes."))
    },
    {
        id: "comunitat-valenciana", name: t("Valencian Community", "Comunitat Valenciana"), main: 6, term: MONTH, law: ["Ley 13/1997, art. 13.Tres", law("BOE-A-1998-8202")],
        line: t("Over 5 years old and under €20,000: from €10 to €280. 8% from €20,000, or up to 5 years old and over 2,000 cc. Electric, always 6%.", "Con más de 5 años y menos de 20.000 €: de 10 a 280 €. 8 % desde 20.000 €, o hasta 5 años y más de 2000 cc. Eléctricos, siempre 6 %."),
        rule: (vehicle) => {
            if (vehicle.kind === "camper") return by(6, usual);
            if (vehicle.electric) return by(6, t("It is electric: 6% whatever its age and value.", "Es eléctrico: 6 % tenga la edad y el valor que tenga."));
            if (vehicle.base >= 20000) return vehicle.hybrid && vehicle.cc < 2000 ? by(6, t("It is a hybrid under 2,000 cc.", "Es un híbrido de menos de 2000 cc.")) : by(8, t("It is worth €20,000 or more.", "Vale 20.000 € o más."));
            if (vehicle.over < 5) return vehicle.cc > 2000 ? by(8, t("It is up to five years old and over 2,000 cc.", "Tiene hasta cinco años y más de 2000 cc.")) : by(6, usual);
            const past = vehicle.over >= 12;
            const fee = vehicle.kind === "bike" ? upTo(vehicle.cc, past ? [[250, 10], [550, 20], [750, 35], [Infinity, 55]] : [[250, 30], [550, 60], [750, 90], [Infinity, 140]]) : upTo(vehicle.cc, past ? [[1500, 40], [2000, 60], [Infinity, 140]] : [[1500, 120], [2000, 180], [Infinity, 280]]);
            return fixed(fee, past ? t("It is over 12 years old and worth under €20,000: a fixed amount.", "Tiene más de 12 años y vale menos de 20.000 €: cuota fija.") : t("It is over 5 years old and worth under €20,000: a fixed amount.", "Tiene más de 5 años y vale menos de 20.000 €: cuota fija."));
        }
    },
    { id: "extremadura", name: "Extremadura", main: 6, term: MONTH, law: ["Decreto Legislativo 1/2018, art. 38", law("BOE-A-2018-8159")], line: t("The same for private buyers of any vehicle.", "Lo mismo para cualquier vehículo que compre un particular."), rule: () => by(6, usual) },
    {
        id: "galicia", name: "Galicia", main: 3, zero: 0, term: WORKING, own: false, law: ["Decreto Legislativo 1/2011, art. 14.Seis", law("BOE-A-2011-18161")],
        line: t("Cars of 15 years or more and under 1,600 cc: €22 or €38. 0% with the 0 emissions label.", "Coches de 15 años o más y menos de 1600 cc: 22 o 38 €. 0 % con etiqueta 0 emisiones."),
        rule: (vehicle) => { if (vehicle.label === "0") return by(0, zero); const fee = vehicle.kind === "car" && vehicle.over >= 15 && vehicle.cc ? upTo(vehicle.cc, [[1199, 22], [1599, 38]]) : undefined; return fee === undefined ? by(3, usual) : fixed(fee, t("It is 15 years old or more: a fixed amount that depends on the engine size.", "Tiene 15 años o más: cuota fija según la cilindrada.")); }
    },
    { id: "madrid", name: "Madrid", main: 4, term: WORKING, own: false, law: ["Real Decreto Legislativo 1/1993, art. 11", law("BOE-A-1993-25359")], line: t("The national rate, the same for every vehicle.", "El tipo estatal, igual para todos los vehículos."), rule: () => by(4, usual) },
    {
        id: "murcia", name: t("Murcia", "Región de Murcia"), main: 4, term: WORKING, own: false, law: ["Decreto Legislativo 1/2010, art. 6.10", law("BOE-A-2011-10542")],
        line: t("Over 12 years old: €0, €30, €50 or €75.", "Con más de 12 años: 0, 30, 50 o 75 €."),
        rule: (vehicle) => { if (vehicle.over < 12 || !vehicle.cc) return by(4, usual); const fee = upTo(vehicle.cc, [[1000, 0], [1500, 30], [2000, 50], [Infinity, 75]]); return fixed(fee, old(12), fee ? {} : { free: true }); }
    },
    {
        id: "navarra", name: t("Navarre", "Navarra"), main: 4, term: TWO, foral: true, law: [t("Used vehicles, Government of Navarre", "Vehículos usados, Gobierno de Navarra"), "https://www.navarra.es/es/tramites/on/-/line/valoracion-de-vehiculos-usados"],
        line: t("Own tables. Mopeds are exempt, and so are cars and motorcycles of ten years or more that are not worth over €40,000.", "Tiene sus propias tablas. Exentos los ciclomotores, y los coches y motos de diez años o más que no pasen de 40.000 €."),
        rule: (vehicle) => (moped(vehicle) ? by(0, t("Mopeds are exempt.", "Los ciclomotores están exentos."), { free: true }) : vehicle.kind !== "camper" && vehicle.over >= 10 && vehicle.fresh <= 40000 ? by(0, t("It is ten years old or more, and not worth over €40,000.", "Tiene diez años o más y no pasa de 40.000 €."), { free: true }) : by(4, usual))
    },
    {
        id: "pais-vasco", name: t("Basque Country", "País Vasco"), main: null, foral: true, law: [t("Tax office of Álava", "Hacienda de Álava"), "https://web.araba.eus/es/hacienda/transmisiones-y-actos-juridicos-documentados"],
        more: [["Bizkaia", "https://www.bizkaia.eus/es/web/educacion-tributaria/impuesto-sobre-transmisiones-patrimoniales-y-actos-juridicos-documentados-itp/ajd-"], ["Gipuzkoa", "https://www.gipuzkoa.eus/es/web/ogasuna"]],
        line: t("Álava, Bizkaia and Gipuzkoa have their own tables and rules, so we give no figure.", "Álava, Bizkaia y Gipuzkoa tienen tablas y normas propias: no damos cifra."),
        rule: () => null
    },
    { id: "la-rioja", name: "La Rioja", main: 4, term: WORKING, own: false, law: ["Ley 10/2017, art. 44", law("BOE-A-2017-13750")], line: t("The same for every vehicle.", "Lo mismo para todos los vehículos."), rule: () => by(4, usual) }
].map((region) => ({ ...region, line: hard(region.line) })).sort((a, b) => a.name.localeCompare(b.name, t("en", "es")));

// The whole sum. vehicle: kind (car, bike or camper), fresh (its price in the table), over (years gone), cc, kw, fiscal, electric, hybrid, label ("0", "eco" or ""), hired (taxi, driving school or rental) and paid (what is paid for it, if known).
export function official(vehicle) {
    const left = share(vehicle.kind, vehicle.over);
    return { left, value: Math.round((vehicle.fresh * left * (vehicle.hired ? 0.7 : 1))) / 100 };
}
export function tax(region, vehicle) {
    const { left, value } = official(vehicle);
    const base = Math.max(value, vehicle.paid || 0);
    const rule = region.rule({ ...vehicle, base });
    if (!rule) return { left, value, base, rule: null, due: null };
    return { left, value, base, rule: { ...rule, why: hard(rule.why), note: rule.note && hard(rule.note) }, due: rule.fee === undefined ? Math.round(base * rule.rate) / 100 : rule.fee };
}

/* ---------- What the page shows, written the same way by the build and by the calculator ---------- */

// With cents only when there are any: it is the figure that goes on the form.
export const money = (value) => (Math.abs(value - Math.round(value)) < 0.005 ? euros(value) : es ? `${number(value, 2)}\u00a0€` : `€${number(value, 2)}`);
export const percent = (value) => (es ? `${number(value)}\u00a0%` : `${number(value)}%`);
// The same vehicle in every region, from the least to the most. mine: the one that goes in green, the reader's own.
export function everywhere(vehicle, mine) {
    const list = REGIONS.map((region) => ({ region, sum: tax(region, vehicle) })).filter(({ sum }) => sum.due !== null).sort((a, b) => a.sum.due - b.sum.due || a.region.name.localeCompare(b.region.name));
    const most = Math.max(1, list[list.length - 1].sum.due);
    return `<ul>${list.map(({ region, sum }) => `<li${region.id === mine ? ' class="is-best"' : ""}><span>${region.name}${region.id === "navarra" ? " *" : ""}</span><div class="bar__track"><div class="bar__fill" style="--v:${(sum.due / most).toFixed(4)}"></div><b>${euros(sum.due)} <small>${sum.rule.fee === undefined ? percent(sum.rule.rate) : t("fixed", "cuota fija")}</small></b></div></li>`).join("")}</ul>`;
}
// A short name for a version of the table, for the address and for the list of the ones with an odd price.
export const print = (version) => { let sum = 7; for (const letter of version.join("|")) sum = (sum * 31 + letter.charCodeAt(0)) >>> 0; return sum.toString(36); };
