// The tax of a used vehicle in Spain: the official value of the year and what each region asks for. The rules are in js/tax.js and the prices in data/values/, one file for each brand (prueba/hacienda/empaca.py makes them from the order in the BOE).
import { es, t, number, euros } from "../js/lang.js";
import { YEAR, ORDER, REGIONS, BIKES, E_BIKES, DROP, CAMPER_DROP, percent, everywhere, official, print } from "../js/tax.js";
import { json, cars } from "./data.mjs";
import { esc, crumbs, faqData, more } from "./parts.mjs";
import { publish, section, questions, linkCards, steps, trimmed } from "./kit.mjs";

const PATH = "/used/spain-tax/";
const HOME = [t("Home", "Inicio"), "/"];
const HUB = [t("Used", "Segunda mano"), "/used/"];
const NAME = t("Used car tax in Spain", "Valor de Hacienda e ITP");
const index = json("data/values/index.json");
const count = (kind) => index[kind].reduce((sum, [, , many]) => sum + many, 0);
export const taxCount = { cars: count("cars"), campers: count("campers"), brands: index.cars.length };

/* ---------- The way in from the page of each vehicle ---------- */

// The brands that are not written the same in the site and in the table.
const SLUGS = { "great-wall": "gwm", saic: "mg" };
// And the models: the sports version of a car is in the table with the rest of its family, and some are sold here with another name.
const SAME = {
    "audi.s5": "A5", "audi.rsq8": "Q8", "audi.rs3": "A3", "audi.rs7": "A7", "audi.rs6": "A6", "audi.etrongt": "e-tron", "bmw.m240i": "Serie 2", "byd.yuanplus": "Atto 3", "byd.songplus": "Seal U", "byd.seagull": "Dolphin", "mclaren.720s": "Todos",
    "mercedes.gls": "GLS", "mercedes.sl": "SL", "mercedes.maybach": "Clase S", "mini.cooper": "3 y 5 puertas", "mini.john_cooper_works": "3 y 5 puertas", "mini.electric": "3 y 5 puertas", "mitsubishi.mirage": "Space Star / Space", "mitsubishi.pajero": "Montero", "toyota.gr86": "GT86 / GR86", "toyota.gryaris": "Yaris"
};
const files = {};
// The cars of the site that are not in the table, even if it has something with a similar name.
const ABSENT = json("content/spain-used.json");
const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
// The model of the table a car of the site belongs to: the longest of its names that starts the name of the car. null when the table does not have it.
export function familyOf(car) {
    if (ABSENT[car.id] === null) return null;
    const slug = SLUGS[car.slug] || car.slug;
    if (!index.cars.some(([known]) => known === slug)) return null;
    const names = Object.keys(files[slug] ||= json(`data/values/cars/${slug}.json`));
    if (SAME[car.id]) {
        if (!names.includes(SAME[car.id])) throw new Error(`tools/tax-page.mjs: ${SAME[car.id]} is not in the table (${car.id})`);
        return { slug, name: SAME[car.id] };
    }
    const own = ` ${plain(car.model).replace(/^mg /, "")} `;
    const found = names.filter((name) => own.startsWith(` ${plain(name)} `) || own.replaceAll(" ", "") === plain(name).replaceAll(" ", "")).sort((a, b) => plain(b).length - plain(a).length || a.length - b.length)[0];
    return found ? { slug, name: found } : null;
}
export const versionsOf = ({ slug, name }) => files[slug][name];
// The versions whose price does not fit the others, for the calculator to warn about them: those of the cars with a page and the rest of the table. Each one as "brand:version".
const oddOnes = () => {
    const list = Object.entries(json("content/spain-odd.json")).filter(([slug]) => slug !== "about").flatMap(([slug, those]) => those.map(([name, fresh]) => [slug, name, fresh]));
    cars.forEach((car) => { const own = ABSENT[car.id]?.odd; if (own) list.push(...own.map(([name, fresh]) => [SLUGS[car.slug] || car.slug, name, fresh])); });
    return [...new Set(list.flatMap(([slug, name, fresh]) => {
        const found = Object.values(files[slug] ||= json(`data/values/cars/${slug}.json`)).flat().filter((version) => version[0] === name && version[7] === fresh);
        if (!found.length) throw new Error(`content/spain-odd.json: ${name} at ${fresh} is not in the table any more (${slug})`);
        return found.map((version) => `${slug}:${print(version)}`);
    }))].join(" ");
};
export function taxUrl(entry) {
    if (entry.kind === "bike") return entry.ev ? `${PATH}?kind=bike&amp;kw=0` : entry.cc ? `${PATH}?kind=bike&amp;cc=${Math.round(entry.cc)}` : null;
    const family = familyOf(entry);
    return family ? `${PATH}?brand=${family.slug}&amp;model=${encodeURIComponent(family.name)}` : null;
}

// Only on the Spanish pages: whoever reads about a car in English is seldom buying it there.
export const taxMore = (entry) => { const url = es && taxUrl(entry); return url ? more(url, entry.kind === "bike" ? "El impuesto de comprarla usada" : `El impuesto de un ${esc(entry.model)} usado`) : ""; };

/* ---------- The page ---------- */

const NOW = { year: YEAR, month: 1 };
// What the page shows before anyone chooses: an ordinary car, with its name on it.
const sample = json("data/values/cars/seat.json").Ibiza.find(([name, , , , , cv]) => name.startsWith("IBIZA 1.0 Eco TSI S&S 5p") && cv === 95);
if (!sample) throw new Error("tools/tax-page.mjs: the car of the example is not in the table any more");
const [, , , cc, , cv, fiscal, fresh] = sample;
const example = { kind: "car", fresh, over: 6, cc, kw: 0, fiscal, electric: false, hybrid: false, label: "", hired: false, paid: 0 };
const EXAMPLE = t(`A SEAT Ibiza 1.0 TSI, ${cv} hp, first registered in May 2020. For the tax office it is worth ${euros(official(example).value)}.`, `Un SEAT Ibiza 1.0 TSI de ${cv} CV matriculado en mayo de 2020. Para Hacienda vale ${euros(official(example).value)}.`);

const option = (value, label) => `<option value="${value}">${label}</option>`;
const MONTHS = Array.from({ length: 12 }, (_, at) => new Intl.DateTimeFormat(t("en", "es"), { month: "long" }).format(new Date(2027, at, 15)));
const years = Array.from({ length: 30 }, (_, at) => YEAR - at);
const field = (label, hint, control, more = "") => `<label class="tax__field"${more}><span>${label}</span>${control}${hint ? `<small>${hint}</small>` : ""}</label>`;
const box = `<form class="tax__form" data-tax data-values="${YEAR}" data-odd="${oddOnes()}" autocomplete="off">
<div class="tax__pair" data-for="car camper">${field(t("Brand", "Marca"), "", `<select name="brand"><option value="">${t("Choose", "Elige")}</option></select>`)}${field(t("Model", "Modelo"), "", `<select name="model" disabled><option value="">${t("Model", "Modelo")}</option></select>`)}</div>
<div class="tax__pair" data-for="bike" hidden>${field(t("Engine", "Motor"), "", `<select name="power"><option value="cc">${t("Gasoline", "De gasolina")}</option><option value="kw">${t("Electric", "Eléctrica")}</option></select>`)}${field(`<b data-size="cc">${t("Engine size, cc", "Cilindrada, en cc")}</b><b data-size="kw" hidden>${t("Power, kW", "Potencia, en kW")}</b>`, `<b data-size="cc">${t("Box P.1 of the papers.", "Casilla P.1 de los papeles.")}</b><b data-size="kw" hidden>${t("Box P.2 of the papers.", "Casilla P.2 de los papeles.")}</b>`, `<input name="size" type="number" inputmode="decimal" min="1" max="9000" step="any" placeholder="${t("e.g. 125", "p. ej. 125")}">`)}</div>
<div class="tax__pair">${field(t("Registered in", "Matriculado en"), t("The first time: box B of the papers.", "La primera vez: casilla B del permiso."), `<select name="year"><option value="">${t("Year", "Año")}</option>${years.map((year) => option(year, year)).join("")}${option(YEAR - 30, t(`${YEAR - 30} or before`, `${YEAR - 30} o antes`))}</select>`)}${field(t("Month", "Mes"), t("It can change the result.", "Puede cambiar el resultado."), `<select name="month"><option value="">${t("I do not know", "No lo sé")}</option>${MONTHS.map((month, at) => option(at + 1, month)).join("")}</select>`)}</div>
<fieldset class="pick" data-for="car camper" data-pick hidden><legend>${t("Version", "Versión")}</legend><div class="pick__one" data-pick-one hidden></div><div data-pick-all><div class="pick__find" data-pick-find><select name="fuel" aria-label="${t("Fuel", "Combustible")}"></select><select name="force" aria-label="${t("Power", "Potencia")}"></select><input type="search" name="find" aria-label="${t("Words of the version", "Palabras de la versión")}" placeholder="${t("Trim: Style, DSG…", "Acabado: Style, DSG…")}"></div><p class="pick__count" data-pick-count role="status"></p><ul class="pick__list" data-pick-list></ul><p class="pick__more" data-pick-more></p></div></fieldset>
<div class="tax__pair">${field(t("Region where you live", "Tu comunidad"), t("The one of the buyer.", "La de quien compra."), `<select name="region"><option value="">${t("Choose", "Elige")}</option>${REGIONS.map((region) => option(region.id, region.name)).join("")}</select>`)}${field(t("What you will pay, €", "Lo que vas a pagar, €"), t("Optional. The higher figure counts.", "Opcional. Cuenta la cifra más alta."), `<input name="paid" type="number" inputmode="numeric" min="0" max="9999999" step="1">`)}</div>
<fieldset class="tax__label" data-label hidden><legend>${t("Label on the windshield", "Etiqueta de la DGT")}</legend><div class="chips">${[["0", t("0 emissions", "0 emisiones")], ["eco", "ECO"], ["no", t("Another or none", "Otra o ninguna")]].map(([value, label]) => `<label class="tax__chip"><input type="radio" name="label" value="${value}"><span>${label}</span></label>`).join("")}</div></fieldset>
<label class="tax__check"><input type="checkbox" name="hired"><span>${t("It has been a taxi, a driving-school or a rental vehicle for more than six months", "Ha sido taxi, de autoescuela o de alquiler sin conductor más de seis meses")}</span></label>
</form>`;

// How much of the price is left each year.
const rungs = (table) => table.map((left, at) => `<li data-over="${at}"><b>${left}<i aria-hidden="true">%</i></b><span class="fade__bar" style="--v:${left / 100}"></span><small>${at}${at === table.length - 1 ? "+" : ""}</small></li>`).join("");
const fade = `<div class="fade"><h3>${t("Cars and motorcycles, by whole years since they were registered", "Coches y motos, por años cumplidos")}</h3><ol data-fade="car">${rungs(DROP)}</ol></div><p class="note" style="margin-top:1.25rem">${t(`Camper vans have their own scale, which falls more slowly: ${CAMPER_DROP[5]}% after five years, ${CAMPER_DROP[10]}% after ten and 10% from eighteen on.`, `Las autocaravanas tienen su propia escala, que baja más despacio: ${percent(CAMPER_DROP[5])} pasados cinco años, ${percent(CAMPER_DROP[10])} pasados diez y 10&nbsp;% desde los dieciocho.`)}</p>`;

const sizes = (table, unit) => `<div class="table-box"><table class="table"><thead><tr><th scope="col">${unit}</th><th scope="col">${t("Price new", "Valor de nueva")}</th></tr></thead><tbody>${table.map(([limit, price], at) => `<tr><th scope="row">${at === table.length - 1 ? t(`Over ${number(table[at - 1][0])}`, `Más de ${number(table[at - 1][0])}`) : t(`Up to ${number(limit)}`, `Hasta ${number(limit)}`)}</th><td>${euros(price)}</td></tr>`).join("")}</tbody></table></div>`;

const rules = `<dl class="rules rules--tax">${REGIONS.map((region) => `<div id="${region.id}"><dt>${region.name}</dt><dd><b>${region.main === null ? "—" : percent(region.main)}</b><div><p>${region.line}</p><small>${region.term ? `${t("Term", "Plazo")}: ${region.term}. ` : ""}<a href="${region.law[1]}">${region.law[0]}</a>${(region.more || []).map(([name, href]) => ` · <a href="${href}">${name}</a>`).join("")}</small></div></dd></div>`).join("")}</dl>
<p class="note" style="margin-top:1.25rem">${t("The rate is for a private buyer. Vehicles registered as historic, and vans registered for goods, have other rules in some regions. We read the laws on December 29, 2026: confirm yours on the page of your tax office before you pay.", "El tipo es para un particular. Los vehículos históricos y las furgonetas matriculadas como comerciales tienen otras reglas en algunas comunidades. Leímos las leyes el 29 de diciembre de 2026: confirma la tuya en la web de tu comunidad antes de pagar.")}</p>`;

const DGT = "https://sede.dgt.gob.es/es/vehiculos/transferencias-de-vehiculos/";
const faq = [
    { q: t("Who pays, the buyer or the seller?", "¿Quién paga, quien compra o quien vende?"), a: t("The buyer, in the region where the buyer lives. Where the car was registered or where you sign makes no difference.", "Quien compra, y en la comunidad donde vive. Da igual dónde esté matriculado el coche o dónde firméis.") },
    { q: t("And if I pay less than the official value?", "¿Y si lo compro por menos de lo que dice la tabla?"), a: t("The tax is worked out on the higher of the two. If the tax office corrects the value and you think it is wrong, you can ask for a second expert valuation, the “tasación pericial contradictoria”.", "El impuesto se calcula sobre la cifra más alta de las dos. Si Hacienda te corrige el valor y crees que se equivoca, puedes pedir una tasación pericial contradictoria.") },
    { q: t("Do I pay it if I buy from a dealer?", "¿Lo pago si compro en un concesionario?"), a: t("No. A professional sells with VAT, which is already in the price, and gives you an invoice. This tax is for sales between private people.", "No. Un profesional vende con IVA, que ya va en el precio, y te da factura. Este impuesto es para las compras entre particulares.") },
    { q: t("When does the value go down?", "¿Cuándo baja el valor?"), a: t("The day after each anniversary of the first registration. If it is about to turn a year older, waiting a few days can save you money.", "El día siguiente a cada aniversario de la primera matriculación. Si está a punto de cumplir años, esperar unos días puede ahorrarte dinero.") },
    { q: t("What are fiscal horsepower?", "¿Qué son los caballos fiscales?"), a: t("A figure for taxes that comes from the size and the number of cylinders, or from the power in an electric car. It is in the technical papers, and it is not the power of the car: one of 150 hp can have 11.", "Una cifra para impuestos que sale de la cilindrada y el número de cilindros, o de la potencia si es eléctrico. Viene en la ficha técnica y no es la potencia del coche: uno de 150 CV puede tener 11.") },
    { q: t("My version is not in the list. What do I do?", "Mi versión no está en la lista. ¿Qué hago?"), a: t("Choose the closest one in engine, power and years: it gives you an idea. For the figure on the form, ask your tax office.", "Elige la más parecida en motor, potencia y años: te da una idea. Para la cifra que va en el impreso, pregunta en la oficina de tu comunidad.") }
];

export function taxPage() {
    publish({
        path: PATH, ads: true, scripts: ["/js/tax-page.js"], trail: [HOME, HUB, [NAME, ""]], image: "/images/photos/dash-keys-1216.webp",
        data: [faqData(faq), { "@type": "WebApplication", name: t(`Used vehicle tax in Spain, ${YEAR}`, `Calculadora del ITP de vehículos usados ${YEAR}`), applicationCategory: "FinanceApplication", operatingSystem: t("Any", "Cualquiera"), isAccessibleForFree: true, offers: { "@type": "Offer", price: 0, priceCurrency: "EUR" } }],
        title: t(`Used Car Tax in Spain ${YEAR}: Calculator | Engine Starters`, `Calcular ITP de un coche: tablas ${YEAR} | Engine Starters`),
        description: trimmed(t(`The official ${YEAR} value of ${number(count("cars"))} car versions, camper vans and motorcycles, and the transfer tax in each region of Spain, step by step.`, `Valor de Hacienda ${YEAR} de ${number(count("cars"))} versiones de coche, autocaravanas y motos, y el impuesto de transmisiones en cada comunidad, con la cuenta hecha.`)),
        main: `${crumbs([HOME, HUB, [NAME]])}
<section class="wrap open"><div class="open__in"><h1>${t("Used vehicle tax in Spain", "Calcula el ITP de un usado")}</h1><p class="lead">${t(`If you buy from a private person, you pay the transfer tax, the ITP. Choose the vehicle and your region: we give you its official value for ${YEAR} and the sum, step by step.`, `Si compras a un particular, pagas el ITP, el impuesto de transmisiones. Elige el vehículo y tu comunidad: te damos su valor de Hacienda en ${YEAR} y la cuenta, paso a paso.`)}</p>
<div class="chips" data-js role="group" aria-label="${t("What are you buying?", "¿Qué vas a comprar?")}">${[["car", t("Car", "Coche")], ["bike", t("Motorcycle", "Moto")], ["camper", t("Camper van", "Autocaravana")]].map(([kind, label], at) => `<button class="chip" type="button" data-kind="${kind}" aria-pressed="${!at}">${label}</button>`).join("")}</div></div></section>
<section class="section section--flush"><div class="wrap"><div class="tax" data-js>${box}<div class="tax__out" data-out aria-live="polite"><p class="tax__wait">${t("The sum will be here.", "Aquí sale la cuenta.")}</p></div></div>
<noscript><p class="note">${t("The calculator needs JavaScript. The rules of each region and the percentages are below.", "La calculadora necesita JavaScript. Las reglas de cada comunidad y los porcentajes están más abajo.")}</p></noscript></div></section>
<section class="section surface" id="regions"><div class="wrap"><div class="section__head section__head--split"><h2>${t("The same one, in every region.", "El mismo, en cada comunidad.")}</h2><p class="lead" data-every-lead>${esc(EXAMPLE)}</p></div><div class="bars"><div class="bar bar--wide bar--tax" data-every>${everywhere(example)}</div></div><p class="note" style="margin-top:1.25rem">${t("You pay where you live, not where you buy. * Navarre works out the value with its own table, so its figure is approximate. The Basque Country has its own rules and is not here.", "Pagas donde vives, no donde compras. * Navarra calcula el valor con su propia tabla: su cifra es aproximada. El País Vasco tiene normas propias y no está aquí.")}</p></div></section>
${section(t("What each region asks for.", "Lo que pide cada comunidad."), rules)}
${section(t("What it is worth as it gets older.", "Lo que vale según cumple años."), fade, { cls: "surface", lead: t("The part of the price new that the tax office counts.", "La parte del valor de nuevo que cuenta Hacienda.") })}
${section(t("Motorcycles have one price for each size.", "Las motos, un precio por cilindrada."), `<div class="tax__tables">${sizes(BIKES, t("Gasoline, cc", "De gasolina, cc"))}${sizes(E_BIKES, t("Electric, kW", "Eléctricas, kW"))}</div>`, { lead: t("The brand makes no difference. The percentage for its age goes on top.", "La marca da igual. Sobre ese valor va el porcentaje de su edad.") })}
<section class="section surface"><div class="wrap"><div class="section__head"><h2>${t("How to pay it.", "Cómo se paga.")}</h2></div>${steps([
            { label: t("Sign the contract", "Firma el contrato"), text: t("With the price, the date and the time. The term starts the next day.", "Con el precio, la fecha y la hora. El plazo empieza al día siguiente.") },
            { label: t("File the form", "Presenta el impreso"), text: t("Form 620, or 621 in some regions, on the page of your tax office. It is also filed when the result is zero, unless your region says otherwise.", "El modelo 620, o el 621 en algunas comunidades, en la web de tu comunidad. También se presenta si sale cero, salvo que tu comunidad diga otra cosa.") },
            { label: t("Change the name", "Cambia el titular"), text: t("The DGT asks for the proof of the tax, and gives you 30 days from the contract.", "La DGT te pide el justificante del impuesto y te da 30 días desde el contrato.") }
        ])}<p class="mores">${more(DGT, t("The transfer, at the DGT", "La transferencia, en la DGT"))}</p></div></section>
${questions(faq)}
${section(t("What changes in 2027.", "Qué cambia en 2027."), `<p class="mores" style="margin-top:0">${more(`${PATH}study-2027/`, t("See the study", "Ver el estudio"))}</p>`, { lead: t("Many trims now share one price, and it is almost always that of the dearest.", "Muchos acabados comparten ahora un solo precio, y casi siempre es el del más caro.") })}
${section(t("Before you pay.", "Antes de pagar."), linkCards([
            { href: "/used/checklist/", label: t("Inspection list", "Lista de revisión"), note: t("Point by point, on your phone.", "Punto por punto, en el móvil.") }, { href: "/used/recalls/", label: t("Recalls", "Llamadas a revisión"), note: t("What has failed in that model.", "Qué ha fallado en ese modelo.") }, { href: "/guides/what-a-car-really-costs-per-month/", label: t("What it costs a month", "Lo que cuesta al mes"), note: t("With loan, fuel and insurance.", "Con préstamo, combustible y seguro.") }
        ], PATH), { cls: "surface" })}
<section class="section"><div class="wrap"><p class="note">${es ? `Los precios medios y los porcentajes son los de la <a href="${ORDER.url}">${ORDER.name}, de 17 de diciembre</a>, en vigor desde el 1 de enero de ${YEAR}: ${number(count("cars"))} versiones de coche de ${index.cars.length} marcas y ${number(count("campers"))} de autocaravana. Basado en datos de la <a href="https://www.boe.es">Agencia Estatal Boletín Oficial del Estado</a>. Los hemos agrupado por modelos nosotros. Es una ayuda para hacer la cuenta, no asesoramiento fiscal.` : `The average prices and the percentages are those of the <a href="${ORDER.url}">${ORDER.name}, of December 17</a>, in force since January 1, ${YEAR}: ${number(count("cars"))} car versions of ${index.cars.length} brands and ${number(count("campers"))} of camper vans. Based on data from the <a href="https://www.boe.es">Agencia Estatal Boletín Oficial del Estado</a>. We have grouped them by model. This helps you with the sum, it is not tax advice.`}</p></div></section>`
    });
}
