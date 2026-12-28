// Reads the motorcycles: data/ride-data.json (metric, as their makers publish it), content/rides.json, content/ride-brands.json, content/ride-types.json and content/ride-photos.json.
// Every text of these files carries its two languages side by side, [English, Spanish]. The figures become the same ones the cars have, so the comparison can put a motorcycle next to a car.
import fs from "node:fs";
import path from "node:path";
import { es, t, number, RATE } from "../js/lang.js";
import { photoOf, esc } from "./parts.mjs";
import { json, root, LANDS, LICENCE, signed, cars, models, reliefs, isCut } from "./data.mjs";
import { slugify, giveAddress } from "./data.mjs";

export const say = (pair) => t(pair[0], pair[1]);
export const lands = { ...LANDS, india: "India", austria: "Austria", taiwan: t("Taiwan", "Taiwán"), ukraine: t("Ukraine", "Ucrania"), zealand: t("New Zealand", "Nueva Zelanda") };
const raw = json("data/ride-data.json");
const words = json("content/rides.json");
const photos = json("content/ride-photos.json");
const brandText = json("content/ride-brands.json");
const typeText = json("content/ride-types.json");

const inch = (mm) => (mm ? mm / 25.4 : null);

const LAYOUT = {
    "1": ["single-cylinder", "Un cilindro"], "2 line": ["parallel-twin", "Dos cilindros en línea"], "2 v": ["V-twin", "Dos cilindros en V"], "2 boxer": ["boxer twin", "Bóxer de dos cilindros"], "3 line": ["inline triple", "Tres cilindros en línea"],
    "4 line": ["inline-four", "Cuatro cilindros en línea"], "4 v": ["V4", "Cuatro cilindros en V"], "6 boxer": ["flat-six", "Bóxer de seis cilindros"], "4 boxer": ["flat-four", "Bóxer de cuatro cilindros"], "4 square": ["square four", "Cuatro cilindros en cuadro"], "1 wankel": ["rotary (Wankel)", "Rotativo (Wankel)"], "5 radial": ["five-cylinder radial", "Cinco cilindros en estrella"], "6 line": ["inline-six", "Seis cilindros en línea"]
};
const FINAL = { chain: ["chain", "cadena"], belt: ["belt", "correa"], shaft: ["shaft", "cardán"] };
const COOL = { air: ["air-cooled", "por aire"], liquid: ["liquid-cooled", "líquida"], oil: ["air- and oil-cooled", "por aire y aceite"], "oil+liquid": ["liquid- and oil-cooled", "líquida y por aceite"] };
const BOOST = { turbo: ["turbocharged", "con turbo"], supercharged: ["supercharged", "con compresor"] };
function engine(ride) {
    if (ride.ev) return t("Electric motor", "Motor eléctrico");
    const layout = LAYOUT[ride.cyl === 1 && !ride.layout ? "1" : `${ride.cyl} ${ride.layout || "line"}`];
    if (!layout) throw new Error(`${ride.id}: no words for ${ride.cyl} cylinders, ${ride.layout}`);
    const cool = COOL[ride.cool];
    if (!cool) throw new Error(`${ride.id}: no words for its cooling, ${ride.cool}`);
    const boost = BOOST[ride.boost];
    return es
        ? `${layout[1]}${ride.cc ? ` de ${number(ride.cc)} cc` : ""}${ride.stroke === 2 ? " y dos tiempos" : ""}${boost ? ` ${boost[1]}` : ""}, refrigeración ${cool[1]}`
        : `${ride.cc ? `${number(ride.cc)} cc ` : ""}${boost ? `${boost[0]} ` : ""}${ride.stroke === 2 ? "two-stroke " : ""}${layout[0]}, ${cool[0]}`;
}
// What the number of gears does not tell.
const SPECIAL = { "megola.sport": ["No gearbox or clutch", "Sin cambio ni embrague"], "honda.c70": ["3-speed semi-automatic, no clutch lever", "Semiautomático de 3 marchas, sin maneta de embrague"], "harley.xr750": ["4-speed", "4 marchas"], "velosolex.3800": ["No gears: a roller on the front wheel", "Sin marchas: un rodillo sobre la rueda delantera"], "honda.xadv": ["6-speed automatic (DCT)", "Automático de 6 marchas (DCT)"], "honda.supercub": ["4-speed semi-automatic, no clutch lever", "Semiautomático de 4 marchas, sin maneta de embrague"] };
function gearbox(ride) {
    const final = FINAL[ride.final] ? t(`, ${FINAL[ride.final][0]} drive`, `, transmisión por ${FINAL[ride.final][1]}`) : "";
    // Of an old motorcycle whose gears nobody tells, only the final drive is known.
    if (ride.years && !ride.gears && !ride.ev && !SPECIAL[ride.id] && !(ride.shape === "scooter" || ride.final === "belt")) return FINAL[ride.final] ? t(`${FINAL[ride.final][0][0].toUpperCase()}${FINAL[ride.final][0].slice(1)} drive`, `Transmisión por ${FINAL[ride.final][1]}`) : null;
    const box = SPECIAL[ride.id] ? say(SPECIAL[ride.id]) : ride.ev ? t("No gears", "Sin marchas") : ride.gears ? t(`${ride.gears}-speed`, ride.gears === 1 ? "Una marcha" : `${ride.gears} marchas`) : t("Automatic (CVT)", "Automático (CVT)");
    return box + final;
}

export const rides = raw.map((ride) => {
    const [b, m] = ride.id.split(".");
    const slug = slugify(ride.brand);
    const own = words[ride.id];
    const credit = photos[ride.id];
    if (!own) throw new Error(`${ride.id}: no text in content/rides.json`);
    if (!credit?.by || !credit.page || !LICENCE[credit.licence]) throw new Error(`${ride.id}: photo without a complete credit in content/ride-photos.json`);
    const [L, W, H] = ride.size || [];
    const price = ride.usd || (ride.eur ? ride.eur * RATE : null);
    const entry = {
        kind: "bike", id: ride.id, b, m, slug, page: `${slug}/${slugify(ride.model)}`, brand: ride.brand, model: ride.model, name: ride.model.startsWith(ride.brand) ? ride.model : `${ride.brand} ${ride.model}`,
        engine: engine(ride), gearbox: gearbox(ride), assist: null, warranty: null, version: ride.version, licence: ride.licence, limited: ride.limited,
        ...(ride.years && { years: ride.years }), ev: Boolean(ride.ev), fuel: ride.ev ? "electric" : "gas", abroad: !ride.usd, shape: ride.shape, styles: ride.styles, cc: ride.cc || null,
        price: price && Math.round(price), eur: ride.eur || null, hp: ride.kw ? +(ride.kw / 0.7457).toFixed(1) : null, torque: ride.nm ? +(ride.nm / 1.35582).toFixed(1) : null, sec: null, top: ride.top ? ride.top / 1.609344 : null,
        lbs: ride.kg ? ride.kg / 0.453592 : null, dry: ride.dry, cargo: null, cargo3: null, bed: false, mpg: ride.l100 ? +(235.2146 / ride.l100).toFixed(2) : null, mpge: null, range: ride.range ? ride.range / 1.609344 : null, test: ride.range ? ride.test || "WMTC" : null,
        kwh: ride.pack && ride.range ? +(ride.pack / ride.range * 160.9344).toFixed(2) : null, L: inch(L), W: inch(W), H: inch(H), seat: inch(ride.seat),
        tank: ride.pack ? t(`${number(ride.pack)} kWh battery`, `batería de ${number(ride.pack)} kWh`) : ride.tank ? t(`${number(ride.tank / 3.78541, 1)} gal`, `${number(ride.tank)} litros`) : null
    };
    if (models[entry.id]) entry.turn = 1;
    else if (reliefs[entry.id]) entry.relief = 1;
    if (isCut(entry.id)) entry.cut = 1;
    // Its photo without the street, looking the same way as it will on the platform.
    if (entry.cut && (models[entry.id] || reliefs[entry.id])) {
        entry.face = reliefs[entry.id]?.eye[1] < 0 ? "l" : "r";
        Object.defineProperty(entry, "alone", { value: `/images/studio/${entry.id.replace(".", "-")}-${entry.face}.webp` });
    }
    Object.defineProperty(entry, "notes", { value: { model: ride.model, sources: ride.sources, raw: ride, text: own, credit } });
    ["wide", "card", "thumb"].forEach((size) => { if (!fs.existsSync(path.join(root, photoOf(entry, size)))) throw new Error(`${entry.id}: no ${photoOf(entry, size)}`); });
    return entry;
});
const twice = rides.filter((ride) => cars.some((car) => car.id === ride.id));
if (twice.length) throw new Error(`${twice[0].id} is a car and a motorcycle`);
if (new Set(rides.map((ride) => ride.page)).size !== rides.length) throw new Error("Two motorcycles share an address");
// The ones in the shops today, and the ones no longer made. The second group has no price, so it stays out of the finder, the types and the rankings.
export const onSale = rides.filter((ride) => !ride.years);
export const retired = rides.filter((ride) => ride.years).sort((a, b) => a.years[0] - b.years[0] || a.name.localeCompare(b.name));
export const rideById = Object.fromEntries(rides.map((ride) => [ride.id, ride]));
export const ride = (id) => { if (!rideById[id]) throw new Error(`No motorcycle ${id}`); return rideById[id]; };

// The comparisons with a page of their own: two motorcycles and what is at stake between them.
export const ridePairs = json("content/ride-pairs.json").map(([one, two, ...words]) => ({ pair: [ride(one), ride(two)], text: say(words) }));
ridePairs.forEach(({ pair }) => giveAddress(pair));
// The ones a motorcycle appears in, seen from it.
export const facing = (entry) => ridePairs.filter(({ pair }) => pair.includes(entry)).map(({ pair }) => pair.find((other) => other !== entry));

// The money a page speaks of: in Spanish the list price in Spain, in English that price in dollars or the American one.
export const cost = (entry) => (es ? entry.eur : entry.price);
export const byPrice = (list) => [...list].sort((a, b) => (cost(a) ?? 1e9) - (cost(b) ?? 1e9));

// A brand has its own page when we list two motorcycles or more. The rest go straight to their model.
export const makers = Object.entries(brandText).map(([name, text]) => {
    const slug = slugify(name);
    const every = rides.filter((entry) => entry.slug === slug);
    const now = every.filter((entry) => !entry.years);
    const old = every.filter((entry) => entry.years).sort((a, b) => a.years[0] - b.years[0]);
    const list = [...now, ...old];
    if (!list.length) throw new Error(`content/ride-brands.json: no motorcycles of ${slug}`);
    if (!lands[text.land]) throw new Error(`${slug}: no country ${text.land}`);
    if (list.length > 1 && !text.say) throw new Error(`${slug}: two motorcycles and no text for its page`);
    return { slug, name: list[0].brand, land: text.land, since: text.since, until: text.until || null, text, list, now, old, url: list.length > 1 ? `/motorcycles/${slug}/` : `/motorcycles/${list[0].page}/` };
}).sort((a, b) => a.name.localeCompare(b.name));
rides.forEach((entry) => { if (!makers.some((maker) => maker.slug === entry.slug)) throw new Error(`${entry.slug}: not in content/ride-brands.json`); });

export const rideTypes = Object.entries(typeText).map(([slug, text]) => ({ slug, name: say(text.name), one: say(text.one), text, face: ride(text.face), list: onSale.filter((entry) => entry.styles.includes(slug)), url: `/motorcycles/types/${slug === "classic" ? "retro" : slug}/` }));
onSale.forEach((entry) => { if (!rideTypes.some((type) => type.slug === entry.shape)) throw new Error(`${entry.id}: no type ${entry.shape}`); });

export const ridePhoto = (entry) => esc(entry.notes.credit.shows ? say(entry.notes.credit.shows) : entry.name);
export const rideSource = (entry) => signed(entry.notes.credit);
export const rideCredits = photos;
