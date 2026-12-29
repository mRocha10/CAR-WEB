// The motorcycle pages: the hub with its finder, the types, the brands, the licenses and one page for each model.
import fs from "node:fs";
import path from "node:path";
import { show, NONE } from "../js/specs.js";
import { es, t, number, list as and, dollars, euros, span, metric as units } from "../js/lang.js";
import { rivals } from "../js/rivals.js";
import { sizeText, seatText } from "../js/verdict.js";
import { compareUrl, models, root } from "./data.mjs";
import { esc, icon, button, turner, enlarger, thumb, faces, photoOf, crumbs, scene, cutout, local, faqData, more, carUrl, cut } from "./parts.mjs";
import { publish, section, verdicts, questions, close, linkCards, steps, title, trimmed } from "./kit.mjs";
import { siteOf } from "./car-page.mjs";
import { taxMore } from "./tax-page.mjs";

import { ordinal, place, standing, strips } from "./strips.mjs";
import { garage } from "./garage.mjs";
import { classicPages, centuryTeaser } from "./classic-pages.mjs";
import { rides, facing, onSale, retired, ride, rideTypes, makers, lands, say, byPrice, cost, ridePhoto, rideSource } from "./rides.mjs";

export const HOME = [t("Home", "Inicio"), "/"];
export const HUB = [t("Motorcycles", "Motos"), "/motorcycles/"];
const priced = (entry) => cost(entry) !== null;
// One that is no longer made has years where the others have a price.
export const price = (entry) => (entry.years ? span(entry.years) : priced(entry) || entry.price ? show("price", entry) : t("No price", "Sin precio"));
export const priceFact = (entry) => [entry.years ? (entry.years[1] ? t("Made", "Años") : t("Launched", "Salió en")) : t("Price", "Precio"), price(entry)];
const from = (list) => { const known = byPrice(list).filter(priced); return known.length ? show("price", known[0]) : null; };

// The opening of a page about a motorcycle: its name and a few words beside its photo, in the light.
export const opening = ({ trail, kicker = "", name, lead, src, alt, does = "", facts = [], credit = "" }) => `${crumbs(trail)}<section class="cover cover--ride"><div class="wrap"><div class="cover__in"><div class="cover__say"><h1>${kicker ? `<span>${esc(kicker)}</span> ` : ""}${esc(name)}</h1><p class="lead">${esc(lead)}</p>${does ? `<div class="bay__does">${does}</div>` : ""}</div><div class="cover__photo"><img src="${src}-wide.webp" srcset="${fs.existsSync(path.join(root, `${src}-640.webp`)) ? `${src}-640.webp 720w, ` : ""}${src}-card.webp 900w, ${src}-wide.webp 1440w" sizes="(max-width: 600px) 60vw, (max-width: 900px) 94vw, 56vw" width="1440" height="960" alt="${alt}" fetchpriority="high" decoding="async"></div></div>${facts.length ? `<dl class="ride__facts">${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>` : ""}${credit}</div></section>`;
export const base = (entry) => photoOf(entry, "wide").replace("-wide.webp", "");

const three = (entry) => (entry.years ? [price(entry), show("hp", entry), show("lbs", entry)] : [show("hp", entry), show("lbs", entry), price(entry)]).filter((text) => text !== NONE).join(", ");
export const rideCard = (entry, { data = false } = {}) => `<a class="style" href="${carUrl(entry)}"${data ? ` data-types="${entry.styles.join(" ")}" data-licence="${entry.licence}${entry.limited ? " A2" : ""}${entry.licence === "A1" ? " B" : ""}" data-price="${cost(entry) ?? entry.price ?? ""}" data-hp="${entry.hp ?? ""}" data-lbs="${entry.lbs ? Math.round(entry.lbs) : ""}" data-seat="${entry.seat ? entry.seat.toFixed(1) : ""}"` : ""}><div class="photo">${cut(entry, { alt: esc(entry.name), sizes: "(max-width: 760px) 46vw, 310px" })}</div><b>${esc(entry.name)}</b><span>${three(entry)}</span></a>`;
export const rideGrid = (list) => `<div class="styles">${list.map((entry) => rideCard(entry)).join("")}</div>`;

/* The table of a brand or a type */
export function rideTable(list, { withBrand = false } = {}) {
    const columns = [["price", t("Price", "Precio"), price], ["hp", t("Power", "Potencia"), (entry) => show("hp", entry)], ["lbs", t("Weight", "Peso"), (entry) => show("lbs", entry)], ["seat", t("Seat", "Asiento"), seatText], ["licence", t("License in Spain", "Carnet"), (entry) => entry.licence || NONE]];
    const LADDER = ["AM", "A1", "B", "A2", "A"];
    const value = (entry, key) => (key === "price" ? cost(entry) ?? entry.price ?? "" : key === "licence" ? LADDER.indexOf(entry.licence) : entry[key] ? +entry[key].toFixed(1) : "");
    const sortable = list.length > 2;
    const long = sortable && list.length > 15;
    return `<div class="chips picks" data-picks role="group" aria-label="${t("Figure to show", "Cifra que se ve")}">${columns.map(([key, label]) => `<button class="chip" type="button" data-pick-figure="${key}" aria-pressed="${key === "price"}">${label}</button>`).join("")}</div><div class="table-box${long ? " is-short" : ""}" data-figure="price"><table class="table models"${sortable ? " data-sortable" : ""}><thead><tr><th scope="col">${t("Model", "Modelo")}</th>${columns.map(([key, label]) => `<th scope="col"${sortable && key === "price" ? ' aria-sort="ascending"' : ""}>${sortable ? `<button type="button" data-sort="${key}">${label}</button>` : label}</th>`).join("")}<th scope="col"><span class="sr">${t("Shortlist", "Lista corta")}</span></th></tr></thead><tbody>${byPrice(list).map((entry) => `<tr><th scope="row"><div class="cell-car"><div class="cell-car__photo">${thumb(entry, "l", true)}</div><div><a href="${carUrl(entry)}">${esc(withBrand ? entry.name : entry.model)}</a><small>${esc(entry.engine)}</small></div></div></th>${columns.map(([key, label, text]) => `<td data-key="${key}" data-label="${label}" data-value="${value(entry, key)}">${text(entry)}</td>`).join("")}<td>${add(entry)}</td></tr>`).join("")}</tbody></table></div>${long ? `<button class="btn all" type="button" data-all>${t(`Show all ${list.length} models`, `Ver los ${list.length} modelos`)}</button>` : ""}`;
}
export const add = (entry) => `<button class="add" type="button" data-add="${entry.id}" aria-pressed="false" aria-label="${t(`Add ${esc(entry.name)} to comparison`, `Añadir ${esc(entry.name)} a la comparación`)}">${icon.plus}${icon.yes}<span>${t("Compare", "Comparar")}</span></button>`;
const NOTE = `<p class="note" style="margin-top:1.25rem">${t("Prices in dollars are the American list price, or the Spanish one converted when the bike is not sold in the United States; its page says which. Weights are ready to ride unless the page says otherwise. The photo may show another year or version, and the page says so.", "Precios de lista en España, con impuestos. Los que solo tienen precio en Estados Unidos salen en dólares. El peso es con todo lleno, salvo que la ficha diga otra cosa. La foto puede ser de otro año o versión, y la ficha lo dice.")}</p>`;

/* Licenses, as the Spanish rules put them (Reglamento General de Conductores, BOE-A-2009-9481) */
const LICENCE_SAY = {
    AM: t("In Spain it takes the AM, the one for mopeds, from the age of 15. Any other license works too.", "Hace falta el AM, el de ciclomotor, desde los 15 años. También vale cualquier otro carnet."),
    A1: t("In Spain the A1 is enough, from the age of 16. A car license (B) held for more than three years also works, but only inside Spain.", "Basta el A1, desde los 16 años. También vale el carnet de coche (B) si lo tienes desde hace más de tres años, pero solo dentro de España."),
    A2: t("In Spain it takes the A2, from the age of 18.", "Hace falta el A2, desde los 18 años."),
    A: t("In Spain it takes the full A license: from the age of 20, after two years with the A2.", "Hace falta el A: desde los 20 años y con dos años de A2."),
    limited: t("In Spain it takes the full A license. It leaves the factory with 70 kW or less, so it can also be restricted to 35 kW for the A2.", "Hace falta el A. De fábrica no pasa de 70 kW, así que también se puede limitar a 35 kW para llevarla con el A2."),
    B: t("It has three wheels, so in Spain a car license (B) is enough from the age of 21.", "Tiene tres ruedas, así que en España basta el carnet de coche (B) desde los 21 años.")
};
export const licenceSay = (entry) => `${entry.licence === "A" && entry.limited ? LICENCE_SAY.limited : LICENCE_SAY[entry.licence]}${t(" In the United States every state asks for a motorcycle endorsement, whatever its size.", "")}`;

/* ---------- One motorcycle ---------- */

const RANKS = es
    ? [["price", "Precio", "más barata", "el precio", true], ["lbs", "Peso", "más ligera", "el peso"], ["hp", "Potencia", "más potente", "la potencia", true], ["mpg", "Consumo", "que menos gasta", "el consumo"], ["seat", "Altura del asiento", "de asiento más bajo", "la altura del asiento", false, true, seatText]]
    : [["price", "Price", "cheapest", "price", true], ["lbs", "Weight", "lightest", "weight"], ["hp", "Power", "most powerful", "power", true], ["mpg", "Fuel economy", "most frugal", "fuel economy"], ["seat", "Seat height", "lowest", "seat height", false, true, seatText]];
const typeOf = (entry) => rideTypes.find((type) => type.slug === entry.shape);
const groupOf = (entry) => { const type = typeOf(entry); return { type, name: es ? { naked: "naked", sport: "deportivas", adventure: "trail", touring: "motos de turismo", cruiser: "custom", classic: "retro", "off-road": "motos de campo", scooter: "motos de tipo scooter", electric: "motos eléctricas" }[type.slug] : type.name.toLowerCase(), list: type.list }; };

function verdict(entry, ranks, group) {
    const own = ranks.filter((row) => row.key !== "seat").sort((a, b) => a.share - b.share);
    const strong = own.filter((row) => row.share <= 0.34).slice(0, 2);
    const weak = [...own].reverse().find((row) => row.share >= 0.66);
    const text = [];
    if (es) {
        const every = `las ${group.list.length} ${group.name} de esta web`;
        text.push(strong.length ? `Entre ${every}, es ${and(strong.map((row) => place(row.rank, row.word, true)))}.` : `Está en mitad de la tabla entre ${every}, sin ninguna cifra que destaque.`);
        if (weak) text.push(`Su punto flojo es ${weak.topic}: ${weak.rank === weak.of ? `la última de ${weak.of}` : `${weak.rank}.ª de ${weak.of}`}.`);
        return text.join(" ");
    }
    text.push(strong.length ? `Of the ${group.list.length} ${group.name} we list, it is ${and(strong.map((row) => place(row.rank, row.word)))}.` : `It sits in the middle of the ${group.list.length} ${group.name} we list, with no figure that stands out.`);
    if (weak) text.push(`Its weak point is ${weak.topic}: ${weak.rank === weak.of ? "the last" : ordinal(weak.rank)} of ${weak.of}.`);
    return text.join(" ");
}

export function against(entry, other) {
    const text = [];
    const both = es && entry.eur && other.eur;
    const [a, b] = both ? [entry.eur, other.eur] : [entry.price, other.price];
    const money = both ? euros : dollars;
    if (a && b && Math.abs(b - a) >= 50) text.push(`${money(Math.abs(b - a))} ${b > a ? t("more", "más") : t("less", "menos")}`);
    if (entry.hp && other.hp && Math.abs(other.hp - entry.hp) >= 1.5) text.push(es ? `${number(Math.abs(units.cv(other.hp) - units.cv(entry.hp)))} CV ${other.hp > entry.hp ? "más" : "menos"}` : `${Math.round(Math.abs(other.hp - entry.hp))} hp ${other.hp > entry.hp ? "more" : "less"}`);
    if (entry.lbs && other.lbs && entry.dry === other.dry && Math.abs(other.lbs - entry.lbs) >= 6) text.push(es ? `${number(Math.abs(units.kg(other.lbs) - units.kg(entry.lbs)))} kg ${other.lbs > entry.lbs ? "más" : "menos"}` : `${Math.round(Math.abs(other.lbs - entry.lbs))} lb ${other.lbs > entry.lbs ? "heavier" : "lighter"}`);
    return text.length ? `${text.join(", ")}.` : t("Almost the same figures.", "Cifras casi iguales.");
}

// How far a tank goes on paper: the size of the tank and the official economy.
const tankful = (entry) => { const { tank, l100 } = entry.notes.raw; return tank && l100 ? Math.round(tank / l100 * 100 / 10) * 10 : null; };
const distance = (km) => (es ? `${number(km)} km` : `${number(Math.round(km / 1.609344 / 5) * 5)} mi`);

export const specs = (entry) => {
    const { raw } = entry.notes;
    const far = tankful(entry);
    return [
        [t("Engine and gearbox", "Motor y cambio"), [[t("Engine", "Motor"), entry.engine], [t("Power", "Potencia"), show("hp", entry)], [t("Torque", "Par motor"), show("torque", entry)], [t("Transmission", "Cambio"), entry.gearbox], [t("Power for its weight", "Potencia para lo que pesa"), show("ratio", entry)]]],
        [t("Economy", "Consumo y autonomía"), entry.ev ? [[t("Range", "Autonomía"), entry.range ? `${show("range", entry)}${raw.test ? ` (${t(raw.test, "EPA, en ciudad")})` : ""}` : NONE], [t("Battery", "Batería"), entry.tank?.replace(/ battery|batería de /, "")], [t("Top speed", "Velocidad máxima"), show("top", entry)]] : [[t("Fuel economy", "Consumo"), entry.mpg ? show("mpg", entry) : t("Not published", "No publicado")], [t("Tank", "Depósito"), entry.tank], [t("On a full tank", "Con el depósito lleno"), far ? t(`About ${distance(far)}`, `Unos ${distance(far)}`) : NONE], [t("Top speed", "Velocidad máxima"), show("top", entry)]]],
        [t("Size", "Medidas"), [[t("Seat height", "Altura del asiento"), entry.seat ? seatText(entry) : t("Not published", "No publicada")], [t("Weight", "Peso"), entry.lbs ? `${show("lbs", entry)}${entry.dry ? t(", without fuel", ", sin gasolina") : ""}` : NONE], [t("Size", "Medidas"), entry.L ? sizeText(entry) : t("Not published", "No publicadas")]]],
        [entry.years ? t("Years and license", "Años y carnet") : t("Price and license", "Precio y carnet"), [priceFact(entry), [t("Version", "Versión"), entry.version], [t("License in Spain", "Carnet"), entry.licence && `${entry.licence}${entry.limited ? t(", or A2 if restricted", ", o A2 si se limita") : ""}`]]]
    ].map(([head, list]) => [head, list.filter(([, value]) => value && value !== NONE)]);
};

export function sources(entry) {
    const { sources: list, raw, credit } = entry.notes;
    const seen = {};
    const links = list.map((url) => { const name = siteOf(url); seen[name] = (seen[name] || 0) + 1; return `<li><a href="${esc(url)}" rel="nofollow">${esc(name)}${seen[name] > 1 ? `, ${t("page", "página")} ${seen[name]}` : ""}</a></li>`; });
    const gone = [!raw.kw && t("power", "la potencia"), !raw.kg && t("weight", "el peso"), !raw.l100 && !raw.ev && t("fuel economy", "el consumo"), !raw.nm && t("torque", "el par motor"), !raw.seat && t("seat height", "la altura del asiento"), !raw.size?.[0] && t("size", "las medidas")].filter(Boolean);
    const notes = [
        t(`The figures are for one version: ${entry.version}.`, `Las cifras son de una versión concreta: ${entry.version}.`),
        entry.years ? t("It is no longer sold new, so we give no price: what one is worth depends on its condition, its papers and how original it is.", "Ya no se vende nueva, así que no damos precio: lo que vale una depende de su estado, de los papeles y de lo original que sea.") : "",
        raw.was ? t(`It is not in the Spanish price list now. The last price we found is €${number(raw.was[0])}, from ${raw.was[1]}.`, `Ahora no tiene precio de lista en España. El último que hemos encontrado es de ${number(raw.was[0])} €, en ${raw.was[1]}.`) : "",
        !entry.years && !raw.eur && !raw.usd && !raw.was ? t("We have not found its price.", "No hemos encontrado su precio.") : "",
        !entry.years && !raw.eur && raw.usd && es ? "No hemos encontrado su precio en España, así que damos el de Estados Unidos, en dólares y sin impuestos." : "",
        !raw.usd && raw.eur && !es ? `We have no American price for it. We converted its list price in Spain, €${number(raw.eur)} with tax, so it is a rough guide.` : "",
        entry.dry ? t("The maker only gives its weight without fuel. Full, it weighs some 20 to 35 lb more, so do not compare it directly with the ones measured ready to ride.", "La marca solo da el peso sin gasolina. Con el depósito lleno son unos 10 a 16 kg más, así que no la compares sin más con las que se pesan llenas.") : "",
        entry.kwh && entry.ev ? t("The electricity it uses is our own sum, from the battery and the range.", "El gasto de luz es una cuenta nuestra, con la batería y la autonomía.") : "",
        gone.length ? t(`We found no reliable figure for its ${and(gone)}, so we leave ${gone.length > 1 ? "them" : "it"} out.`, `No hemos encontrado una cifra fiable de ${and(gone)}, así que no la damos.`) : "",
        credit.shows ? t(`The photo shows the ${say(credit.shows)}.`, `La foto muestra la ${say(credit.shows)}.`) : t("The year or color in the photo may not be the one of the figures.", "El año o el color de la foto puede no ser el de las cifras.")
    ].filter(Boolean);
    return `<div class="split" id="sources"><h2>${t("Where the figures come from", "De dónde salen las cifras")}</h2><div class="sources"><ul class="sources__links">${links.join("")}</ul>${notes.map((text) => `<p>${esc(text)}</p>`).join("")}<p>${t("Photo by", "Foto de")} ${rideSource(entry)}, ${t("cropped.", "recortada.")}</p><p>${t("Found a mistake?", "¿Has visto un error?")} <a href="/contact/">${t("Tell us", "Dínoslo")}</a> ${t("and we will check it.", "y lo revisamos.")}</p></div></div>`;
}

function ridePage(entry) {
    const group = groupOf(entry);
    const wet = { name: group.name, list: group.list.filter((other) => Boolean(other.dry) === Boolean(entry.dry)) };
    const ranks = standing(entry, group, RANKS, (key) => (key === "lbs" ? wet : null));
    // First the ones it has a page with, then the closest.
    const met = facing(entry);
    const near = [...new Set([...met, ...rivals(entry, onSale, 6)])].slice(0, met.length > 3 ? 6 : 3);
    const family = rides.filter((other) => other.slug === entry.slug && other !== entry);
    const maker = makers.find((other) => other.slug === entry.slug);
    const { text } = entry.notes;
    const path = carUrl(entry);
    const trail = [HOME, HUB, ...(maker.list.length > 1 ? [[entry.brand, maker.url]] : []), [entry.model, ""]];
    const facts = [priceFact(entry), [t("Power", "Potencia"), show("hp", entry)], [t("Weight", "Peso"), show("lbs", entry)], [t("Seat", "Asiento"), entry.seat ? seatText(entry) : NONE], [t("License in Spain", "Carnet"), entry.licence]].filter(([, value]) => value !== NONE);
    const staged = models[entry.id] || entry.relief; // it opens on the platform
    const does = `${entry.relief ? enlarger(entry, t("Enlarge", "Ampliar"), "") : ""}${models[entry.id] ? turner([entry.id], models[entry.id].uid, t("In 3D", "En 3D"), "") : ""}${button(`/compare/?c1b=${entry.b}&amp;c1m=${entry.m}`, t("Compare this motorcycle", "Comparar esta moto"), staged ? " btn--line" : "")}`;
    const short = t(`${entry.name}: Price, Power, Weight and Rivals`, `${entry.name}: precio, potencia, peso y rivales`);
    publish({
        path, trail, dark: Boolean(staged), image: photoOf(entry, "wide"), cls: "car-page",
        title: title(`${short} | Engine Starters`, short, `${entry.name} | Engine Starters`, entry.name),
        description: trimmed(`${entry.name}: ${price(entry)}, ${show("hp", entry)}, ${show("lbs", entry)}${entry.seat ? t(`, seat at ${seatText(entry)}`, `, asiento a ${seatText(entry)}`) : ""}. ${t(`Who it suits, the license it takes in Spain and its rivals.`, `Para quién es, qué carnet pide y sus rivales.`)}`),
        main: `${staged
            ? scene({ trail: crumbs(trail.map(([name, href]) => [name, href || undefined])), kicker: entry.brand, name: entry.model, photo: { cut: entry.alone, wide: photoOf(entry, "wide"), tall: photoOf(entry, "wide") }, alt: ridePhoto(entry), live: entry, foot: `<dl>${facts.slice(0, 4).map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl><div class="bay__does">${does}</div>` })
            : opening({ trail: trail.map(([name, href]) => [name, href || undefined]), kicker: entry.brand, name: entry.model, lead: say(text.say), src: base(entry), alt: ridePhoto(entry), does, facts })}
${local({ name: entry.model, hop: family.length ? { label: t(`Go to another ${entry.brand}`, `Ir a otra ${entry.brand}`), list: [entry, ...family].sort((a, b) => a.model.localeCompare(b.model, "en", { numeric: true })).map((other) => [other.model, other === entry ? "" : carUrl(other), price(other), thumb(other)]) } : null, links: [["rank", t("Ranking", "Posición")], ["who", t("Who it is for", "Para quién")], ["specs", t("All figures", "Cifras")], ["rivals", t("Rivals", "Rivales")], ["sources", t("Sources", "Fuentes")]], action: add(entry) })}
<section class="section" id="rank"><div class="wrap">${staged ? `<p class="say">${esc(say(text.say))}</p><p class="lead">${esc(verdict(entry, ranks, group))}</p>` : `<p class="say">${esc(verdict(entry, ranks, group))}</p>`}
<div class="rank__head"><h2>${t("Against the other", "Frente a las demás")} ${group.name}</h2><p class="muted">${t("Each dot is a motorcycle. Further right is better.", "Cada punto es una moto. Más a la derecha, mejor.")}</p></div>
${strips(entry, ranks)}</div></section>
${section(t("Who it is for", "Para quién es"), `${verdicts(text.yes.map((item) => ({ text: say(item) })), t("Buy it if", "Cómprala si"), text.no.map((item) => ({ text: say(item) })), t("Look elsewhere if", "Mira otra si"))}<div class="licence"><b>${entry.licence}</b><p>${licenceSay(entry)} ${more("/motorcycles/licenses/", t("How licenses work", "Cómo van los carnets"))}</p></div>${taxMore(entry) ? `<p class="mores">${taxMore(entry)}</p>` : ""}`, { cls: "surface", id: "who" })}
<section class="section" id="specs"><div class="wrap"><div class="section__head"><h2>${t("All the figures", "Todas las cifras")}</h2></div><div class="specs">${specs(entry).map(([head, list]) => `<div><h3>${head}</h3><dl class="spec">${list.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl></div>`).join("")}</div></div></section>
<section class="section surface" id="rivals"><div class="wrap"><div class="section__head section__head--split"><h2>${t("Look at these too", "Mira también estas")}</h2><p class="lead">${t(`The ones people weigh against it. What each one gives and takes against the ${esc(entry.model)}:`, `Las que más se comparan con ella. Qué da y qué quita cada una frente a la ${esc(entry.model)}:`)}</p></div><div class="duels rail">${near.map((other) => `<a class="duel" href="${compareUrl([entry, other])}"><div class="photo">${cut(other, { alt: esc(other.name), sizes: "(max-width: 760px) 92vw, 410px" })}</div><b>${esc(other.name)}</b><span>${against(entry, other)}</span><em class="more">${t("Compare the two", "Comparar las dos")}${icon.arrow}</em></a>`).join("")}</div></div></section>
<section class="section"><div class="wrap">${sources(entry)}</div></section>
${family.length ? section(t(`More from ${esc(entry.brand)}`, `Más motos de ${esc(entry.brand)}`), `<div class="styles rail">${family.slice(0, 8).map((other) => rideCard(other)).join("")}</div>${maker.list.length > 1 ? `<p class="mores">${more(maker.url, t(`Everything about ${esc(entry.brand)}`, `Todo sobre ${esc(entry.brand)}`))}</p>` : ""}`, { cls: "surface" }) : section(t(`More ${group.name}`, `Más ${group.name}`), rideGrid(byPrice(group.list.filter((other) => other !== entry)).slice(0, 4)), { cls: "surface" })}`
    });
}

/* ---------- Types ---------- */

const typeCard = (type) => `<a class="style" href="${type.url}"><div class="photo">${cut(type.face, { alt: esc(type.face.name), sizes: "(max-width: 760px) 46vw, 310px" })}</div><b>${type.name}</b><span>${type.list.length} ${t("models", "modelos")}${from(type.list) ? `, ${t("from", "desde")} ${from(type.list)}` : ""}</span></a>`;
const typeGrid = `<div class="styles styles--ten">${rideTypes.map(typeCard).join("")}<a class="style" href="/motorcycles/classics/"><div class="photo">${cut(ride("ducati.916"), { alt: "Ducati 916", sizes: "(max-width: 760px) 46vw, 260px" })}</div><b>${t("Classics", "Clásicas")}</b><span>${t(`${retired.length} models, from 1885`, `${retired.length} modelos, desde 1885`)}</span></a></div>`;

function typePage(type) {
    const { text, list, name } = type;
    const trail = [HOME, HUB, [t("Types", "Tipos"), "/motorcycles/types/"], [name, ""]];
    const faq = text.faq.map(([q, a]) => ({ q: say(q), a: say(a) }));
    publish({
        path: type.url, ads: true, trail, image: photoOf(type.face, "wide"), data: [faqData(faq)],
        title: es ? title(`${name}: ${list.length} motos comparadas | Engine Starters`, `${name} comparadas | Engine Starters`) : title(`${name}: ${list.length} Models Compared | Engine Starters`, `${name} Compared | Engine Starters`),
        description: trimmed(t(`${name} compared on price, power, weight and seat height: who they suit, what they are like to live with and ${list.length} models side by side.`, `${es && type.slug === "scooter" ? "Scooters comparados" : `Motos ${name.toLowerCase().replace("motos ", "")} comparadas`} en precio, potencia, peso y altura del asiento: a quién le van, cómo se vive con una y ${list.length} modelos cara a cara.`)),
        main: `${opening({ trail: [...trail.slice(0, -1), [name]], name, lead: say(text.lead), src: base(type.face), alt: ridePhoto(type.face), does: button("#models", t(`See ${list.length} models`, `Ver ${list.length} modelos`)) })}
${local({ name, hop: { label: t("Go to another type", "Ir a otro tipo"), list: rideTypes.map((other) => [other.name, other === type ? "" : other.url, `${other.list.length}`, thumb(other.face)]) }, links: [["models", t("Models", "Modelos")], ["fit", t("Who they suit", "A quién le van")], ["living", t("Living with one", "El día a día")], ["faq", t("Questions", "Preguntas")]] })}
${section(t(`${name} to compare`, `${name} para comparar`), `${rideTable(list, { withBrand: true })}${NOTE}`, { id: "models", lead: t("Sort by the figure that matters to you, then add up to three to compare.", "Ordena por la cifra que te importe y añade hasta tres para comparar.") })}
${section(t("Who they suit", "A quién le van"), verdicts(text.yes.map((item) => ({ text: say(item) })), t("A good fit if", "Van bien si"), text.no.map((item) => ({ text: say(item) })), t("Think twice if", "Piénsalo si")), { cls: "surface", id: "fit" })}
${section(t("Living with one", "El día a día"), `<div class="rows">${text.live.map(([[head], [body]]) => [head, body]).length ? text.live.map(([head, body]) => `<div class="row"><h3>${esc(say(head))}</h3><div><p>${esc(say(body))}</p></div></div>`).join("") : ""}</div>`, { id: "living" })}
${questions(faq, t("Common questions", "Preguntas frecuentes"), "surface", "faq")}
${section(t("Other types", "Otros tipos"), `<div class="styles rail">${rideTypes.filter((other) => other !== type).slice(0, 7).map(typeCard).join("")}</div>`)}
${close(type.face)}`
    });
}

/* ---------- Brands ---------- */

const makerCard = (maker) => { const face = maker.list[0]; return `<a class="style" href="${maker.url}"><div class="photo">${cut(face, { alt: esc(face.name), sizes: "(max-width: 760px) 46vw, 310px" })}</div><b>${esc(maker.name)}</b><span>${maker.list.length === 1 ? t("1 motorcycle", "1 moto") : t(`${maker.list.length} motorcycles`, `${maker.list.length} motos`)}${from(maker.list) ? `, ${t("from", "desde")}\u00a0${from(maker.list)}` : ""}</span></a>`; };
export const makerFace = (maker) => maker.list[0];

const rank = (entry) => (models[entry.id] ? 0 : entry.relief ? 1 : 2);
function makerPage(maker) {
    const { name, list, now, old, text, url } = maker;
    const trail = [HOME, HUB, [name, ""]];
    const face = maker.list[0];
    // The ones on the platform first, and in 3D before the ones in a photo.
    const parade = [...byPrice(now).sort((a, b) => rank(a) - rank(b)), ...[...old].sort((a, b) => rank(a) - rank(b))];
    const types = rideTypes.map((type) => [type, now.filter((entry) => entry.styles.includes(type.slug)).length]).filter(([, count]) => count);
    const cars = carsOf[maker.slug];
    const pairsHere = byPrice(now.length ? now : old).slice(0, 6).map((entry) => [entry, rivals(entry, rides, 6).find((other) => other.b !== entry.b)]).filter(([, other]) => other).slice(0, 3);
    publish({
        path: url, ads: true, trail, dark: true, scripts: ["/js/showroom.js"], image: photoOf(face, "wide"),
        title: !now.length ? title(t(`${name} Motorcycles: History and Classic Models | Engine Starters`, `Motos ${name}: historia y modelos clásicos | Engine Starters`), t(`${name} Motorcycles | Engine Starters`, `Motos ${name} | Engine Starters`)) : es ? title(`Motos ${name}: ${list.length} modelos y precios | Engine Starters`, `Motos ${name} | Engine Starters`) : title(`${name} Motorcycles: ${list.length} Models and Prices | Engine Starters`, `${name} Motorcycles | Engine Starters`),
        description: trimmed(!now.length ? t(`${name}: the story of the brand and ${list.length} of its motorcycles, with years, power, weight and what to check if you buy one.`, `${name}: la historia de la marca y ${list.length} de sus motos, con años, potencia, peso y qué mirar si compras una.`) : t(`${list.length} ${name} motorcycles with price, power, weight and seat height. What the brand does well, what to check and which rivals to look at.`, `${list.length} motos ${name} con precio, potencia, peso y altura del asiento. Qué hace bien la marca, qué mirar y con qué rivales compararla.`)),
        main: `${garage({ name, title: t(`${name} motorcycles`, `Motos ${name}`), trail: crumbs([...trail.slice(0, -1), [name]].map(([label, href]) => [label, href || undefined])), list: parade, alt: ridePhoto, price, facts: (entry) => [priceFact(entry), [t("Power", "Potencia"), show("hp", entry)], [t("Weight", "Peso"), show("lbs", entry)], [t("Seat", "Asiento"), entry.seat ? seatText(entry) : NONE]].filter(([, value]) => value !== NONE) })}
${local({ name: t(`${name} motorcycles`, `Motos ${name}`), hop: { label: t("Go to another brand", "Ir a otra marca"), list: makers.map((other) => [other.name, other === maker ? "" : other.url, `${other.list.length}`]) }, links: [...(now.length ? [["models", t("Models", "Modelos")]] : []), ...(old.length ? [["past", t("Its history", "Las de antes")]] : []), ["know", t("The brand", "La marca")], ...(pairsHere.length ? [["rivals", t("Rivals", "Rivales")]] : [])] })}
<section class="section walk__say"><div class="wrap"><p class="say">${esc(say(text.say))}</p><dl class="glance">${[[now.length ? t("Making motorcycles since", "Hace motos desde") : t("First motorcycle", "Primera moto"), maker.since], [t("Country", "País"), lands[maker.land]], [t("Models here", "Modelos aquí"), list.length], ...(from(now) ? [[t("From", "Desde"), from(now)]] : [])].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl></div></section>
${now.length ? section(old.length ? t("On sale today", "A la venta") : t("The motorcycles", "Las motos"), rideGrid(byPrice(now)), { id: "models", lead: types.length > 1 ? t(`From the cheapest to the most expensive: ${and(types.slice(0, 4).map(([type, count]) => `${count} ${type.name.toLowerCase()}`))}.`, `De la más barata a la más cara. Hay de ${types.length} tipos.`) : "" }) : ""}
${now.length > 1 ? section(t("Figure by figure", "Cifra a cifra"), `${rideTable(now)}${NOTE}`) : ""}
${old.length ? section(t("The ones that made its name", "Las que hicieron su nombre"), `${rideGrid(old)}<p class="mores">${more("/motorcycles/classics/", t("A century of motorcycles", "Un siglo de motos"))}</p>`, { id: "past", cls: now.length > 1 ? "surface" : "", lead: t("They are no longer sold new. Each one tells why it matters and what to check if you buy it.", "Ya no se venden nuevas. Cada una cuenta por qué importa y qué mirar si la compras.") }) : ""}
${section(t(`What to know about ${esc(name)}`, `Lo que hay que saber de ${esc(name)}`), `<div class="know know--wide">${[[t("What it does well", "Lo que hace bien"), text.good], [t("Where to be careful", "Dónde ir con cuidado"), text.care], [t("A short history", "Un poco de historia"), text.story]].map(([head, body]) => `<div><h3>${head}</h3><p>${esc(say(body))}</p></div>`).join("")}</div>${cars ? `<p class="mores">${more(`/cars/${cars}/`, t(`${esc(name)} also makes cars`, `${esc(name)} también hace coches`))}</p>` : ""}`, { cls: "surface", id: "know" })}
${pairsHere.length ? section(t("Against its rivals", "Frente a sus rivales"), `<div class="duels rail">${pairsHere.map(rideDuel).join("")}</div>`, { id: "rivals" }) : ""}
${close(face)}`
    });
}
// Four brands make both cars and motorcycles.
const carsOf = { bmw: "bmw", honda: "honda", suzuki: "suzuki", peugeot: "peugeot" };
export const rideDuel = (pair) => `<a class="duel" href="${compareUrl(pair)}"><div class="photo photo--two">${faces(pair)}</div><b>${esc(pair[0].name)} ${t("or", "o")} ${esc(pair[1].name)}</b><span>${pair.map((entry) => (entry.years ? span(entry.years) : entry.price ? show("price", entry, pair) : t("No price", "Sin precio"))).join(` ${t("against", "frente a")} `)}</span></a>`;

/* ---------- Licenses ---------- */

const count = (test) => onSale.filter(test).length;
const LADDER = [
    { key: "AM", age: 15, name: t("Mopeds", "Ciclomotores"), limit: t("Up to 50 cc and 45 km/h", "Hasta 50 cc y 45 km/h"), text: t("Two or three wheels, at the pace of the city. Passengers only from the age of 18.", "Dos o tres ruedas, al ritmo de la ciudad. Pasajeros, solo desde los 18 años.") },
    { key: "A1", age: 16, name: t("Small motorcycles", "Motos pequeñas"), limit: t("Up to 125 cc and 11 kW (15 hp)", "Hasta 125 cc y 11 kW (15 CV)"), text: t("With no more than 0.1 kW for each kilogram. A car license more than three years old is enough for them, inside Spain.", "Con un máximo de 0,1 kW por cada kilo. Para estas basta el carnet de coche con más de tres años, dentro de España."), list: count((entry) => entry.licence === "A1") },
    { key: "A2", age: 18, name: t("Medium motorcycles", "Motos medias"), limit: t("Up to 35 kW (47 hp)", "Hasta 35 kW (48 CV)"), text: t("With no more than 0.2 kW for each kilogram. A bigger one can be restricted, if it left the factory with 70 kW or less.", "Con un máximo de 0,2 kW por cada kilo. Una mayor se puede limitar, si de fábrica no pasa de 70 kW."), list: count((entry) => entry.licence === "A2" || entry.licence === "A1" || entry.limited) },
    { key: "A", age: 20, name: t("Any motorcycle", "Cualquier moto"), limit: t("No limit", "Sin límite"), text: t("You need two years with the A2 and a course. There is no exam to go from one to the other.", "Hacen falta dos años de A2 y un curso. Para pasar de uno a otro no hay examen."), list: count((entry) => entry.licence !== "B") }
];
const ladder = `<ol class="ladder">${LADDER.map((step) => `<li><b class="ladder__key">${step.key}</b><div><h3>${step.name}</h3><p class="ladder__limit">${step.limit}</p><p>${step.text}</p></div><p class="ladder__age"><b>${step.age}</b> ${t("years old", "años")}</p>${step.list ? `<a class="more" href="/motorcycles/?licence=${step.key}#find">${t(`${step.list} here`, `${step.list} aquí`)}${icon.arrow}</a>` : "<span></span>"}</li>`).join("")}</ol>`;
const licenceFaq = [
    { q: t("Can I ride a 125 with a car license?", "¿Puedo llevar una 125 con el carnet de coche?"), a: t("In Spain, yes, if you have had it for more than three years. It only works inside Spain, and only with motorcycles an A1 could ride: up to 125 cc and 11 kW. Other European countries have their own rules.", "En España, sí, si lo tienes desde hace más de tres años. Solo vale dentro de España y solo para motos que se llevan con el A1: hasta 125 cc y 11 kW.") },
    { q: t("Can I go straight to the A license?", "¿Puedo sacarme el A directamente?"), a: t("Not in Spain. You need the A2 for at least two years and then a course.", "En España, no. Necesitas tener el A2 desde hace dos años como mínimo y hacer un curso.") },
    { q: t("What is a restricted motorcycle?", "¿Qué es una moto limitada?"), a: t("One whose power has been brought down to 35 kW so that an A2 can ride it. It is only legal when the original has 70 kW or less, and the change has to appear in its papers.", "Una a la que se le baja la potencia a 35 kW para llevarla con el A2. Solo es legal si la original no pasa de 70 kW, y el cambio tiene que constar en la documentación.") },
    { q: t("What do I need in the United States?", "¿Qué hace falta en otros países?"), a: t("A motorcycle endorsement on your license, called class M in most states. The size of the engine matters little, and many states waive the riding test if you pass a safety course. Check with the motor vehicle office of your state.", "En la Unión Europea existen los mismos carnets, AM, A1, A2 y A, aunque cada país cambia alguna edad y no reconoce el B para las 125. En América cada país tiene sus reglas: pregunta en tráfico antes de comprar.") }
];
function licences() {
    const trail = [HOME, HUB, [t("Licenses", "Carnets"), ""]];
    publish({
        path: "/motorcycles/licenses/", ads: true, trail, data: [faqData(licenceFaq)], image: "/images/photos/bike-gauges-1216.webp",
        title: t("Motorcycle Licenses in Spain and the US | Engine Starters", "Carnets de moto: AM, A1, A2, A y B | Engine Starters"),
        description: t("Which license each motorcycle needs in Spain, from which age and with which limits, and how it works in the United States, with the official text.", "Qué moto puedes llevar con el AM, el A1, el A2, el A o el carnet de coche: edades, límites de potencia y peso, con el texto oficial del BOE."),
        main: `${crumbs([HOME, HUB, [t("Licenses", "Carnets")]])}
<section class="wrap open"><div class="open__in"><h1>${t("What can you ride?", "¿Qué moto puedes llevar?")}</h1><p class="lead">${t("Spain has four motorcycle licenses, and each one opens a door to more power. This is what each allows, and which of our motorcycles are behind it. For the United States, see the last question.", "Hay cuatro carnets de moto, y cada uno abre la puerta a más potencia. Esto es lo que permite cada uno y qué motos de esta web hay detrás.")}</p></div></section>
<section class="section section--flush"><div class="wrap"><h2 class="sr">${t("The four licenses", "Los cuatro carnets")}</h2>${ladder}<div class="licence licence--b"><b>B</b><p>${t("The car license, held for more than three years, also covers A1 motorcycles inside Spain. From the age of 21 it covers three-wheelers such as the Piaggio MP3.", "El carnet de coche, con más de tres años, sirve además para las motos del A1 dentro de España. Desde los 21 años sirve también para los triciclos, como el Piaggio MP3.")} ${more("/motorcycles/?licence=B#find", t("See them", "Verlas"))}</p></div>
<p class="note" style="margin-top:1.25rem">${t("From the General Regulation on Drivers,", "Según el Reglamento General de Conductores,")} <a href="https://www.boe.es/buscar/act.php?id=BOE-A-2009-9481">BOE-A-2009-9481</a>, ${t("as in force in December 2026.", "en su texto vigente en diciembre de 2026.")}</p></div></section>
${questions(licenceFaq, t("Common questions", "Preguntas frecuentes"), "surface")}
${section(t("Good ones to start with", "Buenas para empezar"), rideGrid(["honda.cb125r", "honda.cb500hornet", "ktm.390duke", "royalenfield.classic350", "honda.rebel500", "kawasaki.ninja500", "yamaha.nmax125", "triumph.speed400"].map(ride)), { lead: t("Light, easy and within the A1 or the A2.", "Ligeras, fáciles y dentro del A1 o del A2.") })}
${close(ride("honda.cb500hornet"))}`
    });
}

/* ---------- The hub ---------- */

const hubFaq = [
    { q: t("Which motorcycle should I start with?", "¿Con qué moto empiezo?"), a: t("One that is light, with a seat that lets you put both feet down and less than 50 hp. A 125 if you only move around town; a 400 or a 500 if you want to leave it. You can sell it a year later and lose little.", "Con una ligera, con un asiento que te deje apoyar los dos pies y menos de 50 CV. Una 125 si solo te mueves por ciudad; una 400 o una 500 si quieres salir de ella. Al año la vendes y pierdes poco.") },
    { q: t("How much should I set aside for gear?", "¿Cuánto hay que reservar para el equipo?"), a: t("Count it as part of the price: helmet, gloves, jacket and boots. In Europe the helmet has to carry the ECE 22 mark, and since October 2026 Spain also asks for gloves on interurban roads and closed shoes.", "Cuéntalo como parte del precio: casco, guantes, chaqueta y botas. El casco tiene que llevar la homologación ECE 22, y desde octubre de 2026 son obligatorios los guantes en carretera y el calzado cerrado.") },
    { q: t("Is a motorcycle cheaper than a car?", "¿Sale más barata una moto que un coche?"), a: t("A 125 is, by far: it costs a tenth of a new car and uses a third of the fuel. A big one is not: tires, service and insurance add up.", "Una 125, mucho más: cuesta la décima parte que un coche nuevo y gasta un tercio de gasolina. Una grande, no: los neumáticos, las revisiones y el seguro suman.") },
    { q: t("Where do the figures come from?", "¿De dónde salen las cifras?"), a: t("From the makers and from specialized databases. Each motorcycle has its own page with the links, the exact version and what we could not find.", "De las marcas y de bases de datos especializadas. Cada moto tiene su página con los enlaces, la versión exacta y lo que no hemos encontrado.") }
];
const pick = (name, key, label, on = false) => `<button class="chip" type="button" data-${name}="${key}" aria-pressed="${on}">${label}</button>`;
const FIRST = 24;
// The ones with a 3D model, with one of them turning.
const showcase = () => {
    const list = rides.filter((entry) => models[entry.id]);
    const star = ride("ducati.panigalev4");
    return `<section class="band band--beside" id="turn" data-live="${star.id}" data-called="${esc(star.name)}">${cutout(star.alone, esc(ridePhoto(star)), { lazy: true, band: true })}
<div class="wrap band__in band__in--rows"><h2>${t("Walk around it.", "Dale la vuelta.")}</h2><p class="lead">${t(`${list.length} motorcycles in 3D, on the same platform as the cars. Turn them with your finger and get close.`, `${list.length} motos en 3D, sobre la misma plataforma que los coches. Gíralas con el dedo y acércate.`)}</p><div class="bay__does bay__does--many">${list.map((entry) => turner([entry.id], models[entry.id].uid, esc(entry.name), entry === star ? "" : " btn--line")).join("")}</div><p class="live__by" data-said></p></div></section>`;
};
const DUELS = [["yamaha.mt07", "kawasaki.z650"], ["honda.africatwin", "bmw.r1300gs"], ["honda.pcx125", "yamaha.nmax125"], ["ducati.panigalev4", "bmw.s1000rr"], ["triumph.bonneville", "bmw.r12ninet"], ["kawasaki.zx6r", "honda.cbr600rr"]].map((pair) => pair.map(ride));
function hub() {
    publish({
        path: "/motorcycles/", ads: true, scripts: ["/js/rides.js"], trail: [HOME, [t("Motorcycles", "Motos"), ""]], image: "/images/photos/bike-gauges-1216.webp", data: [faqData(hubFaq)],
        title: t(`${rides.length} Motorcycles, New and Classic, Compared | Engine Starters`, `${rides.length} motos, nuevas y clásicas, comparadas | Engine Starters`),
        description: t(`${onSale.length} motorcycles on sale, with price, power, weight and seat height, and ${retired.length} that made history since 1885. Filter them by license and type, and compare.`, `${onSale.length} motos a la venta, con precio, potencia, peso y altura del asiento, y ${retired.length} que hicieron historia desde 1885. Fíltralas por carnet y tipo.`),
        main: `${opening({ trail: [HOME, [t("Motorcycles", "Motos")]], name: t("Motorcycles", "Motos"), lead: t(`${onSale.length} on sale today, with what each one is good at, who can ride it and what it costs. And ${retired.length} that made history, from 1885 on.`, `${onSale.length} a la venta, con lo que hace bien cada una, quién puede llevarla y cuánto cuesta. Y ${retired.length} que hicieron historia, desde 1885.`), src: base(ride("motoguzzi.v7")), alt: ridePhoto(ride("motoguzzi.v7")), does: `${button("#find", t("Find yours", "Busca la tuya"))}<a class="btn btn--line" href="/motorcycles/licenses/">${t("What can I ride?", "¿Cuál puedo llevar?")}</a>` })}
${local({ name: t("Motorcycles", "Motos"), links: [["types", t("Types", "Tipos")], ["find", t("Find yours", "Busca la tuya")], ["classics", t("Classics", "Clásicas")], ["licence", t("License", "Carnet")], ["brands", t("Brands", "Marcas")], ["duels", t("Compare", "Comparar")], ["faq", t("Questions", "Preguntas")]] })}
${section(t("Nine ways to ride.", "Nueve formas de ir en moto."), typeGrid, { id: "types", lead: t("The type decides how you sit, how far you go and how much it weighs. Start here.", "El tipo decide cómo te sientas, hasta dónde llegas y cuánto pesa. Empieza por aquí.") })}
<section class="section surface" id="find"><div class="wrap"><div class="section__head section__head--split"><h2>${t("Find yours.", "Busca la tuya.")}</h2><p class="lead">${t("Say which license you have and what kind you like. The list puts itself in order.", "Di qué carnet tienes y qué tipo te gusta. La lista se ordena sola.")}</p></div>
<div class="sift" data-rides-tools data-js>
<div class="sift__row"><h3 id="sift-licence">${t("License in Spain", "Tu carnet")}</h3><div class="chips" role="group" aria-labelledby="sift-licence">${pick("licence", "", t("Any", "Todos"), true)}${pick("licence", "B", t("Car (B)", "Coche (B)"))}${pick("licence", "A1", "A1")}${pick("licence", "A2", "A2")}${pick("licence", "A", "A")}</div></div>
<div class="sift__row"><h3 id="sift-type">${t("Type", "Tipo")}</h3><div class="chips" role="group" aria-labelledby="sift-type">${pick("type", "", t("All", "Todos"), true)}${rideTypes.map((type) => pick("type", type.slug, type.name)).join("")}</div></div>
<div class="sift__row"><h3 id="sift-order">${t("First", "Primero")}</h3><div class="chips" role="group" aria-labelledby="sift-order">${pick("order", "price", t("Cheapest", "La más barata"), true)}${pick("order", "lbs", t("Lightest", "La más ligera"))}${pick("order", "seat", t("Lowest seat", "La más baja"))}${pick("order", "hp", t("Most powerful", "La más potente"))}</div></div>
<p class="sift__count" role="status" data-rides-count>${t(`${onSale.length} motorcycles`, `${onSale.length} motos`)}</p></div>
<div class="styles" data-rides data-first="${FIRST}">${byPrice(onSale).map((entry) => rideCard(entry, { data: true })).join("")}</div>
<p class="note" data-rides-none hidden>${t("No motorcycle here passes all of that. Drop one of the filters.", "Ninguna moto de aquí cumple todo eso. Quita algún filtro.")}</p>
<p class="mores" data-rides-more hidden><button class="btn btn--line" type="button">${t("Show all", "Ver todas")}</button></p>${NOTE}</div></section>
${showcase()}
${centuryTeaser()}
${section(t("First, the license.", "Primero, el carnet."), `${ladder}<p class="mores">${more("/motorcycles/licenses/", t("Ages, limits and the official text", "Edades, límites y el texto oficial"))}</p>`, { id: "licence", lead: t("In Spain and most of Europe, power comes in steps.", "La potencia se abre por escalones, y con el de coche ya puedes empezar.") })}
${section(t(`${makers.length} brands.`, `${makers.length} marcas.`), `<div class="styles styles--makers">${makers.filter((maker) => maker.now.length).sort((a, b) => b.list.length - a.list.length).map(makerCard).join("")}</div><h3 class="past__head">${t("Names from the past", "Las que ya no están")}</h3><p class="chips">${makers.filter((maker) => !maker.now.length).map((maker) => `<a class="chip" href="${maker.url}">${esc(maker.name)}</a>`).join("")}</p>`, { cls: "surface", id: "brands" })}
${section(t("The ones people cannot decide between.", "Las que más dudas dan."), `<div class="duels rail">${DUELS.map(rideDuel).join("")}</div>`, { id: "duels" })}
${section(t("Before you ride", "Antes de salir"), linkCards([
            { href: "/guides/how-to-choose-a-first-motorcycle/", label: t("Your first motorcycle", "Tu primera moto"), note: t("What to look at, and eight to start on.", "En qué fijarte y ocho para empezar.") }, { href: "/guides/motorcycle-chain-tires-battery-care/", label: t("Looking after it", "Cómo cuidarla"), note: t("Chain, tires and battery, and how often.", "Cadena, neumáticos y batería, y cada cuánto.") },
            { href: "/used/checklist/?for=motorcycle", label: t("Check a used motorcycle", "Revisar una moto usada"), note: t("A list to take with you, in the right order.", "Una lista para llevar contigo, en el orden bueno.") }, { href: "/e-scooters/", label: t("Is an e-scooter enough?", "¿Te basta un patinete?"), note: t("For short trips it costs a tenth as much.", "Para trayectos cortos cuesta la décima parte.") }, { href: "/choose/", label: t("What suits you?", "¿Qué te conviene?"), note: t("Six questions, and an answer with its reasons.", "Seis preguntas y una respuesta con sus motivos.") }, { href: "/glossary/#motorcycles", label: t("The words of motorcycles", "Las palabras de la moto"), note: t("Quickshifter, trail, rake, dry clutch: what they mean.", "Quickshifter, avance, lanzamiento, embrague en seco: qué quieren decir.") }
        ], "/motorcycles/"), { cls: "surface" })}
${questions(hubFaq, t("Common questions", "Preguntas frecuentes"), "", "faq")}
${close(ride("yamaha.mt07"))}`
    });
}

export function ridePages() {
    hub();
    publish({
        path: "/motorcycles/types/", ads: true, trail: [HOME, HUB, [t("Types", "Tipos"), ""]], image: photoOf(rideTypes[0].face, "wide"),
        title: t("Types of Motorcycle Explained | Engine Starters", "Tipos de moto y cuál elegir | Engine Starters"),
        description: t("Naked, sport, adventure, off-road, touring, cruiser, retro, scooter and electric motorcycles: what each is good at, what it gives up and who it suits.", "Naked, deportivas, trail, de campo, turismo, custom, retro, scooters y eléctricas: qué hace bien cada tipo de moto, a qué renuncia y a quién le va."),
        main: `${crumbs([HOME, HUB, [t("Types", "Tipos")]])}
<section class="wrap open"><div class="open__in"><h1>${t("Types of motorcycle", "Tipos de moto")}</h1><p class="lead">${t("The shape tells you what it is for before you read a single figure.", "La forma te dice para qué sirve antes de leer una sola cifra.")}</p></div></section>
<section class="section section--flush"><div class="wrap"><div class="kinds">${rideTypes.map((type) => `<a class="kind" href="${type.url}"><div class="photo">${cut(type.face, { alt: esc(type.face.name), sizes: "(max-width: 760px) 92vw, 400px" })}</div><div><h2>${type.name}</h2><p>${esc(say(type.text.lead))}</p><span>${type.list.length} ${t("models", "modelos")}${from(type.list) ? `, ${t("from", "desde")} ${from(type.list)}` : ""}</span></div></a>`).join("")}</div></div></section>
${section(t("Three questions that decide it", "Tres preguntas que lo deciden"), steps([
            { label: t("Where will you ride?", "¿Por dónde vas a ir?"), text: t("City, a scooter or a small naked. Mountain roads, a naked or a sport bike. Everything, an adventure bike.", "Por ciudad, un scooter o una naked pequeña. Por puertos, una naked o una deportiva. Por todo, una trail.") },
            { label: t("Do your feet reach?", "¿Llegas al suelo?"), text: t("Sit on it with the shoes you ride in. If only your toes touch, ask for the low seat before you give up.", "Súbete con el calzado con el que vas a montar. Si solo tocas de puntillas, pregunta por el asiento bajo antes de descartarla.") },
            { label: t("Who comes with you?", "¿Quién va contigo?"), text: t("A passenger changes the choice: look at the rear seat, the grab rails and the weight allowed.", "Un pasajero lo cambia todo: mira el asiento de atrás, las asas y el peso permitido.") }
        ]), { cls: "surface" })}
${close(rideTypes[0].face)}`
    });
    rideTypes.forEach(typePage);
    makers.filter((maker) => maker.list.length > 1).forEach(makerPage);
    licences();
    onSale.forEach(ridePage);
    classicPages();
}
