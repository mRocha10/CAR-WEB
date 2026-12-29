// Buying used: the hub, the inspection list and the recalls. The points of the list are in content/checks.json and the campaigns in data/recalls/, one file for each brand.
import fs from "node:fs";
import path from "node:path";
import { es, t, number } from "../js/lang.js";
import { ABOUT, recall } from "../js/recalls.js";
import { json, root, cars, brands, picture } from "./data.mjs";
import { esc, icon, button, crumbs, cover, local, faqData, more } from "./parts.mjs";
import { taxCount } from "./tax-page.mjs";
import { publish, section, questions, linkCards, still, trimmed } from "./kit.mjs";

const HOME = [t("Home", "Inicio"), "/"];
const HUB = [t("Used", "Segunda mano"), "/used/"];
const say = (pair) => t(pair[0], pair[1]);

/* ---------- Recalls ---------- */

const folder = path.join(root, "data/recalls");
const files = fs.readdirSync(folder).filter((name) => name.endsWith(".json")).map((name) => name.slice(0, -5)).sort();
const campaigns = Object.fromEntries(files.map((slug) => [slug, json(`data/recalls/${slug}.json`)]));
// In Spanish, one sentence of ours for each campaign and what it can cause, instead of the text of the agency. The browser asks for the same files.
if (es) {
    const words = json("content/es/recalls.json");
    const missing = [...new Set(Object.values(campaigns).flatMap((list) => Object.values(list).flat()).map((entry) => entry[0]))].filter((key) => !words[key]);
    if (missing.length) throw new Error(`content/es/recalls.json: no Spanish for ${missing.length} campaigns, first ${missing.slice(0, 5).join(", ")}`);
    fs.mkdirSync(path.join(folder, "es"), { recursive: true });
    files.forEach((slug) => {
        Object.values(campaigns[slug]).flat().forEach((entry) => { [entry[4], entry[5]] = words[entry[0]]; });
        fs.writeFileSync(path.join(folder, "es", `${slug}.json`), JSON.stringify(campaigns[slug]));
    });
}
export const recallsOf = (car) => campaigns[car.slug]?.[car.m] || null;
const every = Object.values(campaigns).flatMap((models) => Object.values(models).flat());
// A campaign that covers several models is one campaign.
const unique = [...new Map(every.map((entry) => [entry[0], entry])).values()];
const models = Object.values(campaigns).reduce((sum, list) => sum + Object.keys(list).length, 0);
const topics = Object.entries(unique.reduce((sum, entry) => ({ ...sum, [entry[2]]: (sum[entry[2]] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
export const recallCount = { campaigns: unique.length, models, brands: files.length };
export const recallUrl = (car) => `/used/recalls/?brand=${car.slug}&amp;model=${encodeURIComponent(car.m)}`;

// On the page of each car: the last ones, and the way to the rest.
export function carRecalls(car) {
    const list = recallsOf(car);
    if (!list) return "";
    const head = list.length ? t(`${list.length === 1 ? "1 campaign" : `${list.length} campaigns`} in the United States since 2012, for one year or another of the ${esc(car.model)}. The repair is always free. These are the latest:`, `${list.length === 1 ? "1 campaña" : `${list.length} campañas`} en Estados Unidos desde 2012, de un año u otro del ${esc(car.model)}. El arreglo siempre es gratis. Estas son las últimas:`) : t(`The American safety agency has no campaign on record for the ${esc(car.model)} since 2012.`, `La agencia de seguridad de Estados Unidos no tiene ninguna campaña del ${esc(car.model)} desde 2012.`);
    return `<section class="section surface" id="recalls"><div class="wrap"><div class="split"><div><h2>${t("Recalls", "Llamadas a revisión")}</h2><p class="lead" style="margin-top:1rem">${head}</p></div><div>${list.slice(0, 3).map(recall).join("")}<p class="mores">${list.length ? more(recallUrl(car), t("All of them, by year", "Todas, por año")) : more("/used/recalls/", t("Look at another model", "Mirar otro modelo"))}</p>${es ? `<p class="note">Los datos son de la NHTSA y de los coches vendidos en Estados Unidos, resumidos por nosotros en español. Para el tuyo, <a href="${DGT_RECALLS}">búscalo por bastidor en la DGT</a>.</p>` : `<p class="note">Check your own car by its VIN at <a href="https://www.nhtsa.gov/recalls">nhtsa.gov/recalls</a>.</p>`}</div></div></div></section>`;
}
const DGT_RECALLS = "https://www.dgt.es/nuestros-servicios/tu-vehiculo/tus-vehiculos/llamadas-a-revision-de-un-vehiculo/";
const DGT_REPORT = "https://www.dgt.es/nuestros-servicios/tu-vehiculo/tus-vehiculos/informe-de-un-vehiculo/";

const most = topics[0][1];
const topicBars = `<div class="bars"><div class="bar bar--wide"><ul>${topics.slice(0, 8).map(([key, count], index) => `<li${index ? "" : ' class="is-best"'}><span>${ABOUT[key]}</span><div class="bar__track"><div class="bar__fill" style="--v:${(count / most).toFixed(4)}"></div><b>${number(count)}</b></div></li>`).join("")}</ul></div></div><p class="note" style="margin-top:1.25rem">${t(`Our own count of the ${number(unique.length)} campaigns the NHTSA has on record for ${models} models of this site, from model year 2012 on. A campaign that covers several models counts once.`, `Recuento nuestro de las ${number(unique.length)} campañas que la NHTSA tiene registradas para ${models} modelos de esta web, desde los de 2012. Una campaña que afecta a varios modelos cuenta una vez.`)}</p>`;

const recallFaq = [
    { q: t("Does it cost anything?", "¿Cuesta algo?"), a: t("No. The maker pays for a safety repair, whoever owns the car now and even if the warranty has ended.", "No. El arreglo de un fallo de seguridad lo paga la marca, sea quien sea el dueño y aunque la garantía haya acabado.") },
    { q: t("How do I know if mine is affected?", "¿Cómo sé si el mío está afectado?"), a: t("With the VIN, the 17 characters on the windshield and in the papers. The search of the NHTSA is free and also says whether the repair was done.", "Con el bastidor, los 17 caracteres del parabrisas y de la ficha técnica. La DGT lo dice gratis con Cl@ve o certificado, y se puede consultar también el de un coche que no es tuyo.") },
    { q: t("Are many recalls a bad sign?", "¿Es mala señal que tenga muchas?"), a: t("Not by themselves. A car that sells more and is on sale for longer gathers more of them, and a brand that calls back quickly is doing its job. What matters is that yours is repaired.", "Por sí solas, no. Un coche que se vende más y durante más años acumula más, y una marca que avisa pronto hace su trabajo. Lo importante es que el tuyo esté arreglado.") },
    { q: t("Can a seller sell me a car with an open recall?", "¿Me pueden vender un coche con una pendiente?"), a: t("In the United States, yes: the law does not make them repair a used one first. Ask for it before you pay.", "Sí, y a veces el vendedor no lo sabe. Pide el justificante del taller oficial antes de pagar.") }
];
function recallPage() {
    const known = brands.filter((brand) => campaigns[brand.slug]);
    publish({
        path: "/used/recalls/", ads: true, scripts: ["/js/recall-page.js"], trail: [HOME, HUB, [t("Recalls", "Llamadas a revisión"), ""]], image: "/images/photos/recall-workshop-1216.webp", data: [faqData(recallFaq)],
        title: t("Car Recalls by Model and Year | Engine Starters", "Llamadas a revisión por modelo y año | Engine Starters"),
        description: trimmed(t(`${number(unique.length)} official recall campaigns for ${models} car models, by year: what fails, what it can cause and the link to each one at the NHTSA.`, `${number(unique.length)} llamadas a revisión oficiales de ${models} modelos, por año: qué falla, qué puede pasar y el enlace a cada una. Y cómo mirar el tuyo gratis en la DGT.`)),
        main: `${cover({ trail: crumbs([HOME, HUB, [t("Recalls", "Llamadas a revisión")]]), name: t("Recalls", "Llamadas a revisión"), lead: t("Choose a model and a year, and see what its maker has had to put right. The repair is free, also in a used car.", "Elige modelo y año y mira qué ha tenido que arreglar la marca. El arreglo es gratis, también en un coche usado."), image: "recall-workshop", alt: picture("recall-workshop").alt })}
<section class="section"><div class="wrap"><form class="ask" data-recalls data-js><label><span>${t("Brand", "Marca")}</span><select name="brand"><option value="">${t("Choose a brand", "Elige una marca")}</option>${known.map((brand) => `<option value="${brand.slug}">${esc(brand.name)}</option>`).join("")}</select></label><label><span>${t("Model", "Modelo")}</span><select name="model" disabled><option value="">${t("Model", "Modelo")}</option></select></label><label><span>${t("Model year", "Año del modelo")}</span><select name="year" disabled><option value="">${t("Year", "Año")}</option></select></label></form>
<noscript><p class="note">${t("This search needs JavaScript. The official one is at", "Este buscador necesita JavaScript. El oficial está en")} <a href="https://www.nhtsa.gov/recalls">nhtsa.gov/recalls</a>.</p></noscript>
<div class="recall-say" data-recall-say role="status" hidden></div><div class="recalls" data-recall-list></div>
<div class="licence"><b>${t("VIN", "VIN")}</b><p>${es ? `Esta lista es de Estados Unidos y sirve para saber qué suele fallar. Las frases son un resumen nuestro; cada campaña enlaza su texto oficial. Para saber si el tuyo tiene algo pendiente, <a href="${DGT_RECALLS}">mételo por bastidor en la DGT</a>: es gratis y vale también para un coche que vas a comprar.` : `This list tells you what tends to fail. To know whether one car has something pending, <a href="https://www.nhtsa.gov/recalls">look up its VIN at the NHTSA</a>: it is free, and it also works for a car you are about to buy.`}</p></div></div></section>
${section(t("What cars are called back for", "Por qué llaman a los coches"), topicBars, { cls: "surface" })}
${questions(recallFaq)}
${section(t("Keep going", "Sigue por aquí"), linkCards([
            { href: "/used/checklist/", label: t("Inspection list", "Lista de revisión"), note: t("Take it with you when you go to see it.", "Llévatela cuando vayas a verlo.") }, { href: "/guides/used-car-prepurchase-inspection-checklist/", label: t("How to inspect a used car", "Cómo revisar un coche usado"), note: t("Each step explained.", "Cada paso, explicado.") }, { href: "/cars/find/", label: t("Find your car", "Busca tu coche"), note: t("By budget and use.", "Por presupuesto y uso.") }
        ], "/used/recalls/"), { cls: "surface" })}`
    });
}

/* ---------- The inspection list ---------- */

const checks = json("content/checks.json");
const pointCount = (kind) => checks[kind].groups.reduce((sum, group) => sum + group.items.length, 0);
const board = (kind, { name, groups }) => `<div class="check" data-check="${kind}"><h2 class="sr">${say(name)}</h2>${groups.map((group, index) => `<section class="check__group" data-check-group><header><h3>${say(group.name)}</h3><span data-check-left aria-hidden="true">0/${group.items.length}</span></header>${group.items.map((item, at) => `<fieldset id="${kind}-${index + 1}-${at + 1}"${item.stop ? ' data-stop="1"' : ""}><legend>${esc(say(item.do))}</legend><p>${esc(say(item.why))}</p><div class="check__say"><label><input type="radio" name="${kind}-${index + 1}-${at + 1}" value="ok"><span>${icon.yes}${t("Yes", "Sí")}</span></label><label><input type="radio" name="${kind}-${index + 1}-${at + 1}" value="bad"><span>${icon.close}${t("No", "No")}</span></label></div></fieldset>`).join("")}</section>`).join("")}</div>`;
function checkPage() {
    const trail = [HOME, HUB, [t("Inspection list", "Lista de revisión"), ""]];
    publish({
        path: "/used/checklist/", ads: false, scripts: ["/js/check.js"], cls: "is-check", trail, image: "/images/photos/odometer-1216.webp",
        title: t("Used Vehicle Inspection Checklist | Engine Starters", "Lista para revisar un vehículo usado | Engine Starters"),
        description: trimmed(t("An inspection list for a used car, motorcycle or e-scooter to fill in on your phone: it tells you when to negotiate and when to walk away.", "Lista para revisar un coche, una moto o un patinete de segunda mano con el móvil: te dice cuándo negociar y cuándo irte. También para imprimir.")),
        main: `${crumbs([HOME, HUB, [t("Inspection list", "Lista de revisión")]])}
<section class="wrap open"><div class="open__in"><h1>${t("Check it before you pay", "Revísalo antes de pagar")}</h1><p class="lead">${t("Take it with you on your phone and answer point by point. At the end it tells you whether to buy, negotiate or leave.", "Llévala en el móvil y contesta punto por punto. Al final te dice si comprar, negociar o marcharte.")}</p>
<div class="chips" data-check-tools data-js role="group" aria-label="${t("What are you going to see?", "¿Qué vas a ver?")}">${Object.entries(checks).map(([kind, { name, time }], index) => `<button class="chip" type="button" data-check-for="${kind}" aria-pressed="${!index}">${say(name)}&nbsp;<small>${say(time)}</small></button>`).join("")}</div></div></section>
<div class="check__bar" data-check-tools data-js><div class="wrap"><b data-check-count></b><div class="check__line"><i data-check-bar></i></div><span data-check-bad></span></div></div>
<section class="section section--flush"><div class="wrap">${Object.entries(checks).map(([kind, body]) => board(kind, body)).join("")}
<div class="check__end" data-check-tools data-js><div data-check-say role="status"></div><div class="bay__does"><button class="btn" type="button" data-check-print>${t("Print the list", "Imprimir la lista")}</button><button class="btn btn--line" type="button" data-check-reset>${t("Start again", "Empezar de nuevo")}</button></div></div>
<p class="note" style="margin-top:1.25rem">${t("Your answers are kept only in this browser. This list does not replace a mechanic: on an expensive or a doubtful one, pay for an inspection on a lift.", "Tus respuestas se guardan solo en este navegador. Esta lista no sustituye a un mecánico: si es caro o dudas, paga una revisión en el elevador.")}</p></div></section>
${section(t("Before and after the visit", "Antes y después de la visita"), linkCards([
            { href: "/used/recalls/", label: t("Recalls", "Llamadas a revisión"), note: t("What has failed in that model and year.", "Qué ha fallado en ese modelo y año.") }, { href: "/guides/used-car-prepurchase-inspection-checklist/", label: t("The guide, step by step", "La guía, paso a paso"), note: t("Why each point matters.", "Por qué importa cada punto.") }, { href: "/guides/what-a-car-really-costs-per-month/", label: t("What it costs a month", "Lo que cuesta al mes"), note: t("With loan, fuel and insurance.", "Con préstamo, combustible y seguro.") }
        ], "/used/checklist/"), { cls: "surface" })}`
    });
}
export const checkTotal = Object.keys(checks).reduce((sum, kind) => sum + pointCount(kind), 0);

/* ---------- The hub ---------- */

const PAPERS = es ? [
    ["Pide el informe de la DGT", `El <a href="${DGT_REPORT}">reducido es gratis</a> y avisa si algo impide la venta. El completo lleva una tasa y añade el historial de ITV, los kilómetros, cuántos dueños ha tenido y las cargas.`],
    ["Mira si tiene llamadas pendientes", `<a href="${DGT_RECALLS}">En la web de la DGT</a>, gratis y con el bastidor. Si las tiene, el arreglo lo paga la marca.`],
    ["Contrato por escrito", "Con los datos de los dos, el bastidor, los kilómetros, el precio, la fecha y la hora. Y una línea que diga qué fallos conocéis."],
    ["Paga por transferencia", "Nunca una señal sin haber visto los papeles y el vehículo. Desconfía de quien vende barato y desde lejos."],
    ["Cambio de titular", "Hazlo cuanto antes. Hasta entonces, las multas y los impuestos le llegan a quien vende, y tú no puedes demostrar que es tuyo. Antes hay que pagar el impuesto: <a href=\"/used/spain-tax/\">mira cuánto te sale</a>."]
] : [
    ["Get a history report", "From a provider approved by <a href=\"https://vehiclehistory.bja.ojp.gov/\">NMVTIS</a>, the federal title database. It covers the title, the odometer and some damage."],
    ["Look for open recalls", "<a href=\"https://www.nhtsa.gov/recalls\">By VIN at the NHTSA</a>, free. If there are any, the maker pays for the repair."],
    ["See the title in person", "The name on it has to be the seller's, without liens and without the words salvage or rebuilt."],
    ["Pay in a way that leaves a trace", "Never a deposit before you have seen the papers and the vehicle. Be wary of someone who sells cheap and from far away."],
    ["Register it at once", "Until you do, tickets go to the person who sold it, and you cannot prove it is yours."]
];
const hubFaq = [
    { q: t("From a dealer or from a private seller?", "¿A un profesional o a un particular?"), a: t("A dealer costs more, and in many states has to tell you in writing what the warranty covers: look for the Buyers Guide on the window. A private seller is cheaper, and what you sign is usually as is.", "Un profesional cobra más, pero responde: la garantía es de tres años y, si lo pactáis por escrito, de uno como mínimo. A un particular le puedes reclamar los defectos ocultos durante seis meses, y tienes que demostrarlos.") },
    { q: t("Is a car with many miles a bad idea?", "¿Es mala idea uno con muchos kilómetros?"), a: t("Not if they are highway miles and there are invoices. A car with 100,000 miles and every service done is a better buy than one with 40,000 that nobody has looked after.", "No, si son de autovía y hay facturas. Uno con 160.000 km y todas las revisiones es mejor compra que uno con 60.000 que nadie ha cuidado.") },
    { q: t("What about a used electric car?", "¿Y un eléctrico de segunda mano?"), a: t("The battery is what counts. Ask for its health in writing and check that it is still under warranty. Everything else has fewer parts that wear out than a gas car.", "Lo que cuenta es la batería. Pide su salud por escrito y comprueba que sigue en garantía. En lo demás tiene menos piezas que se gasten que uno de gasolina.") },
    { q: t("How long does it take to look at one well?", "¿Cuánto se tarda en mirarlo bien?"), a: t("About 45 minutes for a car, half an hour for a motorcycle and 15 minutes for an e-scooter, test ride included.", "Unos 45 minutos un coche, media hora una moto y 15 minutos un patinete, con la prueba incluida.") }
];
const doorCard = (href, name, head, text, facts) => `<a class="kind" href="${href}">${still(name, { sizes: "(max-width: 760px) 92vw, 620px" })}<div><h2>${head}</h2><p>${text}</p><span>${facts}</span></div></a>`;
function hub() {
    const face = "key-handover";
    publish({
        path: "/used/", ads: true, trail: [HOME, [HUB[0], ""]], image: `/images/photos/${face}-1216.webp`, data: [faqData(hubFaq)],
        title: t("Buying a Used Car, Motorcycle or E-Scooter | Engine Starters", "Comprar un vehículo de segunda mano | Engine Starters"),
        description: trimmed(t(`What to check, what to ask for and what tends to fail: an interactive inspection list and ${number(unique.length)} official recalls by model and year.`, `Qué mirar, qué papeles pedir y qué suele fallar: una lista de revisión interactiva y ${number(unique.length)} llamadas a revisión oficiales por modelo y año.`)),
        main: `${cover({ trail: crumbs([HOME, [HUB[0]]]), name: t("Buying used", "Segunda mano"), lead: t("The good one and the bad one cost the same in the ad. These tools tell them apart.", "En el anuncio, el bueno y el malo cuestan lo mismo. Estas herramientas los separan."), image: face, alt: picture(face).alt })}
${section("", `<div class="kinds kinds--three">${doorCard("/used/checklist/", "odometer", t("Inspection list", "Lista de revisión"), t("For a car, a motorcycle or an e-scooter. You answer on your phone, and it tells you whether to buy, negotiate or leave.", "Para un coche, una moto o un patinete. Contestas en el móvil y te dice si comprar, negociar o marcharte."), t(`${checkTotal} points, 15 to 45 minutes`, `${checkTotal} puntos, de 15 a 45 minutos`))}${doorCard("/used/recalls/", "recall-workshop", t("Recalls", "Llamadas a revisión"), t("What each maker has had to repair, model by model and year by year, with the official text.", "Qué ha tenido que arreglar cada marca, modelo a modelo y año a año, explicado en español."), t(`${number(unique.length)} campaigns, ${models} models`, `${number(unique.length)} campañas, ${models} modelos`))}${doorCard("/used/spain-tax/", "dash-keys", t("Used car tax in Spain", "Valor de Hacienda e ITP"), t("What the tax office says a used car, motorcycle or camper van is worth, and the tax to pay in each region.", "Cuánto vale para Hacienda un coche, una moto o una autocaravana de segunda mano, y el impuesto que pagas en tu comunidad."), t(`${number(taxCount.cars)} versions, 2027 table`, `${number(taxCount.cars)} versiones, tabla de 2027`))}</div>`)}
${section(t("The papers, in five steps.", "Los papeles, en cinco pasos."), `<ol class="ladder ladder--plain">${PAPERS.map(([head, text], index) => `<li><b class="ladder__key">${index + 1}</b><div><h3>${head}</h3><p>${text}</p></div></li>`).join("")}</ol>`, { cls: "surface", lead: t("Before the test drive, and before any money.", "Antes de probarlo y antes de dar dinero.") })}
${section(t("What fails most.", "Lo que más falla."), topicBars, { lead: t("The reasons carmakers call their cars back for. Ask about them.", "Los motivos por los que las marcas llaman a sus coches. Pregunta por ellos.") })}
${questions(hubFaq, t("Common questions", "Preguntas frecuentes"), "surface")}
${section(t("New or used, first decide what.", "Nuevo o usado, primero decide qué."), linkCards([
            { href: "/choose/", label: t("What suits you?", "¿Qué te conviene?"), note: t("Car, motorcycle or e-scooter, with reasons.", "Coche, moto o patinete, con sus motivos.") }, { href: "/cars/find/", label: t("Find your car", "Busca tu coche"), note: t("By budget and use.", "Por presupuesto y uso.") }, { href: "/motorcycles/#find", label: t("Find your motorcycle", "Busca tu moto"), note: t("By license, type and height.", "Por carnet, tipo y altura.") }
        ], "/used/"))}`
    });
}

export function usedPages() { hub(); checkPage(); recallPage(); }
