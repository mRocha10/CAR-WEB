// Reads content/ and data/ and turns them into the cars and brands every page is built from.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readSpecs, metric } from "../js/specs.js";
import { SHAPE, FROM_IMAGE, styles } from "./shapes.mjs";
import { photoOf, cutOf, carUrl, esc } from "./parts.mjs";
import { es, t, worth } from "../js/lang.js";
import { inSpanish } from "./spec-es.mjs";
import { SHADES } from "../js/colors.js";
import { SURFACES } from "../js/finish.js";

export { carUrl };

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
export const json = (file) => JSON.parse(read(file));
export function write(file, text) {
    const target = path.join(root, file);
    // Files that would not change are left alone, and Windows sometimes holds one for a moment, so writing is tried again.
    if (fs.existsSync(target) && fs.readFileSync(target, "utf8") === text) return;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    for (let attempt = 0; ; attempt += 1) {
        try { return fs.writeFileSync(target, text); } catch (error) { if (attempt === 80) throw error; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); }
    }
}
export const slugify = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const raw = json("data/car-data.json");
// The Spanish texts live in content/es/ and only hold words. What is the same in both languages (which cars, which links) comes from the English file.
export const spanish = (file) => (es ? json(`content/es/${file}`) : null);
function brandTexts() {
    const texts = json("content/brands.json");
    if (!es) return texts;
    const said = spanish("brands.json");
    return Object.fromEntries(Object.entries(texts).map(([slug, text]) => {
        const own = said[slug];
        if (!own) throw new Error(`${slug}: no Spanish text`);
        ["yes", "no", "know", "faq", "links"].forEach((part) => { if (own[part].length !== text[part].length) throw new Error(`${slug}: ${part} has ${own[part].length} entries in Spanish and ${text[part].length} in English`); });
        return [slug, { ...text, ...own, links: text.links.map(([place], index) => [place, own.links[index]]) }];
    }));
}
export const content = { brands: brandTexts(), types: spanish("types.json") || json("content/types.json"), components: spanish("components.json") || json("content/components.json") };
export const credits = json("content/photos.json");
export const pictures = json("content/pictures.json");
// The 3D models, shown in Sketchfab's viewer: who published each one, and where its car stands, how big it is and which way it looks.
// The ones of motorcycles and e-scooters are apart: content/ride-models.json.
const rideModels = json("content/ride-models.json");
export const models = { ...json("content/models.json"), ...rideModels };
export const studio = json("content/studio.json");
// The photos that stand on the platform, for what has no 3D model (js/relief.js): where each one was taken from, in meters from the ground under the middle of the vehicle, and where the edges of its picture are.
export const reliefs = json("content/reliefs.json");
// The pictures without a background, by the name of their file.
const cuts = new Set(fs.readdirSync(path.join(root, "images/studio")));
export const isCut = (id) => cuts.has(`${id.replace(".", "-")}-l.webp`);
if (es) {
    const { shows, alt } = spanish("photos.json");
    Object.entries(credits).filter(([, credit]) => credit.shows).forEach(([id, credit]) => { if (!shows[id]) throw new Error(`${id}: no Spanish note for its photo`); credit.shows = shows[id]; });
    const said = spanish("models.json");
    Object.values(rideModels).forEach((model) => { if (model.shows) [, model.shows] = model.shows; });
    Object.entries(models).filter(([id, model]) => model.shows && !rideModels[id]).forEach(([id, model]) => { if (!said[id]) throw new Error(`${id}: no Spanish note for its 3D model`); model.shows = said[id]; });
    Object.entries(pictures).forEach(([name, credit]) => { if (!alt[name]) throw new Error(`${name}: no Spanish alt text`); credit.alt = alt[name]; });
} else Object.values(rideModels).forEach((model) => { if (model.shows) [model.shows] = model.shows; });
// Brands with no dealers in the United States. Their dollar prices are conversions. A car of another brand that is not sold there says it itself, with "abroad" in its data.
const ABROAD = new Set(["alpine", "byd", "citroen", "cupra", "geely", "great-wall", "nio", "peugeot", "renault", "saic", "seat", "skoda", "suzuki", "xpeng"]);
// Where each brand was founded, for the list of brands and its menu.
export const LANDS = { japan: t("Japan", "Japón"), germany: t("Germany", "Alemania"), usa: t("United States", "Estados Unidos"), italy: t("Italy", "Italia"), uk: t("United Kingdom", "Reino Unido"), france: t("France", "Francia"), spain: t("Spain", "España"), korea: t("South Korea", "Corea del Sur"), sweden: t("Sweden", "Suecia"), china: "China", czechia: t("Czechia", "Chequia") };
const LAND = Object.fromEntries(Object.entries({
    japan: "acura honda lexus mazda mitsubishi nissan subaru suzuki toyota", germany: "audi bmw mercedes porsche volkswagen", usa: "cadillac chevrolet dodge ford jeep tesla", italy: "alfa-romeo ferrari fiat lamborghini maserati pagani",
    uk: "aston-martin bentley jaguar land-rover lotus mclaren mini rolls-royce", france: "alpine bugatti citroen peugeot renault", spain: "cupra seat", korea: "genesis hyundai kia", sweden: "koenigsegg polestar volvo", china: "byd geely great-wall nio saic xpeng", czechia: "skoda"
}).flatMap(([land, slugs]) => slugs.split(" ").map((slug) => [slug, land])));
export const brands = Object.entries(content.brands).map(([slug, text]) => ({ slug, key: slug.replace(/-/g, ""), name: text.name, land: LAND[slug], text }));
brands.forEach((brand) => { if (!brand.land) throw new Error(`${brand.slug}: no country in LAND`); });

// What each car costs in Spain, for the Spanish pages: the mean value of the Treasury for one that is less than a year old, taxes included, with the version it belongs to.
// They come from the order for the new year ("from"). The ones with a "year" keep the value of the order before it, because in the new table their version has no row of its own: it is lumped with dearer ones. "row" is the name each one has in its table.
// "other" marks the ones whose version there has another engine than the one of our figures: how much more or less power, or only that it is another.
export const spain = json("content/spain-prices.json");
// What kind of car each one is, who it suits and who it does not: written by hand, one pair [English, Spanish] per sentence.
const notes = json("content/car-notes.json");
const written = (id) => {
    const own = notes[id];
    if (!own || own.yes.length < 2 || own.no.length < 2) throw new Error(`${id}: its texts are missing in content/car-notes.json`);
    const say = ([english, spanish]) => t(english, spanish);
    return { say: say(own.say), yes: own.yes.map(say), no: own.no.map(say) };
};
export const cars = brands.flatMap((brand) => {
    const entry = raw[brand.key];
    if (!entry) throw new Error(`No data for ${brand.slug}`);
    return entry.models.map(({ id, name }) => {
        const spec = entry.specs[id];
        const { engine } = spec;
        const ev = (/electric/i.test(engine) && !/hybrid|V6/i.test(engine)) || /range|mpge/i.test(spec.mpg);
        const car = {
            id: `${brand.key}.${id}`, b: brand.key, m: id, slug: brand.slug, page: `${brand.slug}/${slugify(name)}`, brand: brand.name, model: name, name: name.startsWith(brand.name) ? name : `${brand.name} ${name}`,
            engine, gearbox: spec.transmission, assist: spec.driverAssist, warranty: spec.warranty, version: spec.version, tank: /([\d.]+) kWh/.test(spec.fuelTank) ? spec.fuelTank.replace(/.*?([\d.]+) kWh.*/, "$1 kWh battery") : /gal/i.test(spec.fuelTank) ? spec.fuelTank : null, economy: spec.mpg,
            ev, fuel: ev ? "electric" : /(?<!mild-)hybrid|electric motor/i.test(engine) ? "hybrid" : /diesel/i.test(engine) ? "diesel" : "gas",
            abroad: Boolean(spec.abroad) || ABROAD.has(brand.slug), shape: SHAPE[id] || FROM_IMAGE[spec.image.split("/").pop()], ...readSpecs(spec)
        };
        if (car.range !== null && !car.test) throw new Error(`${car.id}: the range does not say its test (EPA, WLTP or CLTC)`);
        car.styles = styles(car);
        if (es) inSpanish(car);
        const here = spain.cars[car.id];
        if (es && here) { car.eur = here.eur; if (here.year) car.eurYear = here.year; }
        if (models[car.id]) car.turn = 1;
        else if (reliefs[car.id]) car.relief = 1;
        if (studio[car.id] === null) car.front = 1; // its picture for the lists is its photo cut out, so there is none from the side
        // Only the build needs these, so they stay out of data/cars.json.
        Object.defineProperty(car, "notes", { value: { model: name, sources: (spec.source || "").split(/\s+/).filter(Boolean), converted: spec.converted, sprint: spec.sprint, spain: here, text: written(`${brand.key}.${id}`) } });
        return car;
    });
});
Object.keys(spain.cars).forEach((id) => { if (!cars.some((car) => car.id === id)) throw new Error(`${id}: in content/spain-prices.json, but not among the cars`); });
export const byId = Object.fromEntries(cars.map((car) => [car.id, car]));
if (new Set(cars.map((car) => car.page)).size !== cars.length) throw new Error("Two cars share a page address");
export const car = (id) => { if (!byId[id]) throw new Error(`No car ${id}`); return byId[id]; };

// Every car has a photo in four sizes and someone to credit for it. The build stops if either is missing.
export const LICENCE = {
    Unsplash: "https://unsplash.com/license", CC0: "https://creativecommons.org/publicdomain/zero/1.0/", "Public domain": "https://creativecommons.org/publicdomain/mark/1.0/", "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
    "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/", "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
    "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0/", "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
    "CC BY-SA 3.0 de": "https://creativecommons.org/licenses/by-sa/3.0/de/", "CC BY-SA 2.0 de": "https://creativecommons.org/licenses/by-sa/2.0/de/", "CC BY-SA 2.0 fr": "https://creativecommons.org/licenses/by-sa/2.0/fr/", "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/"
};
for (const entry of cars) {
    const credit = credits[entry.id];
    if (!credit?.by || !credit.page || !LICENCE[credit.licence]) throw new Error(`${entry.id}: photo without a complete credit in content/photos.json`);
    ["wide", "tall", "card", "thumb"].forEach((size) => { if (!fs.existsSync(path.join(root, photoOf(entry, size)))) throw new Error(`${entry.id}: no ${photoOf(entry, size)}`); });
}
// And a picture without its background, from the two sides, for the lists. The ones with a 3D model are also seen from the side: content/studio.json says where the car is in that picture, or null if there is none.
for (const entry of cars) {
    ["l", "r", ...(entry.turn && !entry.front ? ["s"] : [])].forEach((pose) => [false, true].forEach((small) => { if (!fs.existsSync(path.join(root, cutOf(entry, pose, small)))) throw new Error(`${entry.id}: no ${cutOf(entry, pose, small)}`); }));
}
const unplaced = Object.keys(models).filter((id) => studio[id] !== null && studio[id]?.length !== 4);
if (unplaced.length && !es) console.warn(`content/studio.json does not say where the car is in ${unplaced.length} pictures: ${unplaced.slice(0, 3).join(", ")}...`);
for (const [id, model] of Object.entries(models)) {
    if (!rideModels[id]) car(id);
    if (!/^[0-9a-f]{32}$/.test(model.uid) || !model.by || !["by", "by-sa"].includes(model.licence) || !(model.mb > 0) || model.at?.length !== 3 || !(model.long > 0) || !(model.wide > 0) || !(model.high > 0) || typeof model.nose !== "number") throw new Error(`${id}: 3D model without all its data in content/models.json`);
    // body: the pieces that carry the paint, and the color they came with, or the one of ours they start with.
    const { body } = model;
    if (body && (!body.is?.length || !(/^#[0-9a-f]{6}$/.test(body.own) || SHADES[body.start]) || body.only?.some((key) => !SHADES[key]))) throw new Error(`${id}: bodywork without its pieces or its color in content/models.json`);
    // look: "own" if the model keeps its author's finish and light, or what a piece is when its name does not say it.
    if (model.look && model.look !== "own" && Object.values(model.look).some((kind) => !SURFACES.includes(kind))) throw new Error(`${id}: piece of an unknown kind in content/models.json`);
}
// The same rule for the photos of the guides and the components.
for (const [name, { alt, by, licence, page: href }] of Object.entries(pictures)) {
    if (!alt || !by || !href || !LICENCE[licence]) throw new Error(`${name}: photo without a complete credit in content/pictures.json`);
    ["1560", "1216", "640"].forEach((size) => { if (!fs.existsSync(path.join(root, `images/photos/${name}-${size}.webp`))) throw new Error(`No images/photos/${name}-${size}.webp`); });
}
export const picture = (name) => { if (!pictures[name]) throw new Error(`No photo ${name} in content/pictures.json`); return pictures[name]; };
// What the photo shows, for readers who cannot see it, and who took it.
export const pictured = (entry) => esc(credits[entry.id].shows || entry.name);
export const signed = ({ by, licence, page: href }) => `<a href="${esc(href)}" translate="no">${esc(by)}</a> (<a href="${LICENCE[licence]}">${licence === "Public domain" ? t("public domain", "dominio público") : licence}</a>)`;
export const source = (entry) => signed(credits[entry.id]);

// In Spanish, a list with prices in euros and in dollars says which one is the cheapest among the ones in euros.
export const sameMoney = (list) => (es && list.some((entry) => entry.eur) ? list.filter((entry) => entry.eur) : list);
export const pick = (key, list) => {
    const value = key === "price" ? worth : (entry) => entry[key];
    const all = list.filter((entry) => value(entry) !== null);
    if (all.length < 2) return null;
    const known = key === "price" ? sameMoney(all) : all;
    return known.reduce((best, entry) => ((metric(key).better === "low" ? value(entry) < value(best) : value(entry) > value(best)) ? entry : best));
};

// Pairs with a page of their own: the rival each brand page names, and the ones people ask about most.
const named = (name, brand) => {
    const [slug, model] = name.includes("/") ? name.split("/") : [brand.slug, name];
    const found = cars.find((entry) => entry.slug === slug && entry.notes.model === model);
    if (!found) throw new Error(`${brand.slug}: no model called "${name}"`);
    return found;
};
export const modelOf = named;
const samples = json("content/pairs.json").map((pair) => pair.map(car));
const key = (list) => list.map((entry) => entry.id).sort().join("+");
export const pairs = [...samples, ...brands.map((brand) => brand.text.versus.map((name) => named(name, brand)))].filter((pair, index, all) => all.findIndex((other) => key(other) === key(pair)) === index);
const pairAddress = new Map(pairs.map((pair) => [key(pair), `/compare/${pair.map((entry) => entry.page.replace("/", "-")).join("-vs-")}/`]));
export const pairUrl = (pair) => pairAddress.get(key(pair));
// The motorcycles add theirs (tools/rides.mjs).
export const giveAddress = (pair) => { const address = `/compare/${pair.map((entry) => entry.page.replace("/", "-")).join("-vs-")}/`; if (pairAddress.has(key(pair))) throw new Error(`Twice the same comparison: ${key(pair)}`); pairAddress.set(key(pair), address); };
// The twelve the comparison page offers to start with. In Spanish, more of the cars sold in Spain and Latin America; every one has its own page.
export const starters = es ? [["seat.leon", "skoda.octavia"], ["peugeot.208", "renault.clio"], ["renault.captur", "peugeot.2008"], ["volkswagen.golf", "mazda.mazda3"], ["toyota.rav4", "honda.crv"], ["hyundai.tucson", "kia.sportage"], ["tesla.model_3", "bmw.i4"], ["byd.seal", "tesla.model_3"], ["audi.a4", "mercedes.c_class"], ["bmw.x5", "mercedes.gle"], ["porsche.911", "chevrolet.corvette"], ["ford.mustang", "chevrolet.camaro"]].map((pair) => pair.map(car)) : samples.slice(0, 12);
if (starters.some((pair) => !pairUrl(pair))) throw new Error("A starting comparison has no page of its own");
// A pair with its own page links there. Anything else opens the comparison tool.
export const compareUrl = (list) => pairUrl(list) || `/compare/?${list.map((entry, i) => `c${i + 1}b=${entry.b}&amp;c${i + 1}m=${entry.m}`).join("&amp;")}`;
