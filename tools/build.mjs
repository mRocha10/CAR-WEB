// Builds every page of the site from content/ and data/. Run: node tools/build.mjs
// It runs twice, once for each language: first in English and, at the end, itself again with SITE_LANG=es.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { metric, show, economy, economyLabel, headline, SPRINT } from "../js/specs.js";
import { results, seatText, big } from "../js/verdict.js";
import { credit } from "../js/credit.js";
import { rivals } from "../js/rivals.js";
import { DEFAULTS, fields, monthly, money } from "../js/cost.js";
import { matcher } from "../js/match.js";
import { inSpanish } from "../js/paths.js";
import { es, t, number, dollars, worth, and, or, list, span, metric as units } from "../js/lang.js";
import { finder, finderCard, BODIES, FUELS, WANTS, PRICES, START } from "../js/finder.js";
import { page, sent, crumbs, faqData, faq, more, button, turner, local, ad, photo, photoOf, cutOf, cut, thumb, faces, whole, slot, size, icon, esc, scene, cover, SITE, full, place, MAIL } from "./parts.mjs";
import { root, read, json, write, slugify, content, credits, models, picture, pictures, signed, brands, cars, byId, car, spain, reliefs, LICENCE, pictured, source, pick, sameMoney, modelOf, starters, pairs, pairUrl, compareUrl, carUrl, spanish, LANDS } from "./data.mjs";
import { fill } from "./fill.mjs";
import { carPage } from "./car-page.mjs";
import { ridePages, rideDuel } from "./ride-pages.mjs";
import { scooterPages, scooterModel, scooters, DROP } from "./scooter-pages.mjs";
import { usedPages } from "./used-pages.mjs";
import { taxPage } from "./tax-page.mjs";
import { certificatePage } from "./certificate-page.mjs";
import { studyPage } from "./study-page.mjs";
import { learnPages, glossary } from "./learn-pages.mjs";
import { homePage } from "./home-page.mjs";
import { garage, inRelief } from "./garage.mjs";
import { rides, ridePairs, facing, onSale, retired, rideById, ride, makers as rideMakers, rideTypes, rideSource, ridePhoto } from "./rides.mjs";
import { written, named, publish, resolve, items, rows, folds, steps, linkCards, verdicts, section, questions, close, title, trimmed, still } from "./kit.mjs";

write(t("data/cars.json", "data/cars-es.json"), JSON.stringify(cars));
write(t("data/rides.json", "data/rides-es.json"), JSON.stringify(rides));
// What the 3D view needs. The browser asks for it only when someone opens that view.
// Where the lamps of each car are, for the light of js/lamps.js.
const lamps = json("content/lamps.json");
// A picture of each model where it starts, for as long as the model takes to load: images/pose. Here, where it goes.
const pose = json("content/pose.json");
const unposed = Object.keys(models).filter((id) => (byId[id] || rideById[id]) && !pose[id]);
if (unposed.length && !es) console.warn(`content/pose.json has no picture of ${unposed.length} models: ${unposed.slice(0, 3).join(", ")}...`);
const flats = Object.keys(reliefs).filter((id) => !models[id]);
Object.assign(sent, Object.fromEntries([...Object.entries(models).map(([id, model]) => { const entry = byId[id] || rideById[id] || scooterModel(id); return [id, { name: entry.name, page: entry.page, kind: entry.kind, inches: entry.L, ...model, lamps: lamps[id], pose: pose[id] }]; }), ...flats.map((id) => [id, inRelief(id)])]));
write(t("data/models.json", "data/models-es.json"), JSON.stringify(sent));

/* ---------- Pieces that need the data ---------- */

function modelTable(list, { withBrand = false, sortable = false } = {}) {
    const columns = [["price", t("Price", "Precio")], ["hp", t("Power", "Potencia")], ["sec", SPRINT], ["economy", list.every((car) => car.range !== null) ? t("Range", "Autonomía") : t("Economy", "Consumo")], ["cargo", t("Cargo", "Maletero")]];
    const head = columns.map(([key, label]) => `<th scope="col"${sortable && key === "price" ? ' aria-sort="ascending"' : ""}>${sortable && key !== "economy" ? `<button type="button" data-sort="${key}">${label}</button>` : label}</th>`).join("");
    const long = sortable && list.length > 15;
    // On a phone each car takes one line, with the figure these buttons choose. They are out of sight on a wide screen, where the whole table fits.
    const picks = list.length > 1 ? `<div class="chips picks" data-picks role="group" aria-label="${t("Figure to show", "Cifra que se ve")}">${columns.map(([key, label]) => `<button class="chip" type="button" data-pick-figure="${key}" aria-pressed="${key === "price"}">${label}</button>`).join("")}</div>` : "";
    return `${picks}<div class="table-box${long ? " is-short" : ""}" data-figure="price"><table class="table models"${sortable ? " data-sortable" : ""}><thead><tr><th scope="col">${t("Model", "Modelo")}</th>${head}<th scope="col"><span class="sr">${t("Shortlist", "Lista corta")}</span></th></tr></thead><tbody>${list.map((car) => {
        const name = withBrand ? car.name : car.model;
        return `<tr><th scope="row"><div class="cell-car"><div class="cell-car__photo">${thumb(car)}</div><div><a href="${carUrl(car)}">${esc(name)}</a><small>${esc(car.engine)}</small></div></div></th>${columns.map(([key, label]) => `<td data-key="${key}" data-label="${key === "economy" ? economyLabel(car) : label}"${key !== "economy" ? ` data-value="${(key === "price" ? worth(car) : car[key]) ?? ""}"` : ""}>${key === "economy" ? economy(car) : show(key, car)}</td>`).join("")}<td><button class="add" type="button" data-add="${car.id}" aria-pressed="false" aria-label="${t(`Add ${esc(car.name)} to comparison`, `Añadir ${esc(car.name)} a la comparación`)}">${icon.plus}${icon.yes}<span>${t("Compare", "Comparar")}</span></button></td></tr>`;
    }).join("")}</tbody></table></div>${long ? `<button class="btn all" type="button" data-all>${t(`Show all ${list.length} models`, `Ver los ${list.length} modelos`)}</button>` : ""}`;
}
// Where the prices of the Spanish pages come from. Whoever uses the figures of the BOE has to say so, with a link.
const BOE = `Basado en datos de la <a href="https://www.boe.es">Agencia Estatal Boletín Oficial del Estado</a>.`;
const PRICE_NOTE = `Los precios en euros son el valor medio que da Hacienda para ${spain.from.year} a uno con menos de un año, con impuestos (en ${Object.values(spain.cars).filter((own) => own.year).length} coches, el de ${spain.before.year}): la tarifa de uno nuevo suele ser más alta. Los que salen en dólares no tienen precio en España y van con el de lista en Estados Unidos. ${BOE}`;
const GUIDE_NOTE = `<p class="note" style="margin-top:1.25rem">${t("Figures are a guide and include past models. They change with year, market and trim, so confirm them with the manufacturer. Cargo is with the rear seats up and any third row folded. Electric ranges name their test. The year or trim in a photo may differ from the one measured.", "Las cifras son orientativas e incluyen modelos de otros años. Cambian con el año, el país y el acabado: confírmalas con la marca. El maletero se mide con los asientos traseros puestos y la tercera fila plegada. Cada autonomía dice con qué prueba se midió. El año o el acabado de la foto puede no ser el de las cifras.")}${es ? ` ${PRICE_NOTE}` : ""}</p>`;

// A link is named after the page it opens, never after an instruction such as "Review SUV priorities".
function related(list, from) {
    const named = list.map((item) => {
        const href = resolve(item.href, from).split("?")[0];
        const slug = href.split("/").at(-2);
        const label = brands.some((brand) => href === `/cars/${brand.slug}/`) ? t(`${brands.find((brand) => brand.slug === slug).name} models`, `Modelos de ${brands.find((brand) => brand.slug === slug).name}`)
            : href.startsWith("/cars/types/") && slug !== "types" ? TYPES.find((type) => type.slug === slug).name
            : GUIDE_NAME[slug] && href.startsWith("/guides/") ? GUIDE_NAME[slug]
            : href.startsWith("/parts/") && slug !== "parts" ? `${PARTS.find((part) => part[0] === slug)[1]}: ${t("what to check", "qué mirar")}`
            : href === "/compare/" ? t("Compare cars side by side", "Compara coches cara a cara") : item.label;
        return { ...item, href, label };
    });
    return named.filter((item, index) => item.href !== from && named.findIndex((other) => other.href === item.href) === index).slice(0, 6);
}
const find = (text, pattern) => text.blocks.find((block) => pattern.test(block.h));
// An opening with a car: its photo, and its 3D model if there is one.
const sceneOf = (entry) => ({ photo: { wide: photoOf(entry, "wide"), tall: photoOf(entry, "tall") }, alt: pictured(entry), live: models[entry.id] || entry.relief ? entry : null, called: true });

/* ---------- Home ---------- */

const TYPES = [
    ["compact", t("Compact cars", "Coches pequeños"), "mini.cooper"], ["hatchback", "Hatchbacks", "volkswagen.golf"], ["sedan", t("Sedans", "Sedanes"), "alfaromeo.giulia"], ["crossover", "Crossovers", "mazda.cx5"],
    ["suv", t("SUVs", "SUV"), "landrover.defender"], ["pickup", "Pickups", "ford.f150"], ["minivan", t("Minivans", "Monovolúmenes"), "kia.carnival"], ["luxury", t("Luxury cars", "Coches de lujo"), "rollsroyce.phantom"],
    ["sports", t("Sports cars", "Deportivos"), "audi.r8"], ["muscle", "Muscle cars", "dodge.challenger"], ["convertible", t("Convertibles", "Descapotables"), "mazda.mx5"], ["electric", t("Electric cars", "Coches eléctricos"), "jaguar.ipace"]
].map(([slug, name, face]) => {
    const list = cars.filter((car) => car.styles.includes(slug));
    if (!list.some((car) => car.id === face)) throw new Error(`${slug}: ${face} is not one of its models`);
    return { slug, name, face: byId[face], list };
});

// The body styles the finder can filter by.
const finderLink = (type) => (["compact", "luxury", "electric"].includes(type.slug) ? (type.slug === "electric" ? `<p class="to-finder">${more("/cars/find/?fuel=electric", t("Filter these by budget and what matters to you", "Fíltralos por presupuesto y por lo que te importa"))}</p>` : "") : `<p class="to-finder">${more(`/cars/find/?body=${type.slug}`, t("Filter these by budget and what matters to you", "Fíltralos por presupuesto y por lo que te importa"))}</p>`);
// Every body style is seen from the side and at the same scale, so the only thing that changes is the shape.
const styleGrid = `<div class="styles shapes">${TYPES.map((type) => `<a class="style" href="/cars/types/${type.slug}/"><div class="photo">${cut(type.face, { pose: "s", alt: esc(type.face.name), sizes: "(max-width: 760px) 46vw, 310px" })}</div><b>${type.name}</b><span>${type.list.length} ${type.list.length === 1 ? t("model", "modelo") : t("models", "modelos")} ${t("to compare", "para comparar")}</span></a>`).join("")}</div>`;
const logoGrid = `<div class="logos logos--all">${brands.map((brand) => `<a class="logo" href="/cars/${brand.slug}/"><img src="/images/logos/${brand.slug}.webp" alt="" loading="lazy" decoding="async"><span>${esc(brand.name)}</span></a>`).join("")}</div>`;
// The cars with a 3D model, and the one that stands for all of them.
const turned = cars.filter((entry) => models[entry.id]);
const TURNED = turned.find((entry) => entry.id === "chevrolet.corvette") || turned[0];
// The brand's cars in the order they stand in its garage: the ones named in "walk" first, then the rest.
const walkOrder = (brand) => {
    const list = cars.filter((car) => car.b === brand.key);
    const first = (brand.text.walk || []).map((name) => modelOf(name, brand));
    const order = [...first, ...list.filter((car) => !first.includes(car))];
    const opener = order.find((car) => models[car.id]); // the garage opens with a car that has a 3D model, if there is one
    return opener ? [opener, ...order.filter((car) => car !== opener)] : order;
};
const cheapestOf = (list) => sameMoney(list).reduce((a, b) => (worth(b) < worth(a) ? b : a));
const landsHere = () => { const count = {}; brands.forEach(({ land }) => { count[land] = (count[land] || 0) + 1; }); return Object.entries(LANDS).sort((a, b) => count[b[0]] - count[a[0]]); };
const makerTools = () => `<div class="finder" data-makers-tools><div class="field"><label class="sr" for="brand-filter">${t("Filter by name", "Filtrar por nombre")}</label><input id="brand-filter" type="search" placeholder="${t("Filter by name", "Filtrar por nombre")}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" data-filter></div><div class="field"><label class="sr" for="brand-order">${t("Order", "Orden")}</label><select id="brand-order" data-order-by><option value="name">${t("A to Z", "De la A a la Z")}</option><option value="price">${t("Cheapest first", "Primero la más barata")}</option><option value="count">${t("Most cars first", "Primero la que más coches tiene")}</option></select></div>
<div class="chips" role="group" aria-label="${t("Country", "País")}"><button class="chip" type="button" data-land="" aria-pressed="true">${t("All", "Todas")}</button>${landsHere().map(([key, name]) => `<button class="chip" type="button" data-land="${key}" aria-pressed="false">${name}</button>`).join("")}</div><p class="finder__left" role="status" data-left>${t(`${brands.length} brands`, `${brands.length} marcas`)}</p></div>`;
const makerGrid = () => `<div class="makers" data-makers>${brands.map((brand) => {
    const list = walkOrder(brand);
    return `<a class="maker" href="/cars/${brand.slug}/" data-name="${esc(brand.name)}" data-of="${brand.land}" data-price="${Math.round(worth(cheapestOf(list)))}" data-count="${list.length}"><div class="photo">${cut(list[0], { alt: esc(list[0].name), sizes: "(max-width: 760px) 46vw, 410px" })}</div><img class="maker__logo" src="/images/logos/${brand.slug}.webp" alt="" loading="lazy" decoding="async"><b>${esc(brand.name)}</b><span><i>${list.length === 1 ? t("1 car", "1 coche") : t(`${list.length} cars`, `${list.length} coches`)},</i> <i>${t("from", "desde")} ${show("price", cheapestOf(list))}</i></span></a>`;
}).join("")}</div>`;

const guides = fs.readdirSync(path.join(root, "content/guides")).filter((file) => file.endsWith(".json")).map((file) => ({ slug: file.replace(".json", ""), ...JSON.parse(JSON.stringify({ ...json(`content/guides/${file}`), ...spanish(`guides/${file}`) }).replace(/([\d}]) (?=(%|€|°[CF]|km|kg|mm|CV|kWh?|Wh|cc|hp|psi|lb)(?![\p{L}\d]))/gu, "$1\u00a0")) }));
const inOrder = () => { const order = Object.keys(GUIDE_NAME); guides.forEach(({ slug }) => { if (!GUIDE_NAME[slug] || !GUIDE_LINE[slug]) throw new Error(`${slug}: no name or line for this guide`); }); guides.sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug)); };
const PARTS = [["engine", t("Engine", "Motor"), "hemi-v8", t("How it feels, what it burns and which failures cost the most.", "Cómo se siente, cuánto gasta y qué averías cuestan más.")], ["exterior", t("Exterior and chassis", "Exterior y chasis"), "wheel", t("Body, suspension and brakes: what wears, what rusts and what a repair hides.", "Carrocería, suspensión y frenos: qué se gasta, qué se oxida y qué esconde un arreglo.")], ["interior", "Interior", "steering-wheel", t("Seats, controls and materials: the parts you use on every trip.", "Asientos, mandos y materiales: lo que usas en cada viaje.")]];
// The order here is the order on the site.
const GUIDE_NAME = {
    "used-car-prepurchase-inspection-checklist": t("Used-car inspection checklist", "Revisar un coche usado"),
    "how-to-choose-a-first-motorcycle": t("Your first motorcycle", "Tu primera moto"),
    "what-a-car-really-costs-per-month": t("What a car really costs per month", "Cuánto cuesta un coche al mes"),
    "e-scooter-battery-range-and-charging": t("The battery of an e-scooter", "La batería del patinete"),
    "epa-wltp-cltc-electric-range-explained": t("What electric range really means", "Qué significa la autonomía"),
    "motorcycle-chain-tires-battery-care": t("Looking after a motorcycle", "Cuidar una moto"),
    "timing-belt-vs-timing-chain-maintenance-guide": t("Timing belt or timing chain", "Correa o cadena de distribución"),
    "brake-pads-ceramic-vs-semi-metallic": t("Brake pads compared", "Pastillas de freno"),
    "engine-oil-grades-explained-5w30-vs-0w20": t("Engine oil grades", "Grados del aceite de motor")
};
const GUIDE_LINE = {
    "how-to-choose-a-first-motorcycle": t("Seat height, weight, ABS and license, before the power. With eight models to start on.", "Altura, peso, ABS y carnet, antes que la potencia. Con ocho modelos para empezar."),
    "motorcycle-chain-tires-battery-care": t("How often to look at the chain, the tires and the battery, with figures from real manuals.", "Cada cuánto mirar la cadena, los neumáticos y la batería, con cifras de manuales."),
    "e-scooter-battery-range-and-charging": t("How far it really goes, what makes it last and how to charge it at home without risk.", "Cuánto anda de verdad, qué la hace durar y cómo cargarla en casa sin riesgo."),
    "brake-pads-ceramic-vs-semi-metallic": t("Noise, dust, lifespan and the way you drive decide which pad makes sense.", "El ruido, el polvo, lo que duran y tu forma de conducir deciden cuál te conviene."),
    "engine-oil-grades-explained-5w30-vs-0w20": t("What the numbers mean, and why the manufacturer's approval comes first.", "Qué significan los números y por qué manda la homologación de la marca."),
    "timing-belt-vs-timing-chain-maintenance-guide": t("One has a schedule, the other has a history. Both can end an engine.", "Una tiene fecha de cambio y la otra tiene historial. Las dos pueden acabar con un motor."),
    "used-car-prepurchase-inspection-checklist": t("Ten minutes of checks in the right order before you pay for a used car.", "Diez minutos de comprobaciones, en orden, antes de pagar un coche usado."),
    "epa-wltp-cltc-electric-range-explained": t("One car, three ranges. Which test to trust and how to turn it into real miles.", "Un coche, tres autonomías. En qué prueba fiarte y cómo pasarla a kilómetros reales."),
    "what-a-car-really-costs-per-month": t("The loan, the gas and the costs the dealer does not mention, with real examples.", "El préstamo, la gasolina y lo que el vendedor no te cuenta, con ejemplos reales.")
};
inOrder();
const keep = (text) => esc(text).replace(/\d+W-\d+|Pre-Purchase/g, '<span class="keep">$&</span>');
const guideCard = (guide, tag = "h3") => `<a class="guide" href="/guides/${guide.slug}/">${still(guide.image)}<div><${tag}>${keep(guide.h1)}</${tag}><p>${esc(GUIDE_LINE[guide.slug] || guide.lead)}</p></div></a>`;

const partCards = (tag) => `<div class="guides guides--three">${PARTS.map(([slug, name, image, line]) => `<a class="guide" href="/parts/${slug}/">${still(image)}<div><${tag}>${name}</${tag}><p>${line}</p></div></a>`).join("")}</div>`;

const heroCars = [byId["ford.mustang"], byId["chevrolet.camaro"]];
const hero = headline(heroCars);
const heroSlots = heroCars.map((car, index) => slot(car, Math.max(...heroCars.map((c) => c.L)), hero.facts[index], { sizes: "(max-width: 760px) 92vw, 46vw" }));
const COUNT = t(["none", "one", "two", "three", "four"], ["ninguna", "una", "dos", "tres", "cuatro"]);
const heroSays = es ? (hero.index === null ? "Estos dos quedan empatados." : `El ${heroCars[hero.index].name} gana en ${hero.wins[hero.index] === hero.total ? "las" : `${COUNT[hero.wins[hero.index]]} de las`} ${COUNT[hero.total]}.`) : hero.index === null ? "These two come out level." : `The ${heroCars[hero.index].name} leads on ${hero.wins[hero.index] === hero.total ? `all ${COUNT[hero.total]}` : `${COUNT[hero.wins[hero.index]]} of the ${COUNT[hero.total]}`}.`;
// Three searches of the car finder, with the car that comes first in each.
const ask = (label, state) => {
    const { found } = finder(cars, { ...START, ...state });
    const query = [...(state.by ? ["by=month"] : []), ...(state.max ? [`max=${state.max}`] : []), ...["body", "fuel", "want"].filter((key) => state[key]).map((key) => `${key}=${state[key].join(",")}`), ...(state.rows ? ["rows=3"] : [])].join("&amp;");
    return [label, `/cars/find/?${query}`, found];
};
const asks = [
    ask(t("A roomy SUV or crossover for $600 a month", "Un SUV o crossover que gaste poco por 500 € al mes"), { by: "month", max: t(600, 500), body: ["crossover", "suv"], want: t(["space", "run"], ["run"]) }),
    ask(t("Something quick for under $40,000", "Algo rápido por menos de 40.000 €"), { max: 40000, want: ["pace"] }),
    ask(t("An electric car for under $50,000", "Un eléctrico con maletero por menos de 40.000 €"), { max: t(50000, 40000), fuel: ["electric"], want: t(["run", "price"], ["space"]) })
];
const homeFaq = [
    { q: t("Should I start with a body style or a brand?", "¿Empiezo por la carrocería o por la marca?"), a: t("Start with body style if your needs are practical: seats, luggage, parking, towing. Start with a brand if you already know the size and shape you want.", "Por la carrocería si lo que buscas es práctico: plazas, maletero, aparcar o remolcar. Por la marca si ya sabes qué tamaño y qué forma quieres.") },
    { q: t("Which figure matters most when comparing cars?", "¿Qué cifra importa más al comparar coches?"), a: t("No single figure wins on its own. Price, fuel economy, cargo space and warranty usually tell you the most, because they combine what a car costs with how easy it is to live with.", "Ninguna decide por sí sola. El precio, el consumo, el maletero y la garantía suelen ser las que más dicen, porque juntan lo que cuesta el coche con lo cómodo que es en el día a día.") },
    { q: t("Where do the figures come from?", "¿De dónde salen las cifras?"), a: t("Each car has its own page, with links to the sources behind its figures and the version they belong to when the source names it. Prices are a guide and change with year, trim and market.", "Cada coche tiene su página, con enlaces a las fuentes de sus cifras y la versión a la que corresponden cuando la fuente la nombra. Los precios sirven de guía: en euros, el valor medio que publica Hacienda para uno con menos de un año; en dólares, el de lista en Estados Unidos de los que no tienen precio en España.") },
    { q: t("Does this work for used cars?", "¿Sirve para coches usados?"), a: t("Yes. Use the body style and brand pages to narrow the field, then the component pages and the used-car checklist to judge wear, service history and likely costs.", "Sí. Usa las páginas de carrocerías y de marcas para acotar, y luego las de componentes y la guía de coches usados para valorar el desgaste, el historial y los gastos que pueden venir.") }
];

publish({
    path: "/cars/", ads: true, dark: true, scripts: ["/js/home.js"], trail: [[t("Home", "Inicio"), "/"], [t("Cars", "Coches"), ""]],
    title: t(`Cars: ${cars.length} Models by Brand and Body Style | Engine Starters`, `Coches: ${cars.length} modelos por marca y tipo | Engine Starters`),
    description: t(`${cars.length} cars from ${brands.length} brands with real photos and sourced figures: price, power, economy and size. Compare them, turn them in 3D or search by budget.`, `${cars.length} coches de ${brands.length} marcas con fotos reales y cifras con su fuente: precio, potencia, consumo y tamaño. Compáralos, gíralos en 3D o busca por presupuesto.`),
    data: [faqData(homeFaq)],
    main: `<section class="garage">${crumbs([[t("Home", "Inicio"), "/"], [t("Cars", "Coches")]])}<div class="wrap hero hero--crumbs">
<div class="hero__top"><h1>${t("Compare cars before you buy one.", "Compara coches antes de comprar.")}</h1><div class="hero__side"><p class="lead">${t(`${cars.length} models from ${brands.length} brands, side by side on price, pace, economy and space. Change either car below.`, `${cars.length} modelos de ${brands.length} marcas, cara a cara en precio, aceleración, consumo y espacio. Cambia cualquiera de los dos.`)}</p><div class="tries"><button class="chip" type="button" data-try="${t("ford.f150,chevrolet.silverado", "peugeot.208,renault.clio")}">${t("F-150 or Silverado", "208 o Clio")}</button><button class="chip" type="button" data-try="toyota.rav4,honda.crv">${t("RAV4 or CR-V", "RAV4 o CR-V")}</button><button class="chip" type="button" data-try="tesla.model_3,bmw.i4">${t("Model 3 or i4", "Model 3 o i4")}</button></div></div></div>
<div class="stage" data-stage="home">${heroSlots.join("\n")}</div>
<div class="hero__foot"><a class="btn" data-stage-link href="${compareUrl(heroCars)}">${t("See the full comparison", "Ver la comparación completa")}${icon.arrow}</a><p class="note" data-stage-note>${t("Green marks the better figure.", "El verde marca la mejor cifra.")} ${heroSays}</p></div>
</div></section>

${section(t("Start with the shape.", "Empieza por la forma."), styleGrid.replace('"styles ', '"styles rail '), { cls: "surface", lead: t("Twelve body styles, each with the models that fit it. The shape decides more than the badge.", "Doce carrocerías, cada una con sus modelos. La forma decide más que la marca.") })}

${section(t(`${brands.length} brands, ${cars.length} cars.`, `${brands.length} marcas, ${cars.length} coches.`), `${logoGrid}<p class="mores">${more("/cars/brands/", t("Brands by country and price", "Marcas por país y por precio"))}</p>`, { lead: t("Step into the garage of each brand to see its cars, most of them in 3D. Then see what the badge does well and where to be careful.", "Entra en el garaje de cada marca para ver sus coches, casi todos en 3D, y mira qué hace bien y dónde conviene ir con cuidado.") })}

<section class="band" data-live="${TURNED.id}" data-called="${esc(TURNED.name)}"><picture class="band__photo"><source media="(max-width: 599px)" srcset="${photoOf(TURNED, "tall")}" width="900" height="1080"><img src="${photoOf(TURNED, "wide")}" width="1920" height="1104" alt="${pictured(TURNED)}" loading="lazy" decoding="async"></picture>
<div class="wrap band__in"><h2>${t("Walk around it.", "Dale la vuelta.")}</h2><p class="lead">${t(`${turned.length} cars in 3D. Turn one with your finger, get close, or put two next to each other at the same scale.`, `${turned.length} coches en 3D. Gira uno con el dedo, acércate o pon dos juntos a la misma escala.`)}</p><div class="bay__does">${turner([TURNED.id], models[TURNED.id].uid, t(`Turn the ${TURNED.model}`, `Girar el ${TURNED.model}`), "")}${`<a class="btn btn--line" href="/cars/3d/">${t("All the cars in 3D", "Todos los coches en 3D")}</a>`}</div><p class="live__by" data-said></p></div></section>

${section(t("Or start with what you can spend.", "O empieza por lo que puedes gastar."), `<div class="duels rail">${asks.map(([label, href, found]) => `<a class="duel" href="${href}"><div class="photo">${cut(found[0].car, { alt: esc(found[0].car.name), sizes: "(max-width: 760px) 92vw, 410px" })}</div><b>${label}</b><span>${t(`${found.length} cars, starting with the ${esc(found[0].car.name)}`, `${found.length} coches, empezando por el ${esc(found[0].car.name)}`)}</span></a>`).join("")}</div><p style="margin-top:2rem">${button("/cars/find/", t("Set your own budget", "Pon tu presupuesto"))}</p>`, { lead: t("Give a price or a sum a month, say what matters, and the list puts itself in order.", "Da un precio o una cantidad al mes, di qué te importa y la lista se ordena sola.") })}

<section class="section" id="market"><div class="wrap">
<div class="section__head section__head--split"><h2>${t(`All ${cars.length} models on one chart.`, `Los ${cars.length} modelos en un gráfico.`)}</h2><p class="lead">${t("Each dot is a car. Choose what to measure, tap a dot, and see what your money gets you nearby.", "Cada punto es un coche. Elige qué medir, toca un punto y mira qué más te llevas por un precio parecido.")}</p></div>
<div data-map>
<div class="map__controls"><div class="chips" role="group" aria-label="${t("Measure", "Medir")}"><button class="chip" type="button" data-view="hp" aria-pressed="true">${t("Power for the price", "Potencia por precio")}</button><button class="chip" type="button" data-view="sec" aria-pressed="false">${t("Pace for the price", "Aceleración por precio")}</button><button class="chip" type="button" data-view="cargo" aria-pressed="false">${t("Space for the price", "Espacio por precio")}</button><button class="chip" type="button" data-view="mpg" aria-pressed="false">${t("Economy for the price", "Consumo por precio")}</button></div>
<div class="chips" role="group" aria-label="${t("Show", "Mostrar")}"><button class="chip" type="button" data-style="" aria-pressed="true">${t("All cars", "Todos")}</button>${["hatchback", "sedan", "crossover", "suv", "pickup", "sports", "electric"].map((slug) => `<button class="chip" type="button" data-style="${slug}" aria-pressed="false">${TYPES.find((type) => type.slug === slug).name}</button>`).join("")}</div></div>
<div class="map"><div class="map__plot" data-plot tabindex="0" role="application" aria-label="${t("Chart of every model. Use the left and right arrow keys to move between cars.", "Gráfico con todos los modelos. Usa las flechas izquierda y derecha para pasar de un coche a otro.")}"></div><div class="map__card" data-card aria-live="polite"></div></div>
<p class="map__note" data-map-note></p>
</div></div></section>

<section class="section surface"><div class="wrap"><div class="section__head section__head--split"><h2>${t("Know what you are looking at.", "Aprende a mirar un coche.")}</h2><p class="lead">${t("Short guides for the checks that save the most money.", "Guías cortas con las comprobaciones que más dinero ahorran.")}</p></div><div class="guides guides--lead">${guideCard(guides[0])}<div class="guides__list">${guides.slice(1, 5).map((guide) => guideCard(guide)).join("")}</div></div><p class="mores">${more("/guides/", t(`All ${guides.length} guides`, `Las ${guides.length} guías`))}${more("/parts/", t("Engine, exterior and interior explained", "Motor, exterior e interior, explicados"))}</p></div></section>

${questions(homeFaq)}`
});

/* ---------- Listings ---------- */

publish({
    path: "/cars/brands/", ads: true, title: t(`${brands.length} Car Brands Compared, Model by Model | Engine Starters`, `${brands.length} marcas de coches, modelo a modelo | Engine Starters`),
    description: t(`Browse ${brands.length} car brands. See photos, prices, power and economy of every model, plus who the brand suits and what to check first.`, `Recorre ${brands.length} marcas de coches: fotos, precio, potencia y consumo de cada modelo, a quién le va cada marca y qué mirar primero.`),
    trail: [[t("Home", "Inicio"), "/"], [t("Cars", "Coches"), "/cars/"], [t("Brands", "Marcas"), ""]],
    main: `${crumbs([[t("Home", "Inicio"), "/"], [t("Cars", "Coches"), "/cars/"], [t("Brands", "Marcas")]])}
<section class="wrap open"><div class="open__in"><h1>${t("Car brands", "Marcas de coches")}</h1><p class="lead">${t("Pick a brand to step into its garage, see what its cars cost, and find which rivals to check before you decide.", "Elige una marca para entrar en su garaje, ver lo que cuestan sus coches y saber qué rivales mirar antes de decidir.")}</p></div></section>
<section class="section section--flush"><div class="wrap">${makerTools()}${makerGrid()}<p class="note" data-none hidden style="margin-top:1.25rem">${t("No brand matches that. Try another name or country.", "Ninguna marca coincide. Prueba con otro nombre u otro país.")}</p></div></section>
${ad("brands_directory")}
${section(t("The badge is a starting point.", "La marca es solo el principio."), steps([
        { label: t("Choose the shape first", "Elige antes la forma"), text: t("A brand can be excellent at SUVs and ordinary at sedans. Settle the body style before the badge.", "Una marca puede ser excelente en SUV y del montón en sedanes. Decide la carrocería antes que la marca.") },
        { label: t("Look at one model, not the logo", "Mira el modelo, no el logo"), text: t("Quality, space and running costs vary more inside a brand than between two good brands.", "La calidad, el espacio y los gastos cambian más dentro de una marca que entre dos marcas buenas.") },
        { label: t("Check a rival you had not considered", "Prueba un rival que no tenías en mente"), text: t("Every brand page links the closest alternatives, so the choice is tested before you visit a dealer.", "Cada página de marca enlaza las alternativas más cercanas, para que pongas a prueba tu idea antes de ir al concesionario.") }
    ]), { cls: "surface" })}
${close()}`
});

publish({
    path: "/cars/types/", ads: true, title: t("12 Car Body Styles Compared | Engine Starters", "12 tipos de carrocería, comparados | Engine Starters"),
    description: t("Hatchback, sedan, crossover, SUV or pickup? See 12 body styles, what each one is good at, what it gives up and the models to compare.", "¿Hatchback, sedán, crossover, SUV o pickup? Mira 12 carrocerías, qué hace bien cada una, a qué renuncia y qué modelos comparar."),
    trail: [[t("Home", "Inicio"), "/"], [t("Cars", "Coches"), "/cars/"], [t("Body styles", "Carrocerías"), ""]],
    main: `${crumbs([[t("Home", "Inicio"), "/"], [t("Cars", "Coches"), "/cars/"], [t("Body styles", "Carrocerías")]])}
<section class="wrap open"><div class="open__in"><h1>${t("Body styles", "Carrocerías")}</h1><p class="lead">${t("The shape decides seats, luggage, parking and fuel more than the badge does. Pick one to see its models.", "La forma decide las plazas, el maletero, el aparcamiento y el consumo más que la marca. Elige una para ver sus modelos.")}</p></div></section>
<section class="section section--flush"><div class="wrap">${styleGrid}</div></section>
${ad("car_types_directory")}
${section(t("Three questions that settle it.", "Tres preguntas que lo aclaran."), steps([
        { label: t("Who sits in the back?", "¿Quién se sienta detrás?"), text: t("Two child seats, three teenagers or an empty bench lead to different cars. Try the rear seats before the driving seat.", "Dos sillas de niño, tres adolescentes o un asiento vacío llevan a coches distintos. Prueba las plazas de atrás antes que la del conductor.") },
        { label: t("What goes in the back?", "¿Qué va en el maletero?"), text: t("Shape matters as much as volume. A square opening swallows a stroller that a longer trunk refuses.", "La forma importa tanto como los litros. Una boca cuadrada se traga un carrito que no entra en un maletero más largo.") },
        { label: t("Where does it park?", "¿Dónde aparca?"), text: t("Measure the garage and the street. Length and turning circle are felt every day; top speed is not.", "Mide el garaje y la calle. El largo y el radio de giro se notan cada día; la velocidad máxima, no.") }
    ]), { cls: "surface" })}
${close()}`
});

/* ---------- Brand pages ---------- */

// Its garage (tools/garage.mjs), with the four figures of each car.
const walk = (brand, list, trail, together) => garage({
    name: brand.name, trail, list, facts: (car) => [[t("Price", "Precio"), show("price", car)], [economyLabel(car), economy(car).replace(/ \((\w+)\)$/, " <small>$1</small>")], [SPRINT, show("sec", car)], [t("Power", "Potencia"), show("hp", car)]],
    top: together ? `<a class="walk__all" href="#room">${t(`All ${list.length} together`, `Los ${list.length} juntos`)}${icon.arrow}</a>` : "", price: (car) => show("price", car), alt: pictured
});

// The room with every car of the brand, for the brands whose cars all have a 3D model. js/exhibit.js brings it to life. content/rooms.json says in which order they stand: one on each side in turn, starting on the left.
// "civic red" is a Civic in our red, so that a room is not all white: its button to turn it in 3D opens it in that color.
// The cars in it are pictures taken of their 3D models from the places in js/track.js. They depend on the side a car stands on, so a new car or a new order needs new pictures.
const rooms = json("content/rooms.json");
const roomPaint = Object.fromEntries(Object.entries(rooms).flatMap(([slug, stand]) => stand.map((entry) => entry.split(" ")).filter(([, color]) => color).map(([id, color]) => [`${slug} ${id}`, color])));
const roomFile = (car) => `/images/room/${car.id.replace(".", "-")}`;
function roomOf(brand, list) {
    if (list.length < 2 || !list.every((car) => models[car.id])) return null;
    const stand = (rooms[brand.slug] || []).map((entry) => list.find((car) => car.m === entry.split(" ")[0]));
    const missing = stand.length !== list.length || stand.includes(undefined) || stand.some((car) => ["", "-small", "-near"].some((size) => !fs.existsSync(path.join(root, `${roomFile(car)}${size}.avif`))));
    if (missing) { if (!es) console.warn(`${brand.slug}: every car has a 3D model, but its room has no pictures of them all`); return null; }
    return stand;
}
const roomed = brands.map((brand) => ({ brand, stand: roomOf(brand, walkOrder(brand)) })).filter(({ stand }) => stand);
function roomScene(brand, stand) {
    const sorted = [...stand].sort((a, b) => worth(a) - worth(b));
    const name = esc(brand.name);
    const about = t(`The ${stand.length} ${name} cars in a dark gallery with a ring of light over each one`, `Los ${stand.length} coches de ${name} en una sala oscura, cada uno bajo un anillo de luz`);
    const card = (car, index) => {
        const long = car.L * 0.0254;
        const model = models[car.id];
        return `<li data-room-card="${car.id}" data-side="${index % 2 ? 1 : -1}" data-size="${[long, model.wide * long, model.high * long].map((value) => value.toFixed(3))}" data-file="${roomFile(car)}"${roomPaint[`${brand.slug} ${car.m}`] ? ` data-color="${roomPaint[`${brand.slug} ${car.m}`]}"` : ""}><h3>${esc(car.model)}</h3><p>${show("price", car)}, ${show("hp", car)}</p><div class="room__does">${turner([car.id], model.uid, `${t("Turn it in 3D", "Girarlo en 3D")}<span class="sr">: ${esc(car.model)}</span>`, "")}<a class="btn btn--line" href="${carUrl(car)}">${t("See its page", "Ver su ficha")}<span class="sr">: ${esc(car.model)}</span></a></div><small>${credit(model, Boolean(roomPaint[`${brand.slug} ${car.m}`]))}</small></li>`;
    };
    return `<section class="room" id="room" data-room="${name}" data-still="/images/room/${brand.slug}.webp" data-alt="${about}" aria-labelledby="room-name">
<div class="wrap room__head"><h2 id="room-name">${t(`Every ${name} in one room`, `Todos los ${name} en una sala`)}</h2></div>
<div class="room__view" data-room-view tabindex="0" role="group" aria-label="${about}. ${t("Use the left and right arrow keys to walk.", "Usa las flechas izquierda y derecha para pasear.")}"><noscript><img class="room__still" src="/images/room/${brand.slug}.webp" alt="${about}"></noscript></div>
<div class="wrap room__foot"><ul class="room__cards"><li data-room-card="" class="is-on"><p class="room__lead">${t(`${stand.length} cars, from ${show("price", sorted[0])} to ${show("price", sorted.at(-1))}. <span class="room__how">Drag to walk between them, or pick one.</span>`, `${stand.length} coches, de ${show("price", sorted[0])} a ${show("price", sorted.at(-1))}. <span class="room__how">Arrastra para pasear entre ellos o elige uno.</span>`)}</p></li>${stand.map(card).join("")}</ul>
<div class="room__tools"><button type="button" data-lights aria-pressed="true">${icon.lamp}<span class="sr">${t("Headlights", "Faros")}</span></button><button type="button" data-room-walk></button><button type="button" data-room-back>${icon.arrow}<span class="sr">${t("Previous car", "Coche anterior")}</span></button><button type="button" data-room-next>${icon.arrow}<span class="sr">${t("Next car", "Coche siguiente")}</span></button></div>
<div class="room__names" role="group" aria-label="${t("Cars in the room", "Coches de la sala")}"><button type="button" data-room-go aria-current="true">${t("All", "Todos")}</button>${stand.map((car) => `<button type="button" data-room-go>${esc(car.model)}</button>`).join("")}</div></div>
</section>`;
}

// The other brands, one click away from any of them.
const plate = (slug) => `<img class="plate" src="/images/logos/${slug}.webp" alt="" loading="lazy" decoding="async">`;
const brandHop = (own) => ({ label: t("Go to another brand", "Ir a otra marca"), wide: true, list: brands.map((brand) => [brand.name, brand === own ? "" : `/cars/${brand.slug}/`, "", plate(brand.slug)]) });
for (const brand of brands) {
    const { text } = brand;
    const from = `/cars/${brand.slug}/`;
    const list = cars.filter((car) => car.b === brand.key);
    // Models whose figures were announced and never sold stay out of the headline figures.
    const sold = list.filter((car) => !text.aside?.includes(car.notes.model));
    const say = (value) => fill(value, brand, sold);
    const priced = [...list].sort((a, b) => worth(a) - worth(b));
    // A brand may have a single car here: then it is described, not ranked.
    const only = sold.length === 1 ? sold[0] : null;
    const top = (key, ranked, plain, among = sold) => {
        const car = only || pick(key, among);
        return !car || car[key] === null ? null : only ? [plain, show(key, car)] : [ranked, `${car.model}, ${show(key, car)}`];
    };
    const cheapest = only || pick("price", sold);
    // Ranges from different tests are not comparable, so the longest one is picked among the cars of the most common test.
    const tested = Object.values(Object.groupBy(sold.filter((car) => car.range !== null), (car) => car.test)).sort((a, b) => b.length - a.length)[0] || [];
    const glance = [
        top("price", t("Lowest starting price", "El más barato"), t("Starting price", "Precio")),
        top("sec", t("Quickest to 60 mph", "El más rápido hasta 96 km/h"), t("0 to 60 mph", "De 0 a 96 km/h")),
        (tested.length && top("range", `${t("Longest electric range", "Más autonomía eléctrica")} (${tested[0].test})`, `${t("Electric range", "Autonomía eléctrica")} (${tested[0].test})`, tested)) || top("mpg", t("Best fuel economy", "El que menos gasta"), t("Fuel economy", "Consumo")),
        top("cargo", t("Most cargo space", "El de más maletero"), t("Cargo space", "Maletero")),
        top("hp", t("Most powerful", "El más potente"), t("Power", "Potencia")),
        top("lbs", t("Lightest", "El que menos pesa"), t("Weight", "Peso"))
    ].filter(Boolean).slice(0, 4);
    const bullets = (lines) => lines.map((line) => ({ text: say(line) }));
    const know = text.know.map(([heading, body]) => ({ h: say(heading), p: [say(body)], items: [] }));
    const asked = text.faq.map(([q, a]) => ({ q: say(q), a: say(a) }));
    const links = related(text.links.map(([place, note]) => ({ href: place, note: say(note) })), from);
    const [own, rival] = text.versus.map((name) => modelOf(name, brand));
    const trail = [[t("Home", "Inicio"), "/"], [t("Cars", "Coches"), "/cars/"], [brand.name, ""]];
    const crumbTrail = crumbs([trail[0], trail[1], [brand.name]]);
    const lead = esc(say(text.lead)).replace(/\b(Model|Series|Class) (?=[A-Z0-9]\b)/g, "$1&nbsp;");
    const action = button(compareUrl([own, rival]), t(`Compare ${esc(own.model)} and ${esc(rival.name)}`, `Comparar ${and(esc(own.model), esc(rival.name))}`));
    const parade = walkOrder(brand);
    const stand = roomed.find((entry) => entry.brand === brand)?.stand;
    const other = list.filter((car) => credits[car.id].shows).map((car) => t(`The ${esc(car.model)} photo shows the ${esc(credits[car.id].shows)}.`, `La foto del ${esc(car.model)} muestra el ${esc(credits[car.id].shows)}.`)).join(" ");

    publish({
        path: from, ads: true, trail, dark: true, data: [faqData(asked)], scripts: ["/js/showroom.js", ...(stand ? ["/js/exhibit.js"] : [])], image: photoOf(parade[0], "wide"),
        title: es ? title(`Coches ${brand.name}: precio, potencia y consumo | Engine Starters`, `Coches ${brand.name}: precio, potencia y consumo`, `Coches ${brand.name} | Engine Starters`) : only ? title(`${brand.name}: Price, Power, MPG and Who It Suits | Engine Starters`, `${brand.name} | Engine Starters`) : title(`${brand.name} Models Compared: Price, Power, MPG | Engine Starters`, `${brand.name} Models Compared | Engine Starters`),
        description: only ? trimmed(t(`The ${brand.name} ${only.model} from ${show("price", only)}: power, economy and size, what to know before you buy and who should look at something else.`, `El ${brand.name} ${only.model} desde ${show("price", only)}: potencia, consumo y tamaño, qué hay que saber antes de comprarlo y a quién no le va.`)) : trimmed(t(`${brand.name} models side by side: ${list.map((car) => car.model).join(", ")}. Prices from ${show("price", cheapest)}, power, economy and size, plus who should buy one.`, `Modelos de ${brand.name} cara a cara: ${list.map((car) => car.model).join(", ")}. Precios desde ${show("price", cheapest)}, potencia, consumo, tamaño y a quién le van.`)),
        main: `${walk(brand, parade, crumbTrail, stand)}
${local({ name: brand.name, hop: brandHop(brand), links: [...(stand ? [["room", t("The room", "La sala")]] : []), ["models", only ? t("Figures", "Cifras") : t("Models", "Modelos")], ["fit", t("Is it for you?", "¿Te va?")], ["know", t("Good to know", "Conviene saber")], ["faq", t("Questions", "Preguntas")]] })}${stand ? `\n${roomScene(brand, stand)}` : ""}
<section class="section walk__say"><div class="wrap"><p class="say">${lead}</p>${action}</div></section>
<section class="section" id="models"><div class="wrap"><div class="section__head"><h2>${only ? t(`The ${esc(brand.name)} we compare`, `El ${esc(brand.name)} que comparamos`) : t(`The ${esc(brand.name)} models we compare`, `Los ${esc(brand.name)} que comparamos`)}</h2></div>
<dl class="glance">${glance.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>
${modelTable(priced, { sortable: priced.length > 2 })}${GUIDE_NOTE}
<details class="small-print"><summary>${t("Who took the photos", "De quién son las fotos")}${icon.plus}</summary><p class="note">${parade.map((car) => `${esc(car.model)} ${t("by", "de")} ${source(car)}`).join(", ")}. ${t("Cropped and relit, with plates hidden.", "Recortadas, con la luz ajustada y la matrícula tapada.")} ${other}${stand ? t(" The cars in the room are pictures we took of their 3D models, under the license of each model.", " Los coches de la sala son fotos que hemos hecho a sus modelos 3D, con la licencia de cada modelo.") : ""} <a href="/photo-credits/#${brand.slug}">${t("All photo credits", "Todos los autores")}</a></p></details></div></section>
${section(es ? `¿Te va un ${esc(brand.name)}?` : `Is ${/^[AEIOU]/.test(brand.name) && !/^(SEAT)/.test(brand.name) ? "an" : "a"} ${esc(brand.name)} right for you?`, verdicts(bullets(text.yes), t("Yes, if", "Sí, si…"), bullets(text.no), t("Look again, if", "Piénsalo, si…")), { cls: "surface", id: "fit" })}
${section(t(`What to know about ${esc(brand.name)}`, `Lo que hay que saber de ${esc(brand.name)}`), rows(know, from), { id: "know" })}
${questions(asked, t(`Questions about ${esc(brand.name)}`, `Preguntas sobre ${esc(brand.name)}`), "surface", "faq")}
${section(t("What to check next", "Qué mirar ahora"), linkCards(links, from))}
${close(own)}`
    });
}

/* ---------- Body style pages ---------- */

// The parts of a body style page. The Spanish file already comes in this form.
function typeText(slug) {
    const text = content.types[slug];
    if (es) return text;
    const last = text.blocks.findIndex((block) => /^Where this category wins/.test(block.h));
    return {
        lead: text.lead, live: text.live, faq: text.faq, suits: find(text, /^Who this body style suits/).items, limits: find(text, /^Common trade-offs/).items,
        deeper: text.blocks.slice(last + 1).filter((block) => !/^(Overview|Lifestyle Integration|Where to compare next)$/.test(block.h)).map((block) => ({ ...block, h: block.h.replace("Distinctive Features", "How they are built").replace("Pickup Categories", "Sizes") })),
        near: [...(find(text, /^Closest alternatives/)?.items || []), ...(find(text, /^Where to narrow/)?.items || [])].filter((item) => item.href)
    };
}
for (const type of TYPES) {
    const text = typeText(type.slug);
    const from = `/cars/types/${type.slug}/`;
    const trail = [[t("Home", "Inicio"), "/"], [t("Cars", "Coches"), "/cars/"], [t("Body styles", "Carrocerías"), "/cars/types/"], [type.name, ""]];
    const priced = [...type.list].sort((a, b) => worth(a) - worth(b));
    const { lead, suits, limits, deeper, near } = text;

    publish({
        path: from, ads: true, trail, dark: true, image: photoOf(type.face, "wide"), data: [faqData(text.faq)],
        title: es ? title(`${type.name}: ${type.list.length} modelos comparados | Engine Starters`, `${type.name} comparados | Engine Starters`) : title(`${type.name}: ${type.list.length} Models Compared | Engine Starters`, `${type.name} Compared | Engine Starters`),
        description: trimmed(es ? `${type.name}: precio, potencia, consumo y tamaño, a quién le van, qué cuesta vivir con uno y ${type.list.length > 1 ? `${type.list.length} modelos` : "los modelos"} para comparar cara a cara.` : `${type.name} compared on price, power, economy and size. Who they suit, what they cost to live with, and ${type.list.length > 1 ? `${type.list.length} models` : "the models"} to check side by side.`),
        main: `${scene({ trail: crumbs([...trail.slice(0, -1), [type.name]]), name: type.name, ...sceneOf(type.face), foot: `<p class="bay__lead">${esc(lead)}</p>${priced.length > 1 ? button("#models", t(`See ${priced.length} models`, `Ver ${priced.length} modelos`)) : button("/compare/", t("Compare cars", "Comparar coches"))}` })}
${local({ name: type.name, hop: { label: t("Go to another body style", "Ir a otra carrocería"), list: TYPES.map((other) => [other.name, other === type ? "" : `/cars/types/${other.slug}/`, `${other.list.length}`, thumb(other.face, other.face.turn && !other.face.front ? "s" : "l")]) }, links: [["models", t("Models", "Modelos")], ["fit", t("Who they suit", "A quién le van")], ["living", t("Living with one", "El día a día")], ["faq", t("Questions", "Preguntas")]] })}
${section(t(`${type.name} to compare`, `${type.name} para comparar`), `${finderLink(type)}${modelTable(priced, { withBrand: true, sortable: priced.length > 2 })}${GUIDE_NOTE}`, { id: "models", lead: priced.length > 4 ? t("Sort by the figure that matters to you, then add up to three cars to compare.", "Ordena por la cifra que te importe y añade hasta tres coches para comparar.") : "" })}
${section(t("Who they suit", "A quién le van"), verdicts(suits, t("A good fit for", "Van bien para"), limits, t("Watch out for", "Ten en cuenta")), { cls: "surface", id: "fit" })}
${section(t("Living with one", "El día a día con uno"), rows(text.live, from), { id: "living" })}
${section("", `<div class="split"><h2>${t("Common questions", "Preguntas frecuentes")}</h2><div>${faq(text.faq)}${deeper.length ? folds(deeper, from) : ""}</div></div>`, { cls: "surface", id: "faq" })}
${section(t("Nearby alternatives", "Alternativas cercanas"), linkCards(related(near, from), from))}
${close(type.face)}`
    });
}

/* ---------- Components ---------- */

publish({
    path: "/parts/", ads: true, title: t("Car Components Explained for Buyers | Engine Starters", "Las partes del coche, explicadas | Engine Starters"),
    description: t("Engine, exterior and interior explained for people buying a car: what each system changes, what to inspect and which problems cost the most.", "Motor, exterior e interior para quien va a comprar coche: qué cambia cada parte, qué revisar y qué problemas salen más caros."),
    trail: [[t("Home", "Inicio"), "/"], [t("Guides", "Guías"), "/guides/"], [t("Components", "Componentes"), ""]],
    main: `${crumbs([[t("Home", "Inicio"), "/"], [t("Guides", "Guías"), "/guides/"], [t("Components", "Componentes")]])}
<section class="wrap open"><div class="open__in"><h1>${t("Car components", "Las partes del coche")}</h1><p class="lead">${t("You do not need to be a mechanic. You need to know what to look at, what to ask and when to walk away.", "No hace falta ser mecánico. Hace falta saber dónde mirar, qué preguntar y cuándo marcharse.")}</p></div></section>
<section class="section section--flush"><div class="wrap">${partCards("h2")}</div></section>
${ad("components_directory")}
<section class="section surface"><div class="wrap"><div class="section__head"><h2>${t("Guides that go further", "Guías para saber más")}</h2></div><div class="guides guides--three">${guides.map((guide) => guideCard(guide)).join("")}</div></div></section>
${close()}`
});
for (const [slug, name, image] of PARTS) {
    const text = content.components[slug];
    const from = `/parts/${slug}/`;
    const trail = [[t("Home", "Inicio"), "/"], [t("Guides", "Guías"), "/guides/"], [t("Components", "Componentes"), "/parts/"], [name, ""]];
    publish({
        path: from, ads: true, trail, image: `/images/photos/${image}-1216.webp`, data: [faqData(text.faq)], title: t(`${name.replace(" and chassis", "")}: What to Check Before You Buy | Engine Starters`, `${name.replace(" y chasis", "")}: qué revisar antes de comprar | Engine Starters`),
        description: text.description,
        main: `${cover({ trail: crumbs([...trail.slice(0, -1), [name]]), name, lead: text.lead, image, alt: picture(image).alt })}
${section(t("Before you buy", "Antes de comprar"), verdicts(text.ask, t("Ask the seller", "Pregunta al vendedor"), text.warn, t("Stop if you see", "Para si ves esto")), { cls: "surface" })}
${section(t("Check it in this order", "Revísalo en este orden"), steps(text.order))}
${section(t("What to know", "Lo que hay que saber"), rows(text.rows, from), { cls: "surface" })}
${questions(text.faq)}
${section(t("What to check next", "Qué mirar ahora"), linkCards(text.links, from), { cls: "surface" })}
${close()}`
    });
}

/* ---------- Guides ---------- */

publish({
    path: "/guides/", ads: true, title: t("Car, Motorcycle and E-Scooter Guides | Engine Starters", "Guías de coche, moto y patinete | Engine Starters"),
    description: t("Practical guides with sources: used-car checks, monthly cost, a first motorcycle, chain and tires, e-scooter batteries, brakes and oil. Short answer first.", "Guías con fuentes: revisar un usado, coste al mes, la primera moto, la cadena y la batería, frenos y aceite. Con la respuesta corta primero."),
    trail: [[t("Home", "Inicio"), "/"], [t("Guides", "Guías"), ""]],
    main: `${crumbs([[t("Home", "Inicio"), "/"], [t("Guides", "Guías")]])}
<section class="wrap open"><div class="open__in"><h1>${t("Guides", "Guías")}</h1><p class="lead">${t("Each one opens with the short answer. Read on only if you need the reasons.", "Todas empiezan por la respuesta corta. Sigue leyendo solo si quieres los motivos.")}</p></div></section>
<section class="section section--flush"><div class="wrap"><div class="guides guides--front">${guides.map((guide) => guideCard(guide, "h2")).join("")}</div></div></section>
${ad("blog_directory")}
${section(t("The parts of a car", "Las partes del coche"), partCards("h3"), { lead: t("What each one changes, what to look at and which faults cost the most.", "Qué cambia cada una, dónde mirar y qué averías cuestan más.") })}
${close()}`
});
// Who took the photos of a guide.
const photosIn = (guide) => {
    const names = [guide.image, ...[...guide.prose.matchAll(/\{photo:([\w-]+)\}/g)].map((match) => match[1])].filter((name, index, all) => all.findIndex((other) => picture(other).by === picture(name).by) === index);
    return `${names.length > 1 ? t("Photos by", "Fotos de") : t("Photo by", "Foto de")} ${names.map((name) => signed(picture(name))).join(t(" and ", " y "))}, ${names.length > 1 ? t("cropped and relit", "recortadas y con la luz ajustada") : t("cropped and relit", "recortada y con la luz ajustada")}.`;
};
// What some cars cost a month, with the same sums as the calculator on their pages.
const costTable = (list) => `<div class="table-box"><table class="table table--fit"><thead><tr><th scope="col">${t("Car", "Coche")}</th><th scope="col">${t("Price", "Precio")}</th><th scope="col">${t("Loan", "Préstamo")}</th><th scope="col">${t("Energy", "Energía")}</th><th scope="col">${t("A month", "Al mes")}</th></tr></thead><tbody>${list.map((entry) => {
    const { loan, energy, total } = monthly(entry);
    return `<tr><th scope="row"><a href="${carUrl(entry)}">${esc(entry.name)}</a></th><td>${show("price", entry)}</td><td>${money(loan)}</td><td>${money(energy)}</td><td><b>${money(total)}</b></td></tr>`;
}).join("")}</tbody></table></div>
<p class="note">${es ? `Solo préstamo y energía. Entrada del ${DEFAULTS.down} %, ${number(DEFAULTS.apr)} % al año durante ${DEFAULTS.term} meses, ${number(DEFAULTS.miles)} km al año, gasolina a ${number(DEFAULTS.gas, 2)} € el litro y luz a ${number(DEFAULTS.power, 2)} € el kWh. ${PRICE_NOTE}` : `Loan and energy only. ${DEFAULTS.down}% down, ${DEFAULTS.apr}% a year for ${DEFAULTS.term} months, ${DEFAULTS.miles.toLocaleString("en-US")} miles a year, $${DEFAULTS.gas} a gallon and ${Math.round(DEFAULTS.power * 100)}¢ a kWh.`}</p>`;
// The longest range of each test, never mixed in one list.
const rangeTable = () => `<div class="table-box"><table class="table table--fit"><thead><tr><th scope="col">${t("Car", "Coche")}</th><th scope="col">${t("Range", "Autonomía")}</th><th scope="col">${t("Test", "Prueba")}</th></tr></thead><tbody>${["EPA", "WLTP", "CLTC"].flatMap((test) => cars.filter((entry) => entry.range && entry.test === test).sort((a, b) => b.range - a.range).slice(0, 5)).map((entry) => `<tr><th scope="row"><a href="${carUrl(entry)}">${esc(entry.name)}</a></th><td>${es ? show("range", entry) : `${entry.range} miles`}</td><td>${entry.test}</td></tr>`).join("")}</tbody></table></div>`;
// The motorcycles a guide names, what each type measures, and what each e-scooter keeps of its range. The figures come from the same data as their pages.
const fitTable = (heads, lines, cls = "") => `<div class="table-box"><table class="table table--fit${cls}"><thead><tr>${heads.map((head) => `<th scope="col">${head}</th>`).join("")}</tr></thead><tbody>${lines.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const rideList = (list) => fitTable([t("Motorcycle", "Moto"), t("Seat", "Asiento"), t("Weight", "Peso"), t("Power", "Potencia"), t("Price", "Precio")], list.map((entry) => [`<a href="${carUrl(entry)}">${esc(entry.name)}</a>`, seatText(entry), show("lbs", entry), show("hp", entry), show("price", entry)]), " table--five");
const middle = (list, key) => { const known = list.map((entry) => entry[key]).filter(Boolean).sort((a, b) => a - b); const half = known.length >> 1; return known.length % 2 ? known[half] : (known[half - 1] + known[half]) / 2; };
const rideShapes = () => fitTable([t("Type", "Tipo"), t("Seat height", "Altura del asiento"), t("Weight", "Peso")], rideTypes.map((type) => ({ type, own: onSale.filter((entry) => entry.shape === type.slug) })).filter(({ own }) => own.length).map(({ type, own }) => ({ type, seat: middle(own, "seat"), lbs: middle(own, "lbs") })).sort((a, b) => a.seat - b.seat).map(({ type, seat, lbs }) => [`<a href="${type.url}">${type.name}</a>`, seatText({ seat }), show("lbs", { ...rides[0], lbs })]));
const scooterList = () => { const km = (value) => (es ? `${value}\u00a0km` : `${Math.round(value / 1.609344)}\u00a0mi`); return fitTable([t("E-scooter", "Patinete"), t("On the box", "En la caja"), t("At full speed", "A tope"), t("Lost", "Pierde")], scooters.filter((one) => one.near).sort((a, b) => b.near - a.near).map((one) => [esc(one.name), km(one.far), `<b>${km(one.near)}</b>`, t(`${Math.round((1 - one.near / one.far) * 100)}%`, `${Math.round((1 - one.near / one.far) * 100)}\u00a0%`)])); };
const HOW_MANY = { all: onSale.length, ...Object.fromEntries(["chain", "belt", "shaft"].map((kind) => [kind, onSale.filter((entry) => entry.notes.raw.final === kind).length])) };
for (const guide of guides) {
    const from = `/guides/${guide.slug}/`;
    const trail = [[t("Home", "Inicio"), "/"], [t("Guides", "Guías"), "/guides/"], [guide.h1, ""]];
    const contents = [];
    const prose = guide.prose
        .replace(/<h2>(.*?)<\/h2>/g, (_, text) => { const id = slugify(text); contents.push([id, text]); return `<h2 id="${id}">${text}</h2>`; })
        .replace(/\{photo:([\w-]+)\}/g, (_, name) => `<figure>${still(name, { sizes: "(max-width: 760px) 92vw, 690px" })}</figure>`)
        .replace(/\{costs:([^}]+)\}/g, (_, ids) => costTable(ids.split(",").map(car)))
        .replace("{ranges}", rangeTable)
        .replace(/\{rides:([^}]+)\}/g, (_, ids) => rideList(ids.split(",").map(ride)))
        .replace("{ridetypes}", rideShapes)
        .replace("{scooters}", scooterList)
        .replace(/\{drop:(least|most)\}/g, (_, end) => DROP[end])
        .replace(/\{n:(\w+)\}/g, (_, kind) => { if (!HOW_MANY[kind]) throw new Error(`${guide.slug}: nothing to count for ${kind}`); return HOW_MANY[kind]; })
        .replace(/href="([^"]+)"/g, (_, href) => `href="${resolve(href, from)}"`);
    const [box, read_] = guide.side;
    publish({
        path: from, trail, image: `/images/photos/${guide.image}-1216.webp`, cls: "guide-page",
        title: guide.title.length <= 62 ? guide.title : title(`${guide.h1} | Engine Starters`, guide.h1), description: trimmed(guide.description),
        data: [{ "@type": "Article", headline: guide.h1, description: guide.description, image: `${SITE}/images/photos/${guide.image}-1216.webp`, dateModified: guide.updated, mainEntityOfPage: full(from), author: { "@type": "Organization", name: "Engine Starters", url: full("/about/") }, publisher: { "@type": "Organization", name: "Engine Starters", logo: { "@type": "ImageObject", url: `${SITE}/images/logo/touch.png` } } }, ...(guide.faq.length ? [faqData(guide.faq)] : [])],
        main: `${cover({ trail: crumbs([trail[0], trail[1], [GUIDE_NAME[guide.slug]]]), name: guide.h1, lead: guide.lead, image: guide.image, alt: picture(guide.image).alt })}
${local({ name: GUIDE_NAME[guide.slug], hop: { label: t("Read another guide", "Leer otra guía"), wide: false, list: guides.map((other) => [GUIDE_NAME[other.slug], other === guide ? "" : `/guides/${other.slug}/`]) }, links: contents })}
<section class="section"><div class="wrap read"><article class="prose">
<div class="answer"><h2>${esc(guide.quick.h)}</h2>${guide.quick.p.map((text) => `<p>${esc(text)}</p>`).join("")}<dl>${guide.quick.items.map((item) => `<div><dt>${esc(item.label)}</dt><dd>${esc(item.text)}</dd></div>`).join("")}</dl></div>
${prose}
<h2>${esc(guide.rule.h)}</h2>${guide.rule.p.map((text) => `<p>${esc(text)}</p>`).join("")}
<div class="sources"><h2>${t("Sources", "Fuentes")}</h2><ul class="sources__links">${guide.sources.map((item) => `<li><a href="${esc(item.url)}">${esc(item.label)}</a></li>`).join("")}</ul><p>${t("Updated", "Actualizado el")} ${new Date(`${guide.updated}T12:00:00Z`).toLocaleDateString(t("en-US", "es-ES"), { month: "long", day: "numeric", year: "numeric" })}. ${photosIn(guide)}</p></div>
</article><aside class="aside"><nav class="toc" aria-label="${t("In this guide", "En esta guía")}" data-toc><h2>${t("In this guide", "En esta guía")}</h2>${contents.map(([id, text]) => `<a href="#${id}">${text}</a>`).join("")}</nav>${box ? `<div><h2>${esc(box.h)}</h2>${box.items.map((item) => `<p style="margin-bottom:.75rem"><strong>${esc(item.label)}</strong> <span class="muted">${esc(item.text || "")}</span></p>`).join("")}</div>` : ""}</aside></div></section>
${guide.faq.length ? questions(guide.faq, t("Common questions", "Preguntas frecuentes"), "surface") : ""}
${read_ ? section(t("What to read next", "Qué leer ahora"), linkCards(related(read_.items, from), from), { cls: guide.faq.length ? "" : "surface" }) : ""}
${close()}`
    });
}

/* ---------- Comparison ---------- */

const compareFaq = [
    { q: t("Can I share a comparison?", "¿Puedo compartir una comparación?"), a: t("Yes. The page address changes with the vehicles you choose, so you can bookmark it or send it to someone.", "Sí. La dirección de la página cambia con los que eliges, así que puedes guardarla o mandársela a alguien.") },
    { q: t("Why is fuel economy sometimes not ranked?", "¿Por qué a veces el consumo no tiene ganador?"), a: t("Miles per gallon, MPG-equivalent and electric range measure different things. A gas car and an electric car are shown on their own scales instead of being forced into one winner. Electric ranges are ranked only when they come from the same test, because the European one (WLTP) reads higher than the American one (EPA).", "Los litros cada 100 km y la autonomía eléctrica miden cosas distintas. Un coche de gasolina y uno eléctrico salen cada uno en su escala, sin forzar un ganador. Las autonomías solo se comparan cuando vienen de la misma prueba, porque la europea (WLTP) da cifras más altas que la americana (EPA).") },
    { q: t("Are these photos of the real cars?", "¿Las fotos son de los coches de verdad?"), a: t("The big ones are: photographers share them under free licenses, and each one is credited. We cropped them, darkened the background and hid the license plates. The cars on a white background in the lists are pictures we took of their 3D models, or the photo cut out when there is no model. The year or trim you see may differ from the one whose figures we list.", "Las grandes, sí: son de fotógrafos que las comparten con licencias libres, y cada una lleva su autor. Las recortamos, oscurecimos el fondo y tapamos las matrículas. Los coches sobre fondo blanco de las listas son fotos que hemos hecho a sus modelos 3D, o la foto recortada si no hay modelo. El año o el acabado que ves puede no ser el de las cifras.") },
    { q: t("Are these prices current?", "¿Los precios están al día?"), a: t("Treat them as a guide. Prices and equipment change with year, market and trim, and the list includes some past models. Confirm with the manufacturer or dealer before you decide.", `Tómalos como guía. En euros, los de los coches son el valor medio que publica Hacienda para ${spain.from.year} de uno con menos de un año, con impuestos, y en algunos el de ${spain.before.year}, como dice su ficha; el de tarifa suele ser más alto. Si uno de los que comparas no tiene precio en España, todos salen en dólares, con el de lista en Estados Unidos. Confírmalos con la marca o el concesionario antes de decidir.`) }
];
const duel = (pair) => `<a class="duel" href="${compareUrl(pair)}"><div class="photo photo--two">${faces(pair)}</div><b>${or(esc(pair[0].name), esc(pair[1].name))}</b><span>${show("price", pair[0], pair)} ${t("against", "frente a")} ${show("price", pair[1], pair)}</span></a>`;
// The page arrives with its two cars already compared, so nothing moves when the script starts and it can be read without it.
function compareStage(pair) {
    const result = headline(pair);
    const longest = Math.max(...pair.map((entry) => entry.L || 0), 1);
    return `<div class="stage" data-stage="compare" data-cars="${pair.map((entry) => entry.id)}" style="--cars:2">${pair.map((entry, index) => slot(entry, longest, result.facts[index], { removable: true, sizes: "(max-width: 760px) 92vw, 46vw" })).join("")}</div><div class="compare-tools" data-tools><button class="btn btn--line" type="button" data-new>${icon.plus}${t("Add a third one", "Añadir un tercero")}</button><button class="btn btn--line" type="button" data-copy>${icon.link}<span>${t("Copy link", "Copiar enlace")}</span></button>${pair.every((entry) => models[entry.id]) ? turner(pair.map((entry) => entry.id), models[pair[0].id].uid, t("Both in 3D", "Los dos en 3D")) : ""}</div><noscript><p class="note">${t("Changing the cars needs JavaScript. Every model also has its own page: see the", "Para cambiar los coches hace falta JavaScript. Cada modelo tiene además su página: mira las")} <a href="/cars/brands/">${t("brands", "marcas")}</a>.</p></noscript>`;
}
// Runs before anything is drawn: when the address or the shortlist asks for other cars, the finished pair stays hidden until they are ready.
const HOLD = (always) => `<script>(function(){var s=false;try{s=(sessionStorage.getItem("shortlist")||"[]").length>4}catch(e){}if(/[?&]c1b=/.test(location.search)${always ? "" : "||s"})document.documentElement.classList.add("is-swapping");setTimeout(function(){document.documentElement.classList.remove("is-swapping")},4000)})()</script>`;
const usual = [car("toyota.rav4"), car("honda.crv")];
const RIDE_PAIRS = [["yamaha.mt07", "kawasaki.z650"], ["honda.pcx125", "yamaha.nmax125"], ["bmw.r1300gs", "honda.africatwin"]].map((pair) => pair.map(ride));
// js/compare.js changes its name when someone changes a car.
const compareBar = (pair) => local({ name: pair.map((entry) => entry.model).join(" vs "), links: [["which", t("Which one", "Cuál elegir")], ["figures", t("Figures", "Cifras")], ...(!pair.every((entry) => entry.kind) ? [["fits", t("In your garage", "En tu garaje")]] : big(pair) ? [["fits", t("Size", "Tamaño")]] : []), ["details", t("Details", "Detalles")]] });
publish({
    path: "/compare/", ads: true, dark: true, scripts: ["/js/compare.js"], title: t("Compare Cars and Motorcycles Side by Side | Engine Starters", "Comparador de coches y motos | Engine Starters"),
    description: t(`Compare up to three cars or motorcycles on price, power, economy, weight and size, with real photos. ${cars.length + rides.length} models, free, with a link you can share.`, `Compara hasta tres coches o motos: precio, potencia, consumo, peso y tamaño, con fotos reales. ${cars.length + rides.length} modelos, gratis y con enlace para compartir.`),
    trail: [[t("Home", "Inicio"), "/"], [t("Compare", "Comparar"), ""]], data: [faqData(compareFaq)],
    main: `${HOLD(false)}<section class="garage">${crumbs([[t("Home", "Inicio"), "/"], [t("Compare", "Comparar")]])}
<div class="wrap open"><div class="open__in"><h1>${t("Compare", "Comparar")}</h1><p class="lead">${t("Two or three cars, motorcycles, or a mix. The better figure is marked in green, and only when the two can be ranked.", "Dos o tres coches, motos o mezclados. La mejor cifra va en verde, y solo cuando se pueden comparar.")}</p></div></div>
<div class="wrap">${compareStage(usual)}</div></section>
${compareBar(usual)}
<div data-results>${results(usual)}</div>
${section(t("Comparisons to start from", "Comparaciones para empezar"), `<div class="duels rail">${starters.map(duel).join("")}${RIDE_PAIRS.map(rideDuel).join("")}</div>`, { cls: "surface" })}
${section(t("Every comparison with its own page", "Todas las que tienen página"), `<div class="faq">${[[t("Motorcycles on sale", "Motos a la venta"), ridePairs.map((entry) => entry.pair).filter(([one]) => !one.years)], [t("Motorcycles from the past", "Motos de antes"), ridePairs.map((entry) => entry.pair).filter(([one]) => one.years)], [t("Cars", "Coches"), pairs]].map(([name, list]) => `<details><summary>${name} <small>${list.length}</small>${icon.plus}</summary><ul class="versus-list">${list.map((pair) => `<li><a href="${pairUrl(pair)}">${esc(pair[0].name)} <i>vs</i> ${esc(pair[1].name)}</a></li>`).join("")}</ul></details>`).join("")}</div>`, { id: "all" })}
${questions(compareFaq, t("How this works", "Cómo funciona"))}`
});

// Pairs with a page of their own: two cars, two motorcycles in the shops or two that are no longer made.
const yearsOf = (entry) => (entry.years ? span(entry.years) : "");
for (const pair of [...pairs, ...ridePairs.map((entry) => entry.pair)]) {
    const [one, two] = pair;
    const bikes = one.kind === "bike";
    const say = bikes && ridePairs.find((entry) => entry.pair === pair).text;
    const from = pairUrl(pair);
    const label = `${one.name} vs ${two.name}`;
    const trail = [[t("Home", "Inicio"), "/"], [t("Compare", "Comparar"), "/compare/"], [label, ""]];
    const near = [...(bikes ? ridePairs.map((entry) => entry.pair) : pairs).filter((other) => other !== pair && other.some((entry) => pair.includes(entry))), ...pair.flatMap((entry) => rivals(entry, bikes ? rides : cars, 4).filter((other) => !pair.includes(other)).map((other) => [entry, other]))];
    const others = near.filter((entry, index) => near.findIndex((other) => compareUrl(other) === compareUrl(entry)) === index).slice(0, 3);
    publish({
        path: from, trail, dark: true, scripts: ["/js/compare.js"], image: photoOf(one, "wide"),
        title: bikes ? (one.years ? title(t(`${label}: Which Was Better?`, `${label}: cuál fue mejor`), t(`${label} Compared`, `${label}: comparativa`), label) : title(t(`${label}: Price, Power, Weight`, `${label}: precio, potencia y peso`), t(`${label} Compared`, `${label}: comparativa`), label)) : title(t(`${label}: Price, Size and Economy`, `${label}: precio, tamaño y consumo`), es ? `${label}: comparativa` : `${label} | Engine Starters`, label),
        description: bikes ? trimmed(`${say} ${t("Figure by figure", "Cifra a cifra")}: ${one.hp && two.hp ? `${show("hp", one)} ${t("against", "frente a")} ${show("hp", two)}` : `${yearsOf(one) || show("price", one, pair)} ${t("against", "frente a")} ${yearsOf(two) || show("price", two, pair)}`}${one.lbs && two.lbs ? t(` and ${show("lbs", one)} against ${show("lbs", two)}`, ` y ${show("lbs", one)} frente a ${show("lbs", two)}`) : ""}.`) : trimmed(t(`${label}: ${show("price", one, pair)} against ${show("price", two, pair)}, ${show("hp", one)} against ${show("hp", two)}. Which to choose, figure by figure, and whether each fits your garage.`, `${label}: ${show("price", one, pair)} frente a ${show("price", two, pair)}, ${show("hp", one)} frente a ${show("hp", two)}. Cuál elegir, cifra a cifra, y si cabe en tu garaje.`)),
        main: `${HOLD(true)}<section class="garage">${crumbs([trail[0], trail[1], [label]])}
<div class="wrap open"><div class="open__in"><h1 data-pair-title>${or(esc(one.model), esc(two.model))}</h1><p class="lead">${bikes ? `${esc(say)} ${t("The better figure is in green.", "La mejor cifra va en verde.")}` : `${esc(one.brand === two.brand ? t(`Two from ${one.brand}`, `Dos ${one.brand}`) : `${one.brand} ${t("against", "contra")} ${two.brand}`)}. ${t("The better figure is in green. Change either car, or add a third.", "La mejor cifra va en verde. Cambia cualquiera de los dos o añade un tercero.")}`}</p></div></div>
<div class="wrap">${compareStage(pair)}</div></section>
${compareBar(pair)}
<div data-results>${results(pair)}</div>
${section(t("Read more about each", bikes ? "Más sobre cada una" : "Más sobre cada uno"), `<div class="duels duels--two">${pair.map((entry, index) => `<a class="duel" href="${carUrl(entry)}"><div class="photo">${cut(entry, { pose: index ? "r" : "l", alt: esc(entry.name), sizes: "(max-width: 760px) 92vw, 620px" })}</div><b>${esc(entry.name)}</b><span>${bikes ? (entry.years ? t("Its story, all its figures and what to check if you buy one", "Su historia, todas sus cifras y qué mirar si la compras") : t("Who it is for, all its figures and sources", "Para quién es, todas sus cifras y fuentes")) : t("Ranking, monthly cost, all figures and sources", "Posición, coste al mes, todas las cifras y fuentes")}</span></a>`).join("")}</div>`, { cls: "surface" })}
${section(t("Other comparisons", "Otras comparaciones"), `<div class="duels rail">${others.map(bikes ? rideDuel : duel).join("")}</div>`)}`
    });
}

/* ---------- The page of each car ---------- */

for (const entry of cars) publish({ ...carPage(entry), ads: false });

/* ---------- The car finder ---------- */

const first = finder(cars);
const check = (name, key, label, count) => `<label class="tick"><input type="checkbox" name="${name}" value="${key}"><span>${label}${count === undefined ? "" : ` <small>${count}</small>`}</span></label>`;
publish({
    path: "/cars/find/", ads: false, scripts: ["/js/find.js"], title: t("Find Your Car by Budget and Needs | Engine Starters", "Busca tu coche por presupuesto y uso | Engine Starters"),
    description: t(`Tell us what you can spend, a price or a sum a month, what you carry and what matters most. ${cars.length} cars, ranked for you with real figures.`, `Di cuánto puedes gastar, en total o al mes, qué llevas y qué te importa más. ${cars.length} coches ordenados para ti con cifras reales.`),
    trail: [[t("Home", "Inicio"), "/"], [t("Cars", "Coches"), "/cars/"], [t("Find your car", "Busca tu coche"), ""]],
    main: `${crumbs([[t("Home", "Inicio"), "/"], [t("Cars", "Coches"), "/cars/"], [t("Find your car", "Busca tu coche")]])}
<section class="wrap open"><div class="open__in"><h1>${t("Find your car", "Busca tu coche")}</h1><p class="lead">${t("Say what you can spend and what matters to you. The list reorders as you choose, and tells you why each car is there.", "Di cuánto puedes gastar y qué te importa. La lista se reordena mientras eliges y te dice por qué está cada coche.")}</p></div></section>
<section class="section section--flush"><div class="wrap finder-page"><form class="filters" data-finder>
<fieldset><legend>${t("What can you spend?", "¿Cuánto puedes gastar?")}</legend><div class="either"><label><input type="radio" name="by" value="price" checked><span>${t("In total", "En total")}</span></label><label><input type="radio" name="by" value="month"><span>${t("A month", "Al mes")}</span></label></div><output class="filters__max" data-max>${t("Any", "Sin límite")}</output><input class="slider" type="range" name="max" min="0" max="${PRICES.length - 1}" step="1" value="${PRICES.length - 1}" style="--v:1" aria-label="${t("Most you can spend", "Lo máximo que puedes gastar")}" aria-valuetext="${t("Any", "Sin límite")}">
<details class="filters__loan"><summary>${t("Loan and fuel numbers", "Datos del préstamo y del combustible")}${icon.plus}</summary><div class="filters__fields">${fields(DEFAULTS)}</div><p class="note">${t("Monthly sums count the loan and the gas or electricity. They leave out insurance, service and taxes. The starting numbers are averages for the United States in December 2026.", "El coste al mes cuenta el préstamo y la gasolina o la luz. Deja fuera el seguro, las revisiones y los impuestos. Los números de partida son medias de España en 2026: pon los tuyos.")}</p></details></fieldset>
<fieldset><legend>${t("What matters most?", "¿Qué te importa más?")}</legend><div class="ticks-row">${Object.entries(WANTS).map(([key, [label]]) => check("want", key, label)).join("")}</div></fieldset>
<fieldset><legend>${t("What shape?", "¿Qué forma?")}</legend><div class="ticks-row">${BODIES.map(([key, label]) => check("body", key, label, first.counts.body[key])).join("")}</div></fieldset>
<fieldset><legend>${t("What should it run on?", "¿Con qué se mueve?")}</legend><div class="ticks-row">${FUELS.map(([key, label]) => check("fuel", key, label, first.counts.fuel[key])).join("")}</div></fieldset>
<fieldset><legend>${t("Anything else?", "¿Algo más?")}</legend><div class="ticks-row"><label class="tick"><input type="checkbox" name="rows" value="3"><span>${t("Three rows of seats", "Tres filas de asientos")} <small data-rows-count>${first.counts.rows}</small></span></label><label class="tick"><input type="checkbox" name="us" value="1"${START.us ? " checked" : ""}><span>${t("Only brands sold in the United States", "Solo coches con precio en España")}</span></label></div></fieldset>
</form>
<div class="founds" id="results"><div class="founds__head" data-found-top><p role="status"><b data-found-count>${first.found.length} ${t("cars", "coches")}</b> <span data-order>${t("Cheapest first.", "Primero los más baratos.")}</span></p><button class="more" type="button" data-reset hidden>${t("Clear filters", "Quitar filtros")}</button></div>
<ul data-found-list>${first.found.slice(0, 12).map((entry, index) => finderCard(entry, index)).join("\n")}</ul>
<p class="note" data-found-none hidden>${t("No car passes all of that. Raise the budget or drop one of the filters.", "Ningún coche cumple todo eso. Sube el presupuesto o quita algún filtro.")}</p>
<button class="btn" type="button" data-found-more>${t("Show 12 more", "Ver 12 más")}</button>
<noscript><p class="note">${t("The filters need JavaScript. You can also browse by", "Los filtros necesitan JavaScript. También puedes mirar por")} <a href="/cars/types/">${t("body style", "carrocería")}</a> ${t("or", "o")} <a href="/cars/brands/">${t("brand", "marca")}</a>.</p></noscript>
<p class="note founds__note">${t("Prices are the list prices of the version each page names, some of them for past models. For each thing you mark as important, a car scores by how many of the others it beats.", "Por cada cosa que marcas como importante, un coche puntúa según a cuántos de los demás gana.")}${es ? ` ${PRICE_NOTE}` : ""}</p></div></div>
<a class="btn found-bar" href="#results" data-found-bar>${t("See", "Ver")} <span data-found-count>${first.found.length} ${t("cars", "coches")}</span></a></section>
${close()}`
});

/* ---------- About, contact, legal, 404 ---------- */

publish({
    path: "/about/", ads: true, title: t("About Engine Starters: Who We Are and How We Work", "Quiénes somos y cómo trabajamos | Engine Starters"),
    description: t("Engine Starters is a free encyclopedia of cars, motorcycles and e-scooters, new and used, with sourced figures, real photos and plain guides.", "Engine Starters es una enciclopedia gratis de coches, motos y patinetes, nuevos y usados, con cifras y fuentes, fotos reales y guías claras."),
    trail: [[t("Home", "Inicio"), "/"], [t("About", "Quiénes somos"), ""]], dark: true, image: photoOf(byId["lotus.emira"], "wide"),
    main: `${scene({ trail: crumbs([[t("Home", "Inicio"), "/"], [t("About", "Quiénes somos")]]), name: t("Everything about what moves you, in one place.", "Todo sobre lo que te mueve, en un solo sitio."), wrap: true, ...sceneOf(byId["lotus.emira"]), foot: `<p class="bay__lead">${t("Engine Starters is for people who want to choose a car, a motorcycle or an e-scooter, new or used, without opening ten tabs.", "Engine Starters es para quien quiere elegir coche, moto o patinete, nuevo o usado, sin abrir diez pestañas.")}</p>${button("/choose/", t("What suits you?", "¿Qué te conviene?"))}` })}
${section(t("How we work", "Cómo trabajamos"), steps([
        { label: t("Explain before advising", "Explicar antes de aconsejar"), text: t("You should know what a body style, a brand's strength or a mechanical system really means before you spend money on it.", "Antes de gastar dinero conviene saber qué significan de verdad una carrocería, el punto fuerte de una marca o una pieza mecánica.") },
        { label: t("Show the trade-off", "Enseñar a qué se renuncia"), text: t("Every vehicle gives something up. We put price, economy, space and pace next to each other so the cost of each choice is visible.", "Todos los vehículos renuncian a algo. Ponemos precio, consumo, espacio y aceleración uno al lado del otro para que se vea qué cuesta cada elección.") },
        { label: t("Say what we do not know", "Decir lo que no sabemos"), text: t("Figures change with year, market and trim. We tell you when to check with the manufacturer instead of guessing.", "Las cifras cambian con el año, el país y el acabado. Te decimos cuándo preguntar a la marca en lugar de adivinar.") }
    ]), { cls: "surface" })}
${section(t("What is here", "Qué hay aquí"), linkCards([
        { href: "/cars/", label: t("Cars", "Coches"), note: t(`${cars.length} models from ${brands.length} brands, most of them in 3D.`, `${cars.length} modelos de ${brands.length} marcas, casi todos en 3D.`) }, { href: "/motorcycles/", label: t("Motorcycles", "Motos"), note: t(`${rides.length} models by type, brand and license.`, `${rides.length} modelos por tipo, marca y carnet.`) }, { href: "/e-scooters/", label: t("E-scooters", "Patinetes"), note: t("What each one really does, and the law.", "Lo que hace de verdad cada uno, y la normativa.") },
        { href: "/used/", label: t("Used vehicles", "Segunda mano"), note: t("Papers, inspection checklist and official recalls.", "Papeles, lista de revisión y llamadas a revisión oficiales.") }, { href: "/compare/", label: t("Comparison tool", "Comparador"), note: t(`${cars.length + rides.length} models on price, power, economy and size.`, `${cars.length + rides.length} modelos en precio, potencia, consumo y tamaño.`) }, { href: "/glossary/", label: t("Glossary", "Glosario"), note: t(`${glossary.count} words from ads and workshops.`, `${glossary.count} palabras de anuncios y talleres.`) },
        { href: "/guides/", label: t("Guides", "Guías"), note: t("Used-car checks, brakes, oil and timing systems.", "Revisar un usado, frenos, aceite y distribución.") }, { href: "/parts/", label: t("Components", "Componentes"), note: t("Engine, exterior and interior, explained for buyers.", "Motor, exterior e interior, explicados para quien compra.") }, { href: "/editorial-policy/", label: t("Editorial policy", "Política editorial"), note: t("How we handle accuracy, photos, corrections and advertising.", "Cómo tratamos los datos, las fotos, las correcciones y la publicidad.") }
    ], "/about/"))}
${close()}`
});
publish({
    path: "/contact/", title: t("Contact Engine Starters", "Contacto | Engine Starters"), description: t("Send Engine Starters a correction, a question or a partnership inquiry by email.", "Escribe a Engine Starters para corregir un dato, preguntar algo o proponer una colaboración."),
    trail: [[t("Home", "Inicio"), "/"], [t("Contact", "Contacto"), ""]],
    main: `${crumbs([[t("Home", "Inicio"), "/"], [t("Contact", "Contacto")]])}
<section class="wrap open"><div class="open__in"><h1>${t("Contact", "Contacto")}</h1><p class="lead">${t("Found a wrong figure, missing a car or want to work with us? Write to", "¿Has visto una cifra mal, falta un coche o quieres colaborar? Escribe a")} <a href="mailto:${MAIL}">${MAIL}</a> ${t("or use the form.", "o usa el formulario.")}</p></div></section>
<section class="section section--flush"><div class="wrap read"><form class="form" data-contact><div class="field"><label for="c-name">${t("Name", "Nombre")}</label><input id="c-name" name="name" type="text" required autocomplete="name"></div><div class="field"><label for="c-email">${t("Email", "Correo")}</label><input id="c-email" name="email" type="email" required autocomplete="email"></div><div class="field field--wide"><label for="c-subject">${t("Subject", "Asunto")}</label><input id="c-subject" name="subject" type="text" required></div><div class="field field--wide"><label for="c-message">${t("Message", "Mensaje")}</label><textarea id="c-message" name="message" required></textarea></div><div class="field--wide"><button class="btn" type="submit">${t("Open email draft", "Abrir el borrador")}${icon.arrow}</button><p class="note" style="margin-top:1rem" data-contact-status role="status">${t("This opens a draft in your own email app. Nothing is sent until you send it there.", "Se abre un borrador en tu programa de correo. No se envía nada hasta que lo mandes desde ahí.")}</p></div></form>
<aside class="aside"><div><h2>${t("Reporting a mistake?", "¿Has visto un error?")}</h2><p class="muted">${t("Include the page address, what is wrong and, if you have one, a source for the right figure.", "Pon la dirección de la página, qué está mal y, si la tienes, una fuente con la cifra correcta.")}</p></div></aside></div></section>`
});
const LEGAL = [["editorial-policy", t("Editorial policy", "Política editorial"), t("How Engine Starters handles accuracy, corrections, photos and advertising independence.", "Cómo trata Engine Starters los datos, las correcciones, las fotos y la publicidad.")], ["privacy", t("Privacy policy", "Política de privacidad"), t("What Engine Starters loads, what advertising providers may collect, and how the contact form and comparison links work.", "Qué carga Engine Starters, qué pueden recoger los proveedores de publicidad y cómo funcionan el formulario y los enlaces.")], ["terms", t("Terms and conditions", "Condiciones de uso"), t("The terms for using Engine Starters: general information, not professional advice, and figures that need confirming.", "Las condiciones para usar Engine Starters: información general, no consejo profesional, y cifras que hay que confirmar.")]];
for (const [slug, name, description] of LEGAL) {
    const contents = [];
    const text = read(`content/${t("", "es/")}legal/${slug}.html`).replace(/<h1>.*?<\/h1>\s*/, "")
        .replace(/<h2(?: id="([^"]+)")?>(.*?)<\/h2>/g, (_, given, label) => { const id = given || slugify(label); contents.push([id, label]); return `<h2 id="${id}">${label}</h2>`; });
    publish({
        path: `/${slug}/`, title: `${name} | Engine Starters`, description, trail: [[t("Home", "Inicio"), "/"], [name, ""]],
        main: `${crumbs([[t("Home", "Inicio"), "/"], [name]])}
<section class="wrap open"><div class="open__in"><h1 style="font-size:clamp(2.1rem,4.4vw,3.9rem)">${name}</h1></div></section>
<section class="section section--flush"><div class="wrap read"><div class="prose">${text}</div><aside class="aside"><nav class="toc" aria-label="${t("On this page", "En esta página")}" data-toc><h2>${t("On this page", "En esta página")}</h2>${contents.map(([id, label]) => `<a href="#${id}">${label}</a>`).join("")}</nav></aside></div></section>`
    });
}
publish({
    path: "/404.html", noindex: true, title: t("Page not found | Engine Starters", "Página no encontrada | Engine Starters"), description: t("This page does not exist. Search for a model, a brand or a guide, or start from one of our sections.", "Esta página no existe. Busca un modelo, una marca o una guía, o empieza por una sección."),
    // GitHub Pages only has one page for wrong addresses, so the English one hands over to the Spanish one.
    head: es ? "" : '<script>if(location.pathname.startsWith("/es/"))location.replace("/es/404.html")</script>\n',
    dark: true,
    main: `${scene({ name: t("This road ends here.", "Este camino acaba aquí."), wrap: true, ...sceneOf(byId["mazda.mx5"]), foot: `<p class="bay__lead">${t("The page has moved or never existed. Search for a model or pick a route below.", "La página se ha movido o nunca existió. Busca un modelo o elige un camino de los de abajo.")}</p><button class="btn" type="button" data-search>${icon.search}${t("Search the site", "Buscar en la web")}</button>` })}
<section class="section"><div class="wrap">${linkCards([{ href: "/cars/", label: t("Cars", "Coches"), note: t(`${cars.length} models.`, `${cars.length} modelos.`) }, { href: "/motorcycles/", label: t("Motorcycles", "Motos"), note: t(`${rides.length} models.`, `${rides.length} modelos.`) }, { href: "/e-scooters/", label: t("E-scooters", "Patinetes"), note: t("Comparison and law.", "Comparativa y normativa.") }, { href: "/used/", label: t("Used vehicles", "Segunda mano"), note: t("Checklist and recalls.", "Lista de revisión y llamadas.") }, { href: "/compare/", label: t("Compare", "Comparar"), note: t("Two or three, side by side.", "Dos o tres, cara a cara.") }, { href: "/guides/", label: t("Guides", "Guías"), note: t("Buying and looking after.", "Comprar y cuidar.") }], "/404.html")}</div></section>`
});

/* ---------- Cars in 3D ---------- */

const makers = new Set(turned.map((entry) => models[entry.id].by)).size;
const spun = pairs.filter((pair) => pair.every((entry) => models[entry.id] && entry.L));
const duels3d = [...starters.filter((pair) => spun.includes(pair)), ...spun].filter((pair, index, all) => all.indexOf(pair) === index).slice(0, 6);
const FIRST = 24;
const painted = turned.filter((entry) => models[entry.id].paint);
const heaviest = Math.max(...turned.map((entry) => models[entry.id].mb));
publish({
    path: "/cars/3d/", dark: true, scripts: ["/js/gallery.js"], image: photoOf(TURNED, "wide"),
    title: t(`${turned.length} Cars in 3D to Turn Around | Engine Starters`, `${turned.length} coches en 3D para girarlos | Engine Starters`),
    description: t(`Turn ${turned.length} cars around in 3D: from the front, the side, the back or above. Put two next to each other at the same scale to see which is bigger.`, `Gira ${turned.length} coches en 3D: por delante, de lado, por detrás o desde arriba. Pon dos juntos a la misma escala y mira cuál es más grande.`),
    trail: [[t("Home", "Inicio"), "/"], [t("Cars", "Coches"), "/cars/"], [t("Cars in 3D", "Coches en 3D"), ""]],
    main: `${scene({ trail: crumbs([[t("Home", "Inicio"), "/"], [t("Cars", "Coches"), "/cars/"], [t("Cars in 3D", "Coches en 3D")]]), name: t("Cars in 3D", "Coches en 3D"), ...sceneOf(TURNED), foot: `<p class="bay__lead">${t(`${turned.length} cars on a turning platform. Take hold of one with your finger or the mouse and turn it yourself, with its lights on or off.`, `${turned.length} coches sobre una plataforma que gira. Coge uno con el dedo o con el ratón y gíralo tú, con las luces encendidas o apagadas.`)}</p>${turner([TURNED.id], models[TURNED.id].uid, t(`Start with the ${TURNED.model}`, `Empieza por el ${TURNED.model}`), "")}` })}
${section(t("Two at the same scale.", "Dos a la misma escala."), `<div class="duels rail">${duels3d.map((pair) => `<a class="duel" href="https://sketchfab.com/3d-models/${models[pair[0].id].uid}" data-turn="${pair.map((entry) => entry.id)}"><div class="photo photo--two">${faces(pair)}</div><b>${or(esc(pair[0].name), esc(pair[1].name))}</b><span>${pair.map(size).join(t(" and ", " y "))}</span></a>`).join("")}</div>`, { lead: t("Side by side, each at its real length. Turn one and the other turns with it.", "Uno junto al otro, cada uno con su longitud real. Gira uno y el otro gira con él."), id: "scale" })}
${roomed.length ? section(t("A whole brand in one room.", "Una marca entera en una sala."), `<div class="logos logos--all">${roomed.map(({ brand, stand }) => `<a class="logo" href="/cars/${brand.slug}/#room"><img src="/images/logos/${brand.slug}.webp" alt="" loading="lazy" decoding="async"><span>${esc(brand.name)} <small>${t(`${stand.length} cars`, `${stand.length} coches`)}</small></span></a>`).join("")}</div>`, { lead: t(`We have every car of ${roomed.length} brands in 3D. They stand together in a gallery, each one under its own light, and you walk between them.`, `De ${roomed.length} marcas tenemos todos los coches en 3D. Están juntos en una galería, cada uno bajo su luz, y paseas entre ellos.`), id: "rooms" }) : ""}
<section class="section" id="cars"><div class="wrap"><div class="section__head"><h2>${t("Choose a car.", "Elige un coche.")}</h2></div>
<div class="finder" data-gallery-tools hidden><div class="field"><label for="turn-filter">${t("Brand or model", "Marca o modelo")}</label><input id="turn-filter" type="search" autocomplete="off"></div><div class="chips" role="group" aria-label="${t("Body style", "Carrocería")}"><button class="chip" type="button" data-shape="" aria-pressed="true">${t("All", "Todos")}</button>${["hatchback", "sedan", "crossover", "suv", "pickup", "sports", "convertible", "electric"].map((slug) => TYPES.find((type) => type.slug === slug)).filter((type) => type.list.some((entry) => models[entry.id])).map((type) => `<button class="chip" type="button" data-shape="${type.slug}" aria-pressed="false">${type.name}</button>`).join("")}</div></div>
<div class="styles" data-gallery data-first="${FIRST}">${turned.map((entry) => `<a class="style" href="https://sketchfab.com/3d-models/${models[entry.id].uid}" data-turn="${entry.id}" data-shapes="${entry.styles.join(" ")}"><div class="photo">${cut(entry, { alt: esc(entry.name), sizes: "(max-width: 760px) 46vw, 310px" })}</div><b>${esc(entry.name)}</b>${models[entry.id].shows ? `<span>${esc(models[entry.id].shows)}</span>` : ""}</a>`).join("")}</div>
<p class="note" data-gallery-none hidden>${t("No car in 3D matches that. Try another name or body style.", "Ningún coche en 3D coincide. Prueba con otro nombre u otra carrocería.")}</p>
<p style="margin-top:2.5rem" data-gallery-more hidden><button class="btn btn--line" type="button">${t(`Show all ${turned.length}`, `Ver los ${turned.length}`)}</button></p></div></section>
<section class="section surface" id="models"><div class="wrap"><div class="split"><h2>${t("Where the models come from", "De dónde salen los modelos")}</h2><div class="prose">
<p>${t(`We did not make them. ${makers} people published them on Sketchfab under a Creative Commons license, and you see them in Sketchfab's own viewer with the name of whoever uploaded each one. We do not keep a copy. For the lists, for the rooms with all the cars of a brand and for the moment each one takes to load, we took pictures of them, and those we do keep, with the name of the author and the same license. The platform under them is ours, and so are the light and the finish of most of them: we give the paint, the glass, the wheels and the tires the shine they have on a real car. The shapes are as published.`, `No los hemos hecho nosotros. Los han publicado ${makers} personas en Sketchfab con licencia Creative Commons, y los ves en el visor de Sketchfab con el nombre de quien subió cada uno. No guardamos ninguna copia. Para las listas, para las salas con todos los coches de una marca y para el rato que tarda en cargar cada uno, les hemos hecho fotos, y esas sí las guardamos, con el nombre del autor y la misma licencia. Es nuestra la plataforma que tienen debajo, y en casi todos también la luz y el acabado: damos a la pintura, los cristales, las llantas y los neumáticos el brillo que tienen en un coche de verdad. Las formas son las publicadas.`)}</p>
<p>${t(`${painted.length} of them were published in plain white: the ${esc(list(painted.map((entry) => entry.name)))}. The shape is the author's and the colors are ours.`, `${painted.length} se publicaron en blanco: ${esc(list(painted.map((entry) => entry.name)))}. La forma es del autor y los colores son nuestros.`)}</p>
<p>${t("They are for looking at, not for measuring. A model can have another trim, another year or details that are wrong. When we know it shows a different version, we say so under its name. The figures on each car's page do not come from the model.", "Son para mirar, no para medir. Un modelo puede tener otro acabado, ser de otro año o fallar en algún detalle. Cuando sabemos que enseña otra versión, lo ponemos debajo del nombre. Las cifras de la ficha de cada coche no salen del modelo.")}</p>
<p>${t(`Sketchfab receives your request when you open a car in 3D, or a page where the big cars load by themselves: the home page, the comparisons and those of a brand, a car or a body style. Each one downloads between 1 and ${heaviest} MB, so use Wi-Fi if your data is limited.`, `Sketchfab recibe tu visita cuando abres un coche en 3D, o una página donde los coches grandes se cargan solos: la portada, las comparaciones y las de una marca, un coche o una carrocería. Cada uno descarga entre 1 y ${heaviest} MB: mejor con wifi si tienes pocos datos.`)}</p>
<p>${t("Is one of them yours and you want it off this page? Write to", "¿Alguno es tuyo y no quieres que salga aquí? Escribe a")} <a href="mailto:${MAIL}">${MAIL}</a> ${t("and we will take it down.", "y lo quitamos.")} ${t("The full list is in the", "La lista completa está en los")} <a href="/photo-credits/#models">${t("credits", "créditos")}</a>.</p></div></div></div></section>`
});

/* ---------- Motorcycles ---------- */

ridePages();
scooterPages();
certificatePage();
usedPages();
taxPage();
studyPage();
learnPages();
homePage({ guides, guideCard, types: TYPES, turned });

/* ---------- Photo credits ---------- */

const authors = new Set([...Object.values(credits), ...Object.values(pictures), ...rides.map((entry) => entry.notes.credit)].map((credit) => credit.by)).size;
const photoCount = cars.length + rides.length + Object.keys(pictures).length;
const onSketchfab = [...turned, ...rides.filter((entry) => models[entry.id]), ...scooters.filter((entry) => models[entry.id])];
publish({
    path: "/photo-credits/", title: t("Photo Credits: Who Took Each One | Engine Starters", "Autores de las fotos | Engine Starters"),
    description: t(`The ${photoCount} photos on Engine Starters, with the photographer, the license and the original of each one.`, `Las ${photoCount} fotos de Engine Starters, con el autor, la licencia y el original de cada una.`),
    trail: [[t("Home", "Inicio"), "/"], [t("Photo credits", "Autores de las fotos"), ""]],
    main: `${crumbs([[t("Home", "Inicio"), "/"], [t("Photo credits", "Autores de las fotos")]])}
<section class="wrap open"><div class="open__in"><h1>${t("Photo credits", "Autores de las fotos")}</h1><p class="lead">${t(`The vehicles on this site are real. ${authors} photographers took these ${photoCount} photos and share them for free. Thank you to all of them.`, `Los vehículos de esta web son reales. ${authors} fotógrafos hicieron estas ${photoCount} fotos y las comparten gratis. Gracias a todos.`)}</p></div></section>
<section class="section section--flush"><div class="wrap">
<div class="prose" style="max-width:46rem"><h2>${t("What we changed", "Qué hemos cambiado")}</h2><p>${t("We cropped every photo, darkened and blurred what is behind the car, adjusted the light and hid license plates. In a few we also removed a sign or a passer-by behind the car. The cars themselves are as they were photographed.", "Recortamos todas las fotos, oscurecimos y desenfocamos lo que hay detrás del coche, ajustamos la luz y tapamos las matrículas. En algunas quitamos también un cartel o una persona que pasaba por detrás. Los coches están tal como se fotografiaron.")}</p><p>${t(`For the lists we also cut the vehicle out of its background. The ${flats.length} that have no free 3D model stand on the platform as a photo: we worked out where the photographer stood, so that the wheels touch the platform as they should and at the right size. It is not a 3D model, and that is why it does not turn. In the motorcycles we also evened out the color of the light and removed stands, signs and other vehicles that were in the way. Where one of them hid part of a wheel, we completed it with another part of the same wheel.`, `Para las listas, además, separamos el vehículo del fondo. Los ${flats.length} que no tienen un modelo 3D libre salen en la plataforma en una foto: calculamos desde dónde se hizo para que las ruedas se apoyen donde toca y a su tamaño. No es un modelo 3D y por eso no gira. En las motos también igualamos el color de la luz y quitamos soportes, carteles y otros vehículos que estorbaban. Si tapaban un trozo de rueda, lo completamos con otro trozo de la misma rueda.`)}</p><p>${t("Photos under a CC BY-SA license keep it: you can reuse our version on the same terms, with credit to the photographer. The photographers have no part in this site and do not endorse what it says.", "Las fotos con licencia CC BY-SA la conservan: puedes reutilizar nuestra versión con las mismas condiciones y citando al autor. Los fotógrafos no tienen relación con esta web ni avalan lo que dice.")}</p></div>
${brands.map((brand) => `<section class="credits" id="${brand.slug}"><h2>${esc(brand.name)}</h2><ul>${cars.filter((car) => car.b === brand.key).map((car) => `<li><img src="${photoOf(car, "thumb")}" width="360" height="240" alt="" loading="lazy" decoding="async"><div><b>${esc(car.model)}</b>${credits[car.id].shows ? `<span>${t("Shows the", "Muestra el")} ${esc(credits[car.id].shows)}</span>` : ""}<span>${t("Photo by", "Foto de")} ${esc(credits[car.id].by)}</span><span><a href="${esc(credits[car.id].page)}">Original ${t("on", "en")} ${credits[car.id].licence === "Unsplash" ? "Unsplash" : "Wikimedia Commons"}</a>, <a href="${LICENCE[credits[car.id].licence]}">${credits[car.id].licence === "Unsplash" ? t("Unsplash License", "Licencia de Unsplash") : credits[car.id].licence}</a></span></div></li>`).join("")}</ul></section>`).join("\n")}
<section class="credits" id="motorcycles"><h2>${t("Motorcycles", "Motos")}</h2><ul>${rides.map((entry) => `<li><img src="${photoOf(entry, "thumb")}" width="330" height="220" alt="" loading="lazy" decoding="async"><div><b>${esc(entry.name)}</b>${entry.notes.credit.shows ? `<span>${t("Shows the", "Muestra la")} ${ridePhoto(entry)}</span>` : ""}<span>${t("Photo by", "Foto de")} ${rideSource(entry)}</span></div></li>`).join("")}</ul></section>
<section class="credits" id="models"><h2>${t("3D models", "Modelos 3D")}</h2><p class="note">${t("Published on Sketchfab and shown in its viewer, most of them with our light and finish. We do not keep a copy. The cars on a white background in the lists, the ones in the room of each brand and the one you see while a model loads are pictures we took of them, under the same license.", "Publicados en Sketchfab y mostrados en su visor, casi todos con nuestra luz y nuestro acabado. No guardamos ninguna copia. Los coches sobre fondo blanco de las listas, los de la sala de cada marca y el que ves mientras carga un modelo son fotos que les hemos hecho, con la misma licencia.")}</p><ul class="credits__plain">${onSketchfab.map((entry) => { const model = models[entry.id]; return `<li><b>${esc(entry.name)}</b><span>${model.shows ? `${t("Shows the", "Muestra el")} ${esc(model.shows)}. ` : ""}${t("Published by", "Publicado por")} <a href="https://sketchfab.com/3d-models/${model.uid}">${esc(model.by)}</a>, <a href="https://creativecommons.org/licenses/${model.licence}/4.0/">CC ${model.licence.toUpperCase()} 4.0</a>${model.paint ? t(", colors by us", ", colores nuestros") : ""}</span></li>`; }).join("")}</ul></section>
<section class="credits" id="guides"><h2>${t("Guides and components", "Guías y componentes")}</h2><ul>${Object.entries(pictures).map(([name, credit]) => `<li><img src="/images/photos/${name}-640.webp" width="640" height="451" alt="" loading="lazy" decoding="async"><div><b>${esc(credit.alt)}</b><span>${t("Photo by", "Foto de")} ${esc(credit.by)}</span><span><a href="${esc(credit.page)}">${t("Original on Wikimedia Commons", "Original en Wikimedia Commons")}</a>, <a href="${LICENCE[credit.licence]}">${credit.licence}</a></span></div></li>`).join("")}</ul></section>
</div></section>`
});

/* ---------- Moved pages, search index, sitemap ---------- */

// GitHub Pages cannot redirect on the server, so each old address keeps a small page that goes on to the new one, with the cars that a shared comparison carries in its address.
const goesOn = (from, to, label) => write(from, `<!DOCTYPE html>
<html lang="${t("en", "es")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t("Page moved", "Página movida")} | Engine Starters</title>
<link rel="canonical" href="${full(to)}">
<script>location.replace(${JSON.stringify(place(to))} + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0; url=${place(to)}">
</head>
<body>
<h1>${t("This page has moved", "Esta página se ha movido")}</h1>
<p>${t("Continue to", "Sigue en")} <a href="${place(to)}">${esc(label)}</a>.</p>
</body>
</html>
`);
// The addresses from before the site had other vehicles (December 2026), in both languages, and the older ones, which only existed in English.
for (const [from, to] of json("content/moved.json")) goesOn(`${t("", "es/")}${from}`, to, named[to] || full(to));
if (!es) for (const [from, to, label] of json("content/redirects.json")) goesOn(from, to, label);
goesOn(t("motorcycles/types/classic/index.html", "es/motos/tipos/clasicas/index.html"), "/motorcycles/types/retro/", t("Retro motorcycles", "Motos retro"));

// What the search box finds besides the cars: [kind, name, address, other words, pictures].
const shot = (entry, index = 0) => cutOf(entry, index ? "r" : "l", true);
const small = (name) => `/images/photos/${name}-640.webp`;
const snap = (entry, index = 0) => (whole(entry) ? shot(entry, index) : photoOf(entry, "card"));
write(t("data/pages.json", "data/pages-es.json"), JSON.stringify([
    ["Page", t("What suits you?", "¿Qué te conviene?"), place("/choose/"), t("choose quiz help which car motorcycle scooter should i buy", "elegir ayuda test que coche moto patinete compro cual"), small("scooter-city")],
    ["Page", t("Compare", "Comparador"), place("/compare/"), t("comparison versus vs tool cars motorcycles", "comparar comparacion comparativa versus vs coches motos"), usual.map((entry, index) => shot(entry, index)).join()],
    ["Page", t("Find your car", "Busca tu coche"), place("/cars/find/"), t("cheap budget price monthly payment loan finder help choose family", "barato presupuesto precio cuota mensual prestamo financiar buscador ayuda elegir familia"), shot(first.found[0].car)],
    ["Page", t("Recalls by model and year", "Llamadas a revisión"), place("/used/recalls/"), t("recall defect safety free repair nhtsa takata", "llamada revision defecto fallo seguridad reparacion gratis dgt takata"), small("recall-workshop")],
    ["Page", t("Used car tax in Spain", "Valor de Hacienda e impuesto (ITP)"), place("/used/spain-tax/"), t("itp transfer tax spain value hacienda calculator autonomous community", "itp impuesto transmisiones patrimoniales hacienda tablas valor venal fiscal calculadora calcular transferencia modelo 620 621 comunidad autocaravana"), small("dash-keys")],
    ["Page", t("Inspection checklist", "Lista de revisión de un usado"), place("/used/checklist/"), t("used second hand check inspect buy private seller", "segunda mano usado ocasion comprobar revisar comprar particular"), small("key-handover")],
    ["Page", t("Cars", "Coches"), place("/cars/"), t("car auto automobile", "coche auto automovil turismo"), shot(TURNED)],
    ["Page", t("Motorcycles", "Motos"), place("/motorcycles/"), t("motorbike bike", "moto motocicleta"), small("bike-gauges")],
    ["Page", t("Motorcycle licenses", "Carnets de moto"), place("/motorcycles/licenses/"), t("a1 a2 am b license endorsement permit", "a1 a2 am b carnet carne permiso conducir licencia limitar"), small("helmet")],
    ["Page", t("Classic motorcycles", "Motos clásicas"), place("/motorcycles/classics/"), t("vintage old history antique century historic plates", "antigua antiguas historica historicas historia epoca siglo itv matricula moto"), snap(ride("honda.cb750four"))],
    ["Page", t("E-scooters", "Patinetes eléctricos"), place("/e-scooters/"), t("electric scooter xiaomi segway ninebot range", "patinete electrico vmp xiaomi segway ninebot cecotec smartgyro autonomia"), small("scooter-square")],
    ["Page", t("E-scooter law", "Normativa del patinete"), place("/e-scooters/law/"), t("rules helmet insurance sidewalk registration", "ley norma multa casco seguro acera matricula registro certificado vmp dgt"), small("scooter-parking")],
    ["Page", t("E-scooter certificate", "Certificado del patinete"), place("/e-scooters/certificate/"), t("certified list dgt vmp spain can my scooter ride plate 2027", "certificado certificados listado lista dgt vmp puede circular mi patinete placa 22 enero 2027 homologado"), small("scooter-wall")],
    ["Page", t("Used vehicles", "Segunda mano"), place("/used/"), t("second hand papers history title transfer", "usado ocasion papeles historial informe transferencia itv"), small("odometer")],
    ["Page", t("Glossary", "Glosario"), place("/glossary/"), t("dictionary words terms meaning", "diccionario palabras terminos significado"), small("dash-keys")],
    ["Page", t("Cars in 3D", "Coches en 3D"), place("/cars/3d/"), t("3d view turn around rotate model 360", "3d vista girar rotar modelo 360 tres dimensiones"), shot(TURNED)],
    ...brands.map((brand) => ["Brand", brand.name, place(`/cars/${brand.slug}/`), "", `/images/logos/${brand.slug}.webp`]), ...TYPES.map((type) => ["Body style", type.name, place(`/cars/types/${type.slug}/`), "", shot(type.face)]),
    ...rideMakers.map((maker) => ["Motorcycle brand", maker.name, place(maker.url), t("motorcycles motorbike", "motos moto"), snap(maker.list[0])]), ...rideTypes.map((type) => ["Motorcycle type", type.name, place(type.url), t("motorcycles motorbike", "motos moto"), snap(type.face)]),
    ...guides.map((guide) => ["Guide", guide.h1, place(`/guides/${guide.slug}/`), "", small(guide.image)]), ...PARTS.map(([slug, name, image]) => ["Component", name, place(`/parts/${slug}/`), "", small(image)]),
    ...[...pairs, ...ridePairs.map((entry) => entry.pair)].map((pair) => ["Comparison", `${pair[0].name} vs ${pair[1].name}`, place(pairUrl(pair)), t("compare comparison comparar", "comparar compare comparacion"), pair.map((entry, index) => shot(entry, index)).join()]),
    ...glossary.terms.map((term) => ["Term", term.name, `${place("/glossary/")}#${term.id}`]),
    ["Page", t("About", "Quiénes somos"), place("/about/")], ["Page", t("Contact", "Contacto"), place("/contact/")], ["Page", t("Editorial policy", "Política editorial"), place("/editorial-policy/")], ["Page", t("Photo credits", "Autores de las fotos"), place("/photo-credits/")]
]));

// What the menu shows (js/menu.js). It is asked for when someone opens it.
const way = (href, image, name, line) => ({ url: place(href), image, name, line });
const MENU_PAIRS = [...starters.slice(0, 4), ...RIDE_PAIRS.slice(0, 2)];
write(t("data/menu.json", "data/menu-es.json"), JSON.stringify({
    cars: cars.length, turned: turned.length, rooms: roomed.length, star: TURNED.id, hall: "porsche", scale: duels3d[0][0].id, compared: usual[0].id, lands: landsHere(),
    brands: brands.map((brand) => { const list = walkOrder(brand); return { slug: brand.slug, name: brand.name, land: brand.land, count: list.length, from: show("price", cheapestOf(list)), turned: list.filter((entry) => models[entry.id]).length, room: roomed.some((entry) => entry.brand === brand), face: list[0].id }; }),
    types: TYPES.map((type) => ({ slug: type.slug, name: type.name, face: type.face.id, count: type.list.length })),
    bikes: { count: rides.length, past: retired.length, face: photoOf(ride("yamaha.mt07"), "card"), types: rideTypes.map((type) => ({ url: place(type.url), name: type.name, image: photoOf(type.face, "card"), count: t(`${type.list.length} motorcycles`, `${type.list.length} motos`) })), brands: rideMakers.filter((maker) => maker.now.length).map((maker) => ({ url: place(maker.url), name: maker.name })) },
    scooters: [
        way("/e-scooters/", small("scooter-square"), t("Compare e-scooters", "Comparar patinetes"), t(`${scooters.length} models, with the range they keep at full speed.`, `${scooters.length} modelos, con la autonomía que les queda a tope.`)),
        way("/e-scooters/certificate/", small("scooter-wall"), t("Certificate in Spain", "¿Puede circular el tuyo?"), t("The official list, for January 22, 2027.", "El listado de la DGT, para el 22 de enero.")),
        way("/e-scooters/law/", small("scooter-parking"), t("The law", "Normativa"), t("Where you can ride, and what changed in 2026.", "Por dónde puedes ir, y qué cambió en 2026.")),
        way("/choose/?use=daily", small("scooter-city"), t("Is it for you?", "¿Es para ti?"), t("Six questions: e-scooter, 125 or car.", "Seis preguntas: patinete, 125 o coche."))
    ],
    used: [
        way("/used/checklist/", small("key-handover"), t("Inspection checklist", "Lista de revisión"), t("Point by point, with the reasons to walk away.", "Punto por punto, y cuándo dejarlo pasar.")),
        way("/used/recalls/", small("recall-workshop"), t("Recalls", "Llamadas a revisión"), t("Official ones, by model and year.", "Las oficiales, por modelo y año.")),
        way("/used/spain-tax/", small("dash-keys"), t("Tax in Spain", "Hacienda e ITP"), t("Its official value and what you pay in each region.", "Su valor oficial y lo que pagas en tu comunidad.")),
        way("/used/", small("odometer"), t("Papers and scams", "Papeles y timos"), t("What to ask for before you pay.", "Qué pedir antes de pagar."))
    ],
    pairs: MENU_PAIRS.map((pair) => ({ url: place(pair[0].kind ? compareUrl(pair).replace(/&amp;/g, "&").replace("?", "#") : pairUrl(pair)), name: or(pair[0].name, pair[1].name), images: pair.map((entry, index) => snap(entry, index)) })),
    guides: guides.map((guide) => ({ url: place(`/guides/${guide.slug}/`), name: GUIDE_NAME[guide.slug], image: guide.image })),
    parts: PARTS.map(([slug, name, image]) => ({ url: place(`/parts/${slug}/`), name, image }))
}));
console.log(`${t("English", "Spanish")}: ${written.length} pages, ${cars.length} cars, ${brands.length} brands`);
if (!es && process.env.SITE_LANG !== "en") process.exitCode = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, SITE_LANG: "es" }, stdio: "inherit" }).status;
// The sitemap says when the text of each page last changed, so a search engine knows what to read again. data/lastmod.json remembers it from one build to the next.
if (!es) {
    const file = new URL("../data/lastmod.json", import.meta.url);
    const known = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
    const now = new Date();
    const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
    const dates = Object.fromEntries(written.flatMap((address) => [address, inSpanish(address)]).map((address) => {
        const page = fs.readFileSync(new URL(`..${address}index.html`, import.meta.url), "utf8");
        const text = page.slice(page.indexOf("<main"), page.lastIndexOf("</main>")).replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
        const print = createHash("sha256").update(text).digest("hex").slice(0, 12);
        return [address, known[address]?.[0] === print ? known[address] : [print, today]];
    }));
    write("data/lastmod.json", `{\n${Object.entries(dates).map(([address, entry]) => `${JSON.stringify(address)}: ${JSON.stringify(entry)}`).join(",\n")}\n}\n`);
    write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.entries(dates).map(([address, [, date]]) => `  <url><loc>${SITE}${address}</loc><lastmod>${date}</lastmod></url>`).join("\n")}
</urlset>
`);
}
