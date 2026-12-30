// The home page: the door to every kind of vehicle.
import { es, t, number } from "../js/lang.js";
import { cutOf } from "../js/photo.js";
import { show } from "../js/specs.js";
import { matcher } from "../js/match.js";
import { REACH, COST, yearly, most, money, tooFar } from "../js/trip.js";
import { cars, brands, byId, models, studio, pictured, compareUrl, carUrl } from "./data.mjs";
import { rides, ride, makers, rideTypes } from "./rides.mjs";
import { scooters } from "./scooter-pages.mjs";
import { recallCount } from "./used-pages.mjs";
import { rideDuel } from "./ride-pages.mjs";
import { glossary } from "./learn-pages.mjs";
import { publish, section, questions } from "./kit.mjs";
import { icon, esc, faqData, full, SITE, MAIL, photoOf, more, turner, faces } from "./parts.mjs";

/* ---------- Three doors, to scale ---------- */

const INCH = 0.0254;
const meters = (value) => (es ? `${number(value, 2)} m` : `${number(value / INCH, 0)} in`);
// Each one is drawn at its real size: the box is as long and as high as the vehicle, and its picture from the side is placed so that the vehicle fills it and its wheels touch the floor.
const standing = ({ id, kind, name, long, high, href, title, note }) => {
    const [left, , right, bottom] = studio[id];
    const wide = long / (right - left); // how many meters the whole picture shows
    return `<a class="scale__one" href="${href}" style="--l:${long.toFixed(3)};--h:${high.toFixed(3)};--w:${wide.toFixed(3)};--x:${(left * wide).toFixed(3)};--y:${(bottom * wide * 0.5625 - high).toFixed(3)}"><span class="scale__box"><img src="${cutOf({ id }, "s")}" width="960" height="540" alt="${t(`${esc(name)} from the side`, `${esc(name)} de perfil`)}" fetchpriority="high" decoding="async"></span><span class="scale__long" aria-hidden="true"><b>${meters(long)}</b></span><span class="scale__say"><b>${title}</b><small>${note}</small>${icon.arrow}</span></a>`;
};

/* ---------- The same trip, four ways ---------- */

const FROM = {
    gas: byId[t("toyota.corolla", "renault.clio")],
    electric: byId["tesla.model_3"],
    bike: ride(t("honda.supercub", "honda.pcx125")),
    scooter: scooters.find((one) => one.id === "segway.g2")
};
const per100 = (mpg) => (es ? 235.215 / mpg : 100 / mpg);
const KM = 1.609344;
const trip = [
    { name: FROM.gas.name, href: carUrl(FROM.gas), what: t("Gas car", "Coche de gasolina"), burns: per100(FROM.gas.mpg) },
    { name: FROM.electric.name, href: carUrl(FROM.electric), what: t("Electric car", "Coche eléctrico"), burns: es ? FROM.electric.kwh / KM : FROM.electric.kwh, power: true },
    { name: FROM.bike.name, href: carUrl(FROM.bike), what: t("125 motorcycle", "Moto de 125"), burns: per100(FROM.bike.mpg) },
    { name: FROM.scooter.name, href: "/e-scooters/", what: t("E-scooter", "Patinete"), burns: (FROM.scooter.wh / 1000 / (es ? FROM.scooter.near : FROM.scooter.near / KM)) * 100, power: true, reach: es ? FROM.scooter.near : Math.floor(FROM.scooter.near / KM) }
];
const top = most(trip);
const burn = (row) => `${number(row.burns, 1)} ${row.power ? "kWh" : t("gallons", "litros")} ${t("every 100 miles", "cada 100 km")}`;
const tripChart = `<div class="trip" data-trip data-most="${top.toFixed(2)}"><div class="trip__ask"><label for="trip-day" data-trip-day>${t(`${REACH.start} miles a day`, `${REACH.start} km al día`)}</label><input id="trip-day" type="range" min="${REACH.least}" max="${REACH.most}" step="1" value="${REACH.start}" style="--at:${((REACH.start - REACH.least) / (REACH.most - REACH.least)).toFixed(3)}"></div>
<ul class="trip__rows">${trip.map((row) => { const value = yearly(row, REACH.start); return `<li data-burns="${row.burns.toFixed(4)}"${row.power ? ' data-power="1"' : ""}${row.reach ? ` data-reach="${row.reach}"` : ""}${row === trip[3] ? ' class="is-best"' : ""}><span><b>${row.what}</b><a href="${row.href}">${esc(row.name)}</a></span><i style="--v:${(value / top).toFixed(4)}" aria-hidden="true"></i><strong>${value === null ? tooFar(row) : money(value)}</strong></li>`; }).join("")}</ul></div>
<p class="note" style="margin-top:1.5rem">${t(`Fuel or electricity for 220 working days, with gas at $${COST.gas} a gallon and power at $${COST.power} a kWh (EIA averages for 2026).`, `Gasolina o luz de 220 días de trabajo, con la gasolina a ${number(COST.gas, 2)} €/l (<a href="https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en">boletín petrolero de la UE</a>, 7 de diciembre de 2026) y la luz a ${number(COST.power, 2)} €/kWh (<a href="https://ec.europa.eu/eurostat/databrowser/view/nrg_pc_204/default/table?lang=en">Eurostat</a>, primer semestre de 2026).`)} ${t("What each one uses:", "Lo que gasta cada uno:")} ${trip.map((row) => `${esc(row.name)}, ${burn(row)}`).join("; ")}. ${t("The e-scooter's figure comes from its battery and its range at full speed, without what is lost while charging. Insurance, tires and servicing are not included.", "La del patinete sale de su batería y de su autonomía a velocidad máxima, sin contar lo que se pierde al cargar. No incluye seguro, neumáticos ni taller.")}</p>`;

/* ---------- What do you need ---------- */

const NEEDS = [
    ["use=daily", t("Get to work", "Ir a trabajar"), t("Distance decides: from an e-scooter to an electric car.", "Decide la distancia: del patinete al coche eléctrico.")],
    ["use=family", t("Carry the family", "Llevar a la familia"), t("Seats, child seats and a trunk that swallows the stroller.", "Plazas, sillas y un maletero donde quepa el carrito.")],
    ["use=trips", t("Travel far", "Viajar lejos"), t("Comfort, range and room for luggage.", "Comodidad, autonomía y sitio para el equipaje.")],
    ["use=fun", t("Enjoy the ride", "Disfrutar"), t("Sports cars, naked bikes and Sunday roads.", "Deportivos, motos y carreteras de domingo.")]
];

/* ---------- The index ---------- */

const shelf = (name, href, list) => `<div><h3><a href="${href}">${name}</a></h3><ul>${list.map(([url, label]) => `<li><a href="${url}">${label}</a></li>`).join("")}</ul></div>`;

const HOME_FAQ = () => [
    { q: t("What is Engine Starters?", "¿Qué es Engine Starters?"), a: t(`A free encyclopedia of vehicles. It has a page for each of its ${cars.length} cars and ${rides.length} motorcycles, a comparison of e-scooters, guides, a glossary and the tools to choose one and check it before you pay. There is nothing to sign up for.`, `Una enciclopedia de vehículos, gratis. Cada uno de sus ${cars.length} coches y ${rides.length} motos tiene su página, y hay una comparativa de patinetes, guías, un glosario y herramientas para elegir y para revisar lo que vas a comprar. No hay que registrarse.`) },
    { q: t("Where do the figures come from?", "¿De dónde salen las cifras?"), a: t("From manufacturers, official bodies and specialist sites. Each page links the sources of its figures and says which version they belong to. When a figure is not published, we leave it out.", "De las marcas, de organismos oficiales y de webs especializadas. Cada página enlaza las fuentes de sus cifras y dice a qué versión corresponden. Si un dato no está publicado, no lo ponemos.") },
    { q: t("Do you sell vehicles?", "¿Vendéis vehículos?"), a: t("No. We do not sell anything and we do not get paid for recommending a model. The site lives on ads, which are marked as such.", "No. No vendemos nada ni cobramos por recomendar un modelo. La web vive de la publicidad, que va señalada.") },
    { q: t("Can I compare a car with a motorcycle?", "¿Puedo comparar un coche con una moto?"), a: t("Yes. The comparison takes any two or three of them and only names a winner on the figures that can be compared, such as price, weight or fuel economy.", "Sí. El comparador admite dos o tres vehículos cualesquiera, y solo da un ganador en las cifras que se pueden comparar, como el precio, el peso o el consumo.") }
];

export function homePage({ guides, guideCard, types, turned }) {
    const doors = [
        { id: "mini.cooper", name: byId["mini.cooper"].name, long: byId["mini.cooper"].L * INCH, high: byId["mini.cooper"].H * INCH, href: "/cars/", title: t("Cars", "Coches"), note: t(`${cars.length} models from ${brands.length} brands`, `${cars.length} modelos de ${brands.length} marcas`) },
        { id: "kawasaki.zx6r", name: ride("kawasaki.zx6r").name, long: ride("kawasaki.zx6r").L * INCH, high: ride("kawasaki.zx6r").H * INCH, href: "/motorcycles/", title: t("Motorcycles", "Motos"), note: t(`${rides.length} models from ${makers.length} brands`, `${rides.length} modelos de ${makers.length} marcas`) },
        { id: "segway.g2", name: FROM.scooter.name, long: FROM.scooter.size[0] / 1000, high: FROM.scooter.size[2] / 1000, href: "/e-scooters/", title: t("E-scooters", "Patinetes"), note: t(`${scooters.length} compared, and the law`, `${scooters.length} comparados y la normativa`) }
    ];
    const LIVE = byId["ferrari.f8"];
    const spun = rides.filter((entry) => models[entry.id]);
    const words = glossary.some("dpf", "recall", "a2-license", "lfp-nmc").filter(Boolean);
    const faq = HOME_FAQ();
    const mixed = [ride("vespa.primavera"), byId["fiat.500e"]];
    publish({
        path: "/", ads: true, scripts: ["/js/front.js"], cls: "front",
        // Proves to Google Search Console that the site is ours. Without it, access to its figures is lost.
        head: t(`<meta name="google-site-verification" content="NADp7W_GZyq57ykEMIaBbXn1TSsVhzPMKhYLyHlK5n4">\n`, ""),
        title: t("Engine Starters: The Encyclopedia of Vehicles", "Engine Starters: la enciclopedia de los vehículos"),
        description: t(`Cars, motorcycles and e-scooters, new and used: ${cars.length + rides.length} models with sourced figures, 3D views, comparisons, guides and recall checks. Free.`, `Coches, motos y patinetes, nuevos y de segunda mano: ${cars.length + rides.length} modelos con cifras y fuentes, vistas en 3D, comparador, guías y normativa.`),
        data: [{ "@type": "WebSite", name: "Engine Starters", url: full("/") }, { "@type": "Organization", name: "Engine Starters", url: full("/"), logo: `${SITE}/images/logo/touch.png`, email: MAIL }, faqData(faq)],
        main: `<section class="front__top"><div class="wrap"><h1>${t("The encyclopedia of everything that moves you.", "La enciclopedia de todo lo que te mueve.")}</h1>
<div class="front__find"><button class="front__search" type="button" data-search>${icon.search}<span>${t("Brand, model or word", "Marca, modelo o palabra")}</span></button><p class="front__try">${[[carUrl(byId[t("toyota.rav4", "seat.ibiza")]), byId[t("toyota.rav4", "seat.ibiza")].name], [carUrl(ride("yamaha.mt07")), ride("yamaha.mt07").name], ["/motorcycles/licenses/", t("Motorcycle licenses", "Carnets de moto")], ["/used/recalls/", t("Recalls", "Llamadas a revisión")]].map(([href, label]) => `<a class="chip" href="${href}">${esc(label)}</a>`).join("")}</p></div></div>
<div class="scale"><div class="scale__row">${doors.map(standing).join("")}</div></div></section>

${section(t("Start with what you need it for.", "Empieza por para qué lo quieres."), `<div class="needs">${NEEDS.map(([query, name, line]) => `<a class="need" href="/choose/?${query}"><b>${name}</b><span>${line}</span>${icon.arrow}</a>`).join("")}</div>`, { cls: "surface", lead: t("Six questions, and an answer with its reasons: a car, a motorcycle, a 125 or an e-scooter.", "Seis preguntas y una respuesta con sus motivos: coche, moto, 125 o patinete.") })}

${section(t("The same trip, four ways.", "El mismo trayecto, de cuatro maneras."), tripChart, { lead: t("What it costs to move for a year. Drag to set how far you go in a day.", "Lo que cuesta moverse un año. Arrastra para decir cuánto haces al día."), id: "trip" })}

<section class="band" data-live="${LIVE.id}" data-called="${esc(LIVE.name)}"><picture class="band__photo"><source media="(max-width: 599px)" srcset="${photoOf(LIVE, "tall")}" width="900" height="1080"><img src="${photoOf(LIVE, "wide")}" width="1920" height="1104" alt="${pictured(LIVE)}" loading="lazy" decoding="async"></picture>
<div class="wrap band__in"><h2>${t("Look at it from every side.", "Míralo por todos lados.")}</h2><p class="lead">${t(`${turned.length} cars and ${spun.length} motorcycles in 3D on a turning platform. Change the color of the cars, switch on their lights, or walk into a room with every one of a brand.`, `${turned.length} coches y ${spun.length} motos en 3D sobre una plataforma que gira. Cambia el color de los coches, enciéndeles las luces o entra en una sala con todos los de una marca.`)}</p><div class="bay__does">${turner([LIVE.id], models[LIVE.id].uid, t(`Turn the ${LIVE.model}`, `Girar el ${LIVE.model}`), "")}<a class="btn btn--line" href="/cars/3d/">${t("All the cars", "Todos los coches")}</a><a class="btn btn--line" href="/motorcycles/#turn">${t("The motorcycles", "Las motos")}</a></div><p class="live__by" data-said></p></div></section>

${section(t("Any two, side by side.", "Los dos que quieras, cara a cara."), `<div class="front__match">${matcher([byId[t("toyota.rav4", "peugeot.208")], byId[t("honda.crv", "renault.clio")]])}</div><div class="duels rail" style="margin-top:1.25rem">${duel([byId["tesla.model_3"], byId["bmw.i4"]])}${rideDuel([ride("kawasaki.zx6r"), ride("honda.cbr600rr")])}${duel(mixed)}</div>`, { lead: t("Two cars, two motorcycles, or one of each. The better figure goes in green.", "Dos coches, dos motos o uno de cada. La mejor cifra va en verde.") })}

<section class="section surface"><div class="wrap"><div class="section__head section__head--split"><h2>${t("Buying used? Check it first.", "¿De segunda mano? Míralo antes.")}</h2><p class="lead">${t(`We went through ${number(recallCount.campaigns)} official recalls so that you can look yours up by year.`, `Hemos repasado ${number(recallCount.campaigns)} llamadas a revisión oficiales para que busques la tuya por año.`)}</p></div>
<div class="links"><a href="/used/checklist/"><div><b>${t("Inspection checklist", "Lista de revisión")}</b><span>${t("Point by point, for a car, a motorcycle or an e-scooter. It says when to walk away.", "Punto por punto, para coche, moto o patinete. Te dice cuándo dejarlo pasar.")}</span></div>${icon.arrow}</a><a href="/used/recalls/"><div><b>${t("Recalls by model and year", "Llamadas a revisión por modelo y año")}</b><span>${t("What failed, what can happen and whether the repair is free.", "Qué falló, qué puede pasar y si la reparación es gratis.")}</span></div>${icon.arrow}</a>${es ? `<a href="/used/spain-tax/"><div><b>Valor de Hacienda e impuesto</b><span>Cuánto vale un usado para Hacienda en 2027 y lo que pagas en tu comunidad.</span></div>${icon.arrow}</a>` : `<a href="/used/"><div><b>The papers, in order</b><span>From the first call to the change of owner.</span></div>${icon.arrow}</a>`}</div></div></section>

<section class="section"><div class="wrap"><div class="section__head section__head--split"><h2>${t("Know what you are looking at.", "Entiende lo que miras.")}</h2><p class="lead">${t("Guides with sources, and a glossary for the words in the ads.", "Guías con fuentes y un glosario para las palabras de los anuncios.")}</p></div><div class="guides guides--lead">${guideCard(guides[0])}<div class="guides__list">${guides.slice(1, 5).map((guide) => guideCard(guide)).join("")}</div></div>
${words.length ? `<dl class="front__words">${words.map((term) => `<div><dt><a href="/glossary/#${term.id}">${esc(term.name)}</a></dt><dd>${esc(term.about)}</dd></div>`).join("")}</dl>` : ""}<p class="mores">${more("/guides/", t(`All ${guides.length} guides`, `Las ${guides.length} guías`))}${more("/glossary/", t(`The glossary, ${glossary.count} words`, `El glosario, ${glossary.count} palabras`))}</p></div></section>

<section class="section surface" id="index"><div class="wrap"><div class="section__head"><h2>${t("The whole index.", "El índice completo.")}</h2></div><div class="shelves">
${shelf(t("Cars by brand", "Coches por marca"), "/cars/brands/", brands.map((brand) => [`/cars/${brand.slug}/`, esc(brand.name)])).replace("<div>", '<div class="is-wide">')}
${shelf(t("Cars by body style", "Coches por carrocería"), "/cars/types/", types.map((type) => [`/cars/types/${type.slug}/`, type.name]))}
<div class="shelves__pile">${shelf(t("Used", "Segunda mano"), "/used/", [["/used/checklist/", t("Inspection checklist", "Lista de revisión")], ["/used/recalls/", t("Recalls", "Llamadas a revisión")], ["/used/spain-tax/", t("Tax in Spain", "Valor de Hacienda e ITP")], ["/used/spain-tax/study-2027/", t("Study of Spain's 2027 values", "Estudio de los valores de 2027")]])}
${shelf(t("E-scooters", "Patinetes"), "/e-scooters/", [["/e-scooters/", t("Comparison", "Comparativa")], ["/e-scooters/certificate/", t("Certificate", "Certificado")], ["/e-scooters/law/", t("The law", "Normativa")]])}
${shelf(t("Decide", "Decidir"), "/choose/", [["/choose/", t("What suits you?", "¿Qué te conviene?")], ["/cars/find/", t("Find your car", "Busca tu coche")], ["/compare/", t("Compare", "Comparar")]])}</div>
${shelf(t("Motorcycles by brand", "Motos por marca"), "/motorcycles/#brands", makers.filter((maker) => maker.now.length).map((maker) => [maker.url, esc(maker.name)])).replace("<div>", '<div class="is-wide">')}
${shelf(t("Motorcycles by type", "Motos por tipo"), "/motorcycles/types/", [...rideTypes.map((type) => [type.url, type.name]), ["/motorcycles/classics/", t("Classics", "Clásicas")]])}
${shelf(t("Learn", "Aprende"), "/guides/", [["/guides/", t("Guides", "Guías")], ["/parts/", t("The parts of a car", "Las partes del coche")], ["/glossary/", t("Glossary", "Glosario")], ["/motorcycles/licenses/", t("Motorcycle licenses", "Carnets de moto")]])}
</div></div></section>

${questions(faq)}`
    });
}
const duel = (pair) => `<a class="duel" href="${compareUrl(pair)}"><div class="photo photo--two">${faces(pair)}</div><b>${esc(pair[0].name)} ${t("or", "o")} ${esc(pair[1].name)}</b><span>${show("price", pair[0], pair)} ${t("against", "frente a")} ${show("price", pair[1], pair)}</span></a>`;
