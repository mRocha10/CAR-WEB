// The glossary (content/glossary.json) and "What suits you?" (js/advice.js decides, js/choose.js draws).
import { es, t, number, worth } from "../js/lang.js";
import { here } from "../js/finder.js";
import { QUESTIONS, KINDS } from "../js/advice.js";
import { json, cars } from "./data.mjs";
import { onSale } from "./rides.mjs";
import { esc, icon, crumbs, local, faqData, more } from "./parts.mjs";
import { publish, section, questions, linkCards, trimmed } from "./kit.mjs";
import { scooters, real } from "./scooter-pages.mjs";

const HOME = [t("Home", "Inicio"), "/"];

/* ---------- Glossary ---------- */

const groups = json("content/glossary.json");
const terms = groups.flatMap((group) => group.terms.map(([id, name, about, nombre, texto, url]) => ({ id, name: t(name, nombre), about: t(about, texto), url, group })));
export const glossary = { count: terms.length, terms, some: (...ids) => ids.map((id) => terms.find((term) => term.id === id)) };
function glossaryPage() {
    const intro = t(`${terms.length} words from ads, workshops and papers, explained in two sentences each.`, `${terms.length} palabras de anuncios, talleres y papeles, explicadas en dos frases cada una.`);
    publish({
        path: "/glossary/", ads: true, scripts: ["/js/glossary.js"], trail: [HOME, [t("Glossary", "Glosario"), ""]],
        title: t("Car, Motorcycle and E-Scooter Glossary | Engine Starters", "Glosario de coches, motos y patinetes | Engine Starters"),
        description: trimmed(t(`${terms.length} terms explained in plain words: engine, gearbox, hybrids, tires, safety, motorcycles, e-scooters and papers.`, `${terms.length} términos explicados con palabras normales: motor, cambio, híbridos, neumáticos, seguridad, motos, patinetes y papeles.`)),
        data: [{ "@type": "DefinedTermSet", name: t("Vehicle glossary", "Glosario de vehículos"), hasDefinedTerm: terms.map((term) => ({ "@type": "DefinedTerm", name: term.name, description: term.about })) }],
        main: `${crumbs([HOME, [t("Glossary", "Glosario")]])}
<section class="wrap open"><div class="open__in"><h1>${t("Glossary", "Glosario")}</h1><p class="lead">${intro}</p></div></section>
${local({ name: t("Glossary", "Glosario"), links: groups.map((group) => [group.id, t(group.name[0], group.name[1])]) })}
<section class="section section--flush"><div class="wrap terms-page"><div class="finder" data-terms-tools data-js><label class="field"><span class="sr">${t("Search a word", "Buscar una palabra")}</span><input type="search" placeholder="${t("Search a word, for example torque", "Busca una palabra, por ejemplo par")}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" data-terms-filter></label><p class="finder__left" role="status" data-terms-count>${t(`${terms.length} terms`, `${terms.length} términos`)}</p></div>
${groups.map((group) => `<section class="terms" id="${group.id}" data-terms-group><h2>${t(group.name[0], group.name[1])}</h2><dl>${terms.filter((term) => term.group === group).map((term) => `<div id="${term.id}" data-term><dt>${esc(term.name)}</dt><dd>${esc(term.about)}${term.url ? ` ${more(term.url, t("See it", "Verlo"))}` : ""}</dd></div>`).join("")}</dl></section>`).join("")}
<p class="note" data-terms-none hidden>${t("No term matches. Try a shorter word.", "No hay ningún término así. Prueba con una palabra más corta.")}</p></div></section>`
    });
}

/* ---------- What suits you? ---------- */

const cheapest = (list) => Math.min(...list.map(worth).filter(Boolean));
const from = (value) => (es ? `${number(value)} €` : `$${number(value)}`);
const sold = cars.filter(here);
const styled = (...styles) => sold.filter((car) => styles.some((style) => car.styles.includes(style)));
const light = onSale.filter((ride) => ride.licence === "A1");
const eur = (list) => { const values = list.map((ride) => ride.eur).filter(Boolean); return values.length ? Math.min(...values) : null; };
const bikesFrom = (list) => (es && eur(list) ? `${number(eur(list))} €` : from(cheapest(es ? list : list.filter((ride) => !ride.abroad).length ? list.filter((ride) => !ride.abroad) : list)));
const big = onSale.filter((ride) => ride.licence === "A2" || ride.licence === "A");
// What anyone sees without JavaScript, and what a search engine reads: when each one makes sense.
const TABLE = [
    ["escooter", "/e-scooters/", t("One person, short trips in town", "Una persona, trayectos cortos por ciudad"), t("None in most places; check yours", "Ninguno. Casco, seguro e inscripción, sí"), t("Hundreds of dollars", "Cientos de euros")],
    ["light", "/motorcycles/types/scooter/", t("One or two, up to 20 miles a day in town", "Uno o dos, hasta 30 km al día por ciudad"), t("Motorcycle", "A1, o B con tres años"), bikesFrom(light.filter((ride) => ride.styles.includes("scooter")))],
    ["bike", "/motorcycles/", t("One or two, for fun, commuting or trips", "Uno o dos: disfrutar, ir a trabajar o viajar"), t("Motorcycle", "A2 o A"), bikesFrom(big)],
    ["small", "/cars/types/hatchback/", t("Every day, in any weather, highway included", "Cada día, llueva o no, con autovía"), t("Car", "B"), from(cheapest(styled("hatchback", "sedan")))],
    ["family", "/cars/types/crossover/", t("Three or more, luggage and child seats", "Tres o más, equipaje y sillas infantiles"), t("Car", "B"), from(cheapest(styled("crossover", "suv", "minivan")))],
    ["electric", "/cars/types/electric/", t("20 to 50 miles a day, with a plug at home", "De 30 a 80 km al día, con enchufe en casa"), t("Car", "B"), from(cheapest(sold.filter((car) => car.ev)))],
    ["used", "/used/", t("Any of these, for less, if you check it well", "Cualquiera de estos por menos, si lo revisas bien"), t("The same", "El mismo"), t("What you agree on", "Lo que acordéis")]
];
const chooseFaq = [
    { q: t("How does it decide?", "¿Cómo decide?"), a: t("Each answer adds or takes points from eight kinds of vehicle, and some rule one out: an e-scooter cannot carry two people. You see the points and the reasons. No brand pays to appear.", "Cada respuesta suma o resta puntos a ocho tipos de vehículo, y algunas descartan: en un patinete no pueden ir dos. Ves los puntos y los motivos. Ninguna marca paga por salir.") },
    { q: t("Where do the examples come from?", "¿De dónde salen los ejemplos?"), a: t("From the cars, motorcycles and e-scooters of this site that fit your budget and your license. The price is the list price, without taxes.", "De los coches, motos y patinetes de esta web que entran en tu presupuesto y en tu carnet. Los precios de los coches son el valor medio que publica Hacienda para uno con menos de un año.") },
    { q: t("Is it cheaper to have two vehicles?", "¿Sale a cuenta tener dos vehículos?"), a: t("Sometimes. If you drive alone every day and only need the car on weekends, a scooter for the week spares the car miles, gas and parking. Count its insurance and its services before you decide.", "A veces. Si vas solo cada día y el coche lo usas el fin de semana, un scooter entre semana le ahorra kilómetros, gasolina y aparcamiento. Cuenta su seguro y sus revisiones antes de decidir.") }
];
function choosePage() {
    const small = scooters.map((one) => ({ name: one.name, kg: one.kg, real: real(one), image: "/images/photos/scooter-city-640.webp", about: es ? `${number(one.kg)} kg, ${number(real(one))} km reales` : `${Math.round(one.kg / 0.453592)} lb, ${Math.round(real(one) / 1.609344)} real miles` }));
    publish({
        path: "/choose/", ads: false, scripts: ["/js/choose.js"], trail: [HOME, [t("What suits you?", "¿Qué te conviene?"), ""]], data: [faqData(chooseFaq)],
        title: t("Car, Motorcycle or E-Scooter? What Suits You", "¿Coche, moto o patinete? Qué te conviene | Engine Starters"),
        description: trimmed(t("Six questions about your trips, your license and your budget, and an answer with its reasons: e-scooter, 125, motorcycle, car, electric or used.", "Seis preguntas sobre tus trayectos, tu carnet y tu presupuesto, y una respuesta con sus motivos: patinete, 125, moto, coche, eléctrico o usado.")),
        main: `${crumbs([HOME, [t("What suits you?", "¿Qué te conviene?")]])}
<section class="wrap open"><div class="open__in"><h1>${t("What suits you?", "¿Qué te conviene?")}</h1><p class="lead">${t("Car, motorcycle or e-scooter. Six questions, and an answer with its reasons.", "Coche, moto o patinete. Seis preguntas y una respuesta con sus motivos.")}</p></div></section>
<section class="section section--flush" data-js><div class="wrap suits"><div class="suits__top">
<form class="suits__ask" data-choose>${QUESTIONS.map(([key, title, list]) => `<fieldset><legend>${title}</legend><div class="chips">${list.map(([value, label]) => `<label class="chip"><input type="radio" name="${key}" value="${value}"><span>${label}</span></label>`).join("")}</div></fieldset>`).join("")}<p class="suits__foot"><span data-choose-count role="status">${t(`0 of ${QUESTIONS.length} answered`, `0 de ${QUESTIONS.length} respuestas`)}</span><button class="more" type="button" data-choose-reset>${t("Start again", "Empezar de nuevo")}</button></p></form>
<div class="suits__side"><ol class="podium" data-choose-board aria-label="${t("How well each kind fits", "Cuánto encaja cada tipo")}">${Object.entries(KINDS).map(([kind, { short }]) => `<li data-kind="${kind}"><b>${short}</b><span class="podium__track"><i></i></span><small></small></li>`).join("")}</ol></div></div>
<div class="suits__answer" id="answer" data-choose-answer><h2>${t("Your answer will be here.", "Aquí saldrá tu respuesta.")}</h2><p class="lead">${t("Start with whatever you like. You do not have to answer all of them.", "Empieza por la que quieras. No hace falta contestarlas todas.")}</p></div>
<div class="suits__out" data-choose-out hidden></div></div>
<a class="suits__hint" href="#answer" data-choose-hint><span data-choose-bar>${t("Answer and it builds up", "Contesta y se va formando")}</span>${icon.arrow}</a></section>
<script type="application/json" data-choose-scooters>${JSON.stringify(small)}</script>
${section(t("When each one makes sense", "Cuándo tiene sentido cada uno"), `<div class="table-wrap"><table class="sense"><thead><tr><th scope="col">${t("Vehicle", "Vehículo")}</th><th scope="col">${t("It is for", "Es para")}</th><th scope="col">${t("License", "Carnet")}</th><th scope="col">${t("New, from", "Nuevo, desde")}</th></tr></thead><tbody>${TABLE.map(([kind, href, use, licence, price]) => `<tr><th scope="row"><a href="${href}">${KINDS[kind].short}</a></th><td>${use}</td><td data-is="${t("License: ", "Carnet: ")}">${licence}</td><td${/\d/.test(price) ? ` data-is="${t("From ", "Desde ")}"` : ""}>${price}</td></tr>`).join("")}</tbody></table></div><p class="note" style="margin-top:1rem">${t("Prices are the lowest list price on this site for each kind.", "Son los precios más bajos de esta web en cada tipo: los de las motos, de lista; los de los coches, el valor medio que da Hacienda a uno con menos de un año.")}${es ? ` Basado en datos de la <a href="https://www.boe.es">Agencia Estatal Boletín Oficial del Estado</a>.` : ""}</p>`, { cls: "surface", id: "sense" })}
${questions(chooseFaq)}
${section(t("Already know?", "¿Ya lo sabes?"), linkCards([
            { href: "/cars/find/", label: t("Find your car", "Busca tu coche"), note: t("By budget and use.", "Por presupuesto y uso.") }, { href: "/motorcycles/#find", label: t("Find your motorcycle", "Busca tu moto"), note: t("By license, type and height.", "Por carnet, tipo y altura.") }, { href: "/compare/", label: t("Compare two", "Compara dos"), note: t("Even a car with a motorcycle.", "Hasta un coche con una moto.") }
        ], "/choose/"), { cls: "surface" })}`
    });
}

export function learnPages() { glossaryPage(); choosePage(); }
