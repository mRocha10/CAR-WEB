// The page of one car: its photo and figures, where it stands among cars of its kind, what it costs a month, its rivals and the sources.
import { metric, show, economy, economyLabel, SPRINT, NONE } from "../js/specs.js";
import { es, t, number, euros, worth, list as and, metric as units } from "../js/lang.js";
import { rivals } from "../js/rivals.js";
import { dollars, sizeText, cargoText } from "../js/verdict.js";
import { inches } from "../js/slot.js";
import { SIDE } from "../js/photo.js";
import { DEFAULTS, fields, monthly, money } from "../js/cost.js";
import { esc, icon, button, turner, enlarger, cut, thumb, photoOf, crumbs, scene, local } from "./parts.mjs";
import { cars, brands, spain, credits, models, studio, pictured, source, compareUrl, carUrl } from "./data.mjs";
import { fill } from "./fill.mjs";
import { ordinal, place, standing, strips } from "./strips.mjs";
import { verdicts } from "./kit.mjs";
import { carRecalls } from "./used-pages.mjs";
import { taxMore } from "./tax-page.mjs";
import { usedOf, usedSection } from "./used-car.mjs";

/* Where it stands */
const OPEN = ["sports", "muscle", "convertible"];
const KIND = { hatchback: "hatchbacks", sedan: t("sedans", "sedanes"), crossover: "crossovers", suv: t("SUVs", "SUV"), pickup: "pickups" };
// The cars it is measured against. Kinds with very few models borrow their closest neighbors.
export function peers(car) {
    const kind = Object.keys(KIND).find((style) => car.styles.includes(style));
    if (kind) return { name: KIND[kind], href: `/cars/types/${kind}/`, list: cars.filter((other) => other.styles.includes(kind)) };
    if (car.styles.includes("minivan")) return { name: t("cars with three rows", "coches con tres filas"), href: "/cars/types/minivan/", list: cars.filter((other) => other.cargo3 !== null) };
    return { name: t("sports, muscle and open cars", "deportivos, muscle cars y descapotables"), href: `/cars/types/${OPEN.find((style) => car.styles.includes(style))}/`, list: cars.filter((other) => OPEN.some((style) => other.styles.includes(style))) };
}
const RANKS = es
    ? [["price", "Precio", "más barato", "el precio", true], ["mpg", "Consumo", "que menos gasta", "el consumo"], ["range", "Autonomía eléctrica", "con más autonomía", "la autonomía"], ["cargo", "Maletero", "con más maletero", "el maletero"], ["sec", SPRINT, "más rápido en acelerar", "la aceleración"], ["hp", "Potencia", "más potente", "la potencia", true]]
    : [["price", "Price", "cheapest", "price", true], ["mpg", "Fuel economy", "most frugal", "fuel economy"], ["range", "Electric range", "longest range", "range"], ["cargo", "Cargo space", "roomiest", "cargo space"], ["sec", "0-60 mph", "quickest", "pace"], ["hp", "Power", "most powerful", "power", true]];

// Electric ranges only compare inside the same test, so they are measured against every electric car in it.
const sameTest = (car) => (key) => (key === "range" ? { name: t(`electric cars in the ${car.test} test`, `eléctricos medidos con la prueba ${car.test}`), list: cars.filter((other) => other.test === car.test && other.range !== null) } : null);

// What the ranks say in two or three sentences.
function verdict(car, list) {
    const group = peers(car);
    const own = list.filter((row) => row.key !== "range").sort((a, b) => a.share - b.share);
    const strong = own.filter((row) => row.share <= 0.34).slice(0, 2);
    const weak = [...own].reverse().find((row) => row.share >= 0.66);
    const say = [];
    const range = list.find((row) => row.key === "range");
    if (es) {
        const every = `los ${group.list.length} ${group.name} de esta web`;
        say.push(strong.length ? `Entre ${every}, es ${and(strong.map((row) => place(row.rank, row.word)))}.` : `Está en mitad de la tabla entre ${every}, sin ninguna cifra que destaque.`);
        if (weak) say.push(`Su punto flojo es ${weak.topic}: ${weak.rank === weak.of ? `el último de ${weak.of}` : `${weak.rank}.º de ${weak.of}`}.`);
        if (range) say.push(`Recorre ${show("range", car)} en la prueba ${car.test}: ${range.rank === 1 ? "el que más" : `${range.rank}.º`} de los ${range.of} eléctricos medidos así.`);
        return say.join(" ");
    }
    if (strong.length) say.push(`Of the ${group.list.length} ${group.name} we list, it is ${and(strong.map((row) => place(row.rank, row.word)))}.`);
    else say.push(`It sits in the middle of the ${group.list.length} ${group.name} we list, with no figure that stands out.`);
    if (weak) say.push(`Its weak point is ${weak.topic}: ${weak.rank === weak.of ? "the last" : ordinal(weak.rank)} of ${weak.of}.`);
    if (range) say.push(`It goes ${show("range", car)} on the ${car.test} test, ${range.rank === 1 ? "the longest" : ordinal(range.rank)} of the ${range.of} electric cars measured that way.`);
    return say.join(" ");
}

/* What it costs a month */
function cost(car) {
    // A car with no price in Spain starts from its American one, turned into euros.
    const price = es && !car.eur ? Math.round(worth(car) / 100) * 100 : worth(car);
    const now = monthly(car, DEFAULTS, price);
    const keys = ["down", "apr", "term", "miles", car.ev ? "power" : "gas"];
    const burns = car.ev ? t("Electricity", "Luz") : car.fuel === "diesel" ? t("Fuel", "Combustible") : t("Gas", "Gasolina");
    const basis = es ? (car.ev ? (car.kwh ? `La luz sale del consumo que mide la EPA, ${number(car.kwh / 1.609344, 1)} kWh cada 100 km, cargando en casa.` : `La luz sale del tamaño de la batería y de la autonomía ${car.test}, cargando en casa. En la práctica suele ser algo más.`) : "El combustible usa la media entre el consumo en ciudad y en carretera.") : car.ev ? (car.kwh ? `Electricity uses the EPA figure of ${car.kwh} kWh every 100 miles, charged at home.` : `Electricity uses the battery size and the ${car.test} range, charged at home. Real use is usually a little higher.`) : `${burns} uses the average of the city and highway figures.`;
    return `<section class="section surface" id="cost"><div class="wrap"><div class="section__head section__head--split"><h2>${t("What it costs a month", "Lo que cuesta al mes")}</h2><p class="lead">${t("Put in your own numbers. For a used one, type the asking price instead of ours.", "Pon tus números. Si es de segunda mano, escribe el precio que te piden.")}</p></div>
<div class="cost" data-cost='${JSON.stringify({ price, mpg: car.mpg, mpge: car.mpge, range: car.range, kwh: car.kwh, tank: car.tank })}'><div class="cost__out"><p class="cost__total"><b data-total>${money(now.total)}</b> ${t("a month", "al mes")}</p><div class="cost__bar" aria-hidden="true"><i data-bar style="--v:${(now.loan / now.total).toFixed(4)}"></i></div><dl><div><dt>${t("Loan", "Préstamo")}</dt><dd data-loan>${money(now.loan)}</dd></div>${now.energy === null ? "" : `<div><dt>${burns}</dt><dd data-energy>${money(now.energy)}</dd></div>`}</dl></div>
<form class="cost__form"><div class="field"><label for="cost-price">${t("Price of the car, $", "Precio del coche, €")}</label><input id="cost-price" name="price" type="number" inputmode="numeric" min="500" max="9999999" step="1" value="${price}"></div>${fields(DEFAULTS, keys)}</form></div>
<p class="note cost__note">${t("An estimate, not a loan offer. It leaves out insurance, service, tires, taxes and what the car loses in value.", "Es una estimación, no una oferta de préstamo. Deja fuera el seguro, las revisiones, los neumáticos, los impuestos y lo que el coche pierde de valor.")} ${basis} ${es ? `${car.eur ? "" : "Este coche no tiene precio en España: empezamos con el de Estados Unidos, pasado a euros y sin impuestos. "}Los números de partida son medias de España: <a href="https://www.bde.es/webbe/es/estadisticas/compartido/datos/pdf/a1904.pdf">interés de un préstamo al consumo</a> de uno a cinco años (Banco de España, octubre de 2026), <a href="https://www.dgt.es/menusecundario/dgt-en-cifras/dgt-en-cifras-resultados/dgt-en-cifras-detalle/Kilometros-anualizados-recorridos-por-el-parque-movil-2025/">kilómetros al año</a> (DGT, 2025), <a href="https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en">gasolina</a> (Comisión Europea, 7 de diciembre de 2026) y <a href="https://ec.europa.eu/eurostat/databrowser/view/nrg_pc_204/default/table">luz en casa</a> (Eurostat, primer semestre de 2026).` : `The starting numbers are averages for the United States: <a href="https://www.experian.com/blogs/ask-experian/average-car-loan-interest-rates-by-credit-score/">new-car loan rate</a>, <a href="https://www.fhwa.dot.gov/policyinformation/pubs/our_nations_highways_2026/drivers.cfm">miles per driver</a> and <a href="https://www.eia.gov/outlooks/steo/">energy prices</a>, December 2026.`}</p>${!usedOf(car) && taxMore(car) ? `<p class="mores">${taxMore(car)}</p>` : ""}</div></section>`;
}

/* Rivals */
function against(car, other) {
    const say = [];
    const both = es && car.eur && other.eur;
    const gap = both ? other.eur - car.eur : other.price - car.price;
    if (es) {
        const apart = (key, unit) => Math.abs(unit(other[key]) - unit(car[key]));
        if (Math.abs(gap) >= 100) say.push(`${(both ? euros : dollars)(Math.abs(gap))} ${gap > 0 ? "más" : "menos"}`);
        if (car.sec !== null && other.sec !== null && Math.abs(other.sec - car.sec) >= 0.3) say.push(`${number(Math.abs(other.sec - car.sec), 1)} s ${other.sec > car.sec ? "más lento" : "más rápido"} hasta 96 km/h`);
        if (car.cargo !== null && other.cargo !== null && Math.abs(other.cargo - car.cargo) >= 2) say.push(`${number(apart("cargo", units.liters))} litros ${other.cargo > car.cargo ? "más" : "menos"} de maletero`);
        return say.length ? `${say.join(", ")}.` : "Cifras casi iguales.";
    }
    if (Math.abs(gap) >= 100) say.push(`${dollars(Math.abs(gap))} ${gap > 0 ? "more" : "less"}`);
    if (car.sec !== null && other.sec !== null && Math.abs(other.sec - car.sec) >= 0.3) say.push(`${Math.abs(other.sec - car.sec).toFixed(1)} s ${other.sec > car.sec ? "slower" : "quicker"} to 60 mph`);
    if (car.cargo !== null && other.cargo !== null && Math.abs(other.cargo - car.cargo) >= 2) say.push(`${Math.round(Math.abs(other.cargo - car.cargo))} cu ft ${other.cargo > car.cargo ? "more" : "less"} cargo`);
    return say.length ? `${say.join(", ")}.` : "Almost the same figures.";
}
const rivalCards = (car, list) => `<div class="duels rail">${list.map((other) => `<a class="duel" href="${compareUrl([car, other])}"><div class="photo">${cut(other, { pose: "r", alt: esc(other.name), sizes: "(max-width: 760px) 92vw, 410px" })}</div><b>${esc(other.name)}</b><span>${against(car, other)}</span><em class="more">${t("Compare the two", "Comparar los dos")}${icon.arrow}</em></a>`).join("")}</div>`;

/* Where the figures come from */
const SITE_NAME = { "media.audiusa.com": "Audi media", "supercars.net": "Supercars.net", "luxe.digital": "Luxe Digital", "newsroom.bmwgroup.com": "BMW Group press", "media.vw.com": "Volkswagen media", "evspecifications.com": "EV Specifications", "pressroom.toyota.com": "Toyota pressroom", "acuranews.com": "Acura News", "genesisnewsusa.com": "Genesis News", "carmagazine.co.uk": "CAR Magazine", "news.gm.com": "GM News", "news.chevrolet.com": "Chevrolet News", "media.ford.com": "Ford Media", "paultan.org": "Paul Tan", "hondanews.com": "Honda News", "encycarpedia.com": "encyCARpedia", "media.jaguar.com": "Jaguar media", "pressroom.lexus.com": "Lexus pressroom", "fortune.com": "Fortune", "media.subaru.com": "Subaru media", "toyota.com": "Toyota", "media.toyota.co.uk": "Toyota UK media", "prnewswire.com": "PR Newswire", "hyundai.com": "Hyundai", "lambocars.com": "LamboCars", "hotcars.com": "HotCars", "newatlas.com": "New Atlas", "koenigsegg.com": "Koenigsegg", "pagani.com": "Pagani", "public.opendatasoft.com": t("EPA fuel economy data", "Datos de consumo de la EPA"), "en.wikipedia.org": "Wikipedia", "cars.com": "Cars.com", "kbb.com": "Kelley Blue Book", "edmunds.com": "Edmunds", "zeroto60times.com": "Zero to 60 Times", "autoexpress.co.uk": "Auto Express", "truecar.com": "TrueCar", "cargurus.com": "CarGurus", "ev-database.org": "EV Database", "topgear.com": "Top Gear", "carbuzz.com": "CarBuzz", "parkers.co.uk": "Parkers", "insideevs.com": "InsideEVs", "motormatchup.com": "Motor Matchup", "download.newsroom.porsche.com": "Porsche Newsroom", "press.bmwgroup.com": "BMW Group press", "volvocars.com": "Volvo Cars", "tesla.com": "Tesla", "lamborghini.com": "Lamborghini", "subaru.com": "Subaru", "byd.com": "BYD", "media.mitsubishicars.com": "Mitsubishi media", "carmax.com": "CarMax", "thedrive.com": "The Drive", "iseecars.com": "iSeeCars", "caredge.com": "CarEdge", "autoblog.com": "Autoblog", "truedelta.com": "TrueDelta", "jdpower.com": "J.D. Power", "slashgear.com": "SlashGear", "skoda.co.uk": "Skoda UK", "autos.yahoo.com": "Yahoo Autos", "uk.news.yahoo.com": "Yahoo News UK", "motor1.com": "Motor1", "carbuyer.co.uk": "Carbuyer", "honestjohn.co.uk": "Honest John", "whatcar.com": "What Car?", "aol.com": "AOL Autos", "carscoops.com": "Carscoops", "motortrend.com": "MotorTrend", "carvana.com": "Carvana", "news.dupontregistry.com": "duPont Registry", "gmauthority.com": "GM Authority", "autocarindia.com": "Autocar India", "jalopnik.com": "Jalopnik", "drivearabia.com": "DriveArabia", "carsguide.com.au": "CarsGuide", "hondainfocenter.com": "Honda Info Center", "media.lotuscars.com": "Lotus media", "news.mazdausa.com": "Mazda USA news", "media.mbusa.com": "Mercedes-Benz USA media", "mbusa.com": "Mercedes-Benz USA", "usa.nissannews.com": "Nissan USA news", "nissanusa.com": "Nissan USA", "electrek.co": "Electrek", "businesswire.com": "Business Wire", "gwm.com.my": "GWM Malaysia", "evkx.net": "EVKX", "auto-data.net": "Auto-Data" };
export const siteOf = (url) => { const host = new URL(url).hostname.replace(/^www\./, ""); return SITE_NAME[host] || host; };
const spanishPrice = (text) => `${text.slice(1).replaceAll(",", ".")} ${{ "£": "libras", "₽": "rublos", "¥": "yuanes" }[text[0]]}`;
// The version whose price we give in Spain: "Ibiza 1.0 TSI Style, de 95 CV".
const herePrice = ({ name, cv }) => `${name}${cv ? `, de ${cv} CV` : ""}`;
function sources(car) {
    const { sources: list, converted, sprint, spain: own } = car.notes;
    const order = own?.year ? spain.before : spain.from;
    const seen = {};
    const links = list.map((url) => { const name = siteOf(url); seen[name] = (seen[name] || 0) + 1; return `<li><a href="${esc(url)}" rel="nofollow">${esc(name)}${seen[name] > 1 ? `, ${t("page", "página")} ${seen[name]}` : ""}</a></li>`; });
    if (es && own) links.push(`<li><a href="${order.url}">BOE, ${order.order}</a></li>`);
    const notes = es ? [
        car.version ? `Las cifras son de una versión concreta: ${car.version}.` : "La fuente no dice la versión exacta, así que toma estas cifras como las típicas del modelo.",
        "Guardamos las cifras en unidades americanas y aquí las pasamos a métricas, así que alguna puede variar un poco por el redondeo.",
        own ? `El precio es el del ${herePrice(own)}: el valor medio que da Hacienda para ${order.year} a uno con menos de un año, con impuestos.${own.year ? ` Es el de ${own.year} porque en la tabla de ${spain.from.year} esa versión ya no está o va junta con otras más caras.` : ""} La tarifa de uno nuevo suele ser más alta.${own.other !== undefined ? ` En España no hay una versión con el mismo motor que la de esta ficha, así que es la más parecida${typeof own.other === "number" && Math.abs(own.other) >= 5 ? `, con un ${Math.abs(own.other)} % ${own.other > 0 ? "más" : "menos"} de potencia` : ""}.` : ""} Si lo comparas con un coche sin precio en España, los dos salen en dólares, con el de lista en Estados Unidos${converted || car.abroad ? " o su conversión" : ""}.` : converted ? `${car.abroad ? "No se vende en Estados Unidos. " : ""}Hemos convertido a dólares su precio de lista, ${spanishPrice(converted)}, ${converted.startsWith("£") ? "sin el IVA británico" : converted.startsWith("₽") ? "sin el IVA ruso" : "tal como figura en China"}. Sirve solo de orientación.` : car.abroad ? "Esta marca no tiene concesionarios en Estados Unidos, así que el precio en dólares es una conversión aproximada." : "Hacienda no da ningún valor para este coche en España, así que ponemos el de lista en Estados Unidos, en dólares y sin impuestos.",
        sprint ? "La aceleración está medida hasta 100 km/h, que se tarda un poco más que hasta 96." : null,
        credits[car.id].shows ? `La foto muestra el ${credits[car.id].shows}.` : "El año o el acabado de la foto puede no ser el de las cifras."
    ].filter(Boolean) : [
        car.version ? `The figures are for one version: ${car.version}.` : "The source does not name the exact version, so treat these figures as typical for the model.",
        converted ? `${car.abroad ? "It is not sold in the United States. " : ""}We converted its list price, ${converted}, ${converted.startsWith("£") ? "without British sales tax" : converted.startsWith("₽") ? "without Russian sales tax" : "as listed in China"}. It is a rough guide.` : car.abroad ? "This brand has no dealers in the United States, so the dollar price is an approximate conversion." : null,
        sprint ? "The acceleration time was measured to 62 mph (100 km/h), which takes slightly longer than 60." : null,
        credits[car.id].shows ? `The photo shows the ${credits[car.id].shows}.` : "The year or trim in the photo may differ from the one measured."
    ].filter(Boolean);
    return `<div class="split" id="sources"><h2>${t("Where the figures come from", "De dónde salen las cifras")}</h2><div class="sources"><ul class="sources__links">${links.join("")}</ul>${notes.map((text) => `<p>${esc(text)}</p>`).join("")}${es && own ? `<p>Basado en datos de la <a href="https://www.boe.es">Agencia Estatal Boletín Oficial del Estado</a>.</p>` : ""}<p>${t("Photo by", "Foto de")} ${source(car)}, ${t("cropped and relit with the plate hidden.", "recortada, con la luz ajustada y la matrícula tapada.")}</p><p>${t("Found a mistake?", "¿Has visto un error?")} <a href="/contact/">${t("Tell us", "Dínoslo")}</a> ${t("and we will check it.", "y lo revisamos.")}</p></div></div>`;
}

// The car from the side with its measures on it, over lines that mark every meter (every five feet in English). Only the ones with a 3D model have that picture.
const SPACE = t("Space and size", "Espacio y medidas");
const measured = (car) => Boolean(car.L && studio[car.id]);
function measure(car, rows) {
    const [left, top, right, bottom] = studio[car.id];
    const percent = (value) => `${(value * 100).toFixed(2)}%`;
    const step = (es ? 1 : 1.524) / SIDE.car.wide;
    const [long, , high] = es ? [car.L, car.W, car.H].map(inches) : [car.L, car.W, car.H].map((value) => `${value.toFixed(1).replace(/\.0$/, "")} in`);
    // The picture has air over the car: what is left out of it, as a part of its width.
    const air = Math.max(0, top * 0.5625 - 0.075);
    return `<div class="measure"><div class="measure__view"><div class="measure__in" style="--air:-${percent(air)};--step:${percent(step / (right - left))};--x0:${percent(left)};--x1:${percent(1 - right)};--y0:${percent(top)};--y1:${percent(1 - bottom)}"><div class="measure__car">${cut(car, { pose: "s", alt: t(`${esc(car.name)} from the side`, `${esc(car.name)} de perfil`), sizes: "(max-width: 760px) 92vw, 860px" })}<i class="measure__high"><b>${high}</b></i></div><i class="measure__long"><b>${long}</b></i></div></div><div class="measure__list"><h3>${SPACE}</h3><dl class="spec">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl><p class="note">${t("Counting from the nose, there are five feet from one line to the next.", "Contando desde el morro, de una línea a otra hay un metro.")}</p></div></div>`;
}

const specs = (car) => [
    [t("Engine and gearbox", "Motor y cambio"), [[t("Engine", "Motor"), car.engine], [t("Power", "Potencia"), show("hp", car)], [t("Torque", "Par motor"), show("torque", car)], [t("Transmission", "Cambio"), car.gearbox]]],
    [t("Pace and economy", "Prestaciones y consumo"), [[car.notes.sprint ? t("0-62 mph", "0-100 km/h") : SPRINT, show("sec", car)], [t("Top speed", "Velocidad máxima"), show("top", car)], [economyLabel(car), car.mpg !== null && /\d+ city \/ \d+ highway/.test(car.economy) ? car.economy.replace(/(\d+) city \/ (\d+) highway/, (_, city, road) => (es ? `${number(units.l100(city), 1)} l/100 km en ciudad, ${number(units.l100(road), 1)} en carretera` : `${city} mpg city, ${road} mpg highway`)) : economy(car)], [car.ev ? t("Battery", "Batería") : t("Tank", "Depósito"), car.tank?.replace(/ battery|batería de /, "")]]],
    [SPACE, [[t("Cargo", "Maletero"), cargoText(car)], [t("Size", "Medidas"), sizeText(car)], [t("Weight", "Peso"), show("lbs", car)]]],
    [t("Price and warranty", "Precio y garantía"), [[es ? (car.eur ? "Precio en España" : "Precio en EE. UU.") : "Starting price", show("price", car)], ...(car.eur ? [["Del modelo", herePrice(car.notes.spain)]] : []), [t("Version", "Versión de las cifras"), car.version], [t("Warranty when new", "Garantía de nuevo"), car.warranty], [t("Driver assistance", "Ayudas a la conducción"), car.assist]]]
].map(([title, list]) => [title, list.filter(([, value]) => value && value !== NONE && value !== "N/A" && value !== t("Not listed", "Sin dato"))]).filter(([, list]) => list.length);

export function carPage(car) {
    const brand = brands.find((entry) => entry.slug === car.slug);
    const from = carUrl(car);
    const ranks = standing(car, peers(car), RANKS, sameTest(car));
    const near = rivals(car, cars);
    const family = cars.filter((other) => other.b === car.b && other !== car);
    const group = peers(car);
    const trail = [[t("Home", "Inicio"), "/"], [t("Cars", "Coches"), "/cars/"], [car.brand, `/cars/${car.slug}/`], [car.model, ""]];
    // What the brand page already says about this model.
    const sold = cars.filter((other) => other.b === car.b && !brand.text.aside?.includes(other.notes.model));
    const mention = new RegExp(`(^|[^\\w-])${car.model.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`);
    const know = brand.text.know.filter(([head, body]) => head !== t("A short history", "Un poco de historia") && mention.test(`${head} ${body.replace(/\{[^}]*\}/g, "")}`)).slice(0, 2).map(([head, body]) => [fill(head, brand, sold), fill(body, brand, sold)]);
    const facts = [[t("Price", "Precio"), show("price", car)], [economyLabel(car), economy(car).replace(/ \((\w+)\)$/, " <small>$1</small>")], [SPRINT, show("sec", car)], [t("Power", "Potencia"), show("hp", car)]].filter(([, value]) => value !== NONE);
    const short = es ? `${car.name}: precio, ${car.ev ? "autonomía" : "consumo"}, medidas y rivales` : `${car.name}: Price, ${car.ev ? "Range" : "MPG"}, Size and Rivals`;
    return {
        path: from, trail, dark: true, scripts: ["/js/car.js", ...(usedOf(car) ? ["/js/used.js"] : [])], image: photoOf(car, "wide"), cls: "car-page",
        title: [`${short} | Engine Starters`, short, t(`${car.name}: Price, Size and Rivals`, `${car.name}: precio, medidas y rivales`)].find((text) => text.length <= 62) || car.name,
        description: ((own, name) => [...(usedOf(car) ? [`${name === car.name ? "" : `${name}: `}${own}. En qué destaca, lo que cuesta al mes y lo que vale usado para Hacienda.`, `${name}: ${own}. Coste al mes y valor de Hacienda usado.`] : []), `${name === car.name ? "" : `${name}: `}${own}. ${t(`See how the ${car.name} ranks, its monthly cost and its rivals.`, `Mira en qué destaca el ${car.name}, lo que cuesta al mes y sus rivales.`)}`, `${name}: ${own}. ${t("How it ranks, its monthly cost and its rivals.", "En qué destaca, lo que cuesta al mes y sus rivales.")}`, `${name}: ${own}. ${t("Monthly cost and rivals.", "Lo que cuesta al mes y sus rivales.")}`, `${name}: ${own}.`].find((text) => text.length <= 160))(
            [show("price", car), show("hp", car), car.sec === null ? "" : t(`0-60 in ${show("sec", car)}`, `0-96 km/h en ${show("sec", car)}`), economy(car) === NONE ? "" : economy(car)].filter(Boolean).join(", "), car.version && car.version.length < 40 ? car.version : car.name),
        main: `${scene({ trail: crumbs([trail[0], trail[1], trail[2], [car.model]]), kicker: car.brand, name: car.model, photo: { wide: photoOf(car, "wide"), tall: photoOf(car, "tall") }, alt: pictured(car), live: models[car.id] || car.relief ? car : null, foot: `<dl>${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl><div class="bay__does">${car.relief ? enlarger(car, t("Enlarge", "Ampliar")) : models[car.id] ? turner([car.id], models[car.id].uid, `<span data-label>${t("In 3D", "En 3D")}</span>`) : ""}${button(`/compare/?c1b=${car.b}&amp;c1m=${car.m}`, t("Compare this car", "Comparar este coche"))}</div>` })}
${local({ name: car.model, hop: family.length ? { label: t(`Go to another ${car.brand}`, `Ir a otro ${car.brand}`), list: [car, ...family].sort((one, two) => one.model.localeCompare(two.model, "en", { numeric: true })).map((other) => [other.model, other === car ? "" : carUrl(other), show("price", other), thumb(other)]) } : null, links: [["rank", t("Ranking", "Posición")], ["who", t("Who it is for", "Para quién")], ["cost", t("Monthly cost", "Coste al mes")], ...(usedOf(car) ? [["used", "Usado"]] : []), ["specs", t("All figures", "Cifras")], ["rivals", t("Rivals", "Rivales")], ["sources", t("Sources", "Fuentes")]], action: `<button class="add" type="button" data-add="${car.id}" aria-pressed="false" aria-label="${t(`Add ${esc(car.name)} to comparison`, `Añadir ${esc(car.name)} a la comparación`)}">${icon.plus}${icon.yes}<span>${t("Compare", "Comparar")}</span></button>` })}
<section class="section" id="rank"><div class="wrap"><p class="say">${esc(car.notes.text.say)}</p><p class="lead">${esc(verdict(car, ranks))}</p>
<div class="rank__head"><h2>${t("Against the other", "Frente a los demás")} ${group.name}</h2><p class="muted">${t("Each dot is a car. Further right is better.", "Cada punto es un coche. Más a la derecha, mejor.")}</p></div>
${strips(car, ranks)}</div></section>
<section class="section" id="who"><div class="wrap"><div class="section__head"><h2>${t("Who it is for", "Para quién es")}</h2></div>${verdicts(car.notes.text.yes.map((text) => ({ text })), t("It suits you if", "Te va si"), car.notes.text.no.map((text) => ({ text })), t("Look elsewhere if", "Mira otro si"))}</div></section>
${cost(car)}
${usedSection(car)}
<section class="section" id="specs"><div class="wrap"><div class="section__head"><h2>${t("All the figures", "Todas las cifras")}</h2></div>${measured(car) ? measure(car, specs(car).find(([title]) => title === SPACE)[1]) : ""}<div class="specs${measured(car) ? " specs--three" : ""}">${specs(car).filter(([title]) => !measured(car) || title !== SPACE).map(([title, list]) => `<div><h3>${title}</h3><dl class="spec">${list.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl></div>`).join("")}</div></div></section>
${know.length ? `<section class="section surface"><div class="wrap"><div class="split"><h2>${t("Good to know", "Conviene saber")}</h2><div class="know">${know.map(([head, body]) => `<div><h3>${esc(head)}</h3><p>${esc(body)}</p></div>`).join("")}<p><a class="more" href="/cars/${car.slug}/">${t("More about", "Más sobre")} ${esc(car.brand)}${icon.arrow}</a></p></div></div></div></section>` : ""}
<section class="section" id="rivals"><div class="wrap"><div class="section__head section__head--split"><h2>${t("Look at these too", "Mira también estos")}</h2><p class="lead">${t(`The three closest in body, price and size. What each one gives and takes against the ${esc(car.model)}:`, `Los tres más parecidos en forma, precio y tamaño. Qué da y qué quita cada uno frente al ${esc(car.model)}:`)}</p></div>${rivalCards(car, near)}</div></section>
${carRecalls(car)}
<section class="section"><div class="wrap">${sources(car)}</div></section>
<section class="section surface"><div class="wrap"><div class="section__head"><h2>${t(`More from ${esc(car.brand)}`, `Más coches de ${esc(car.brand)}`)}</h2></div><div class="styles rail">${family.map((other) => `<a class="style" href="${carUrl(other)}"><div class="photo">${cut(other, { alt: esc(other.name), sizes: "(max-width: 760px) 46vw, 310px" })}</div><b>${esc(other.model)}</b><span>${t("From", "Desde")} ${show("price", other)}</span></a>`).join("")}</div></div></section>`
    };
}
