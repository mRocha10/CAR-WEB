// The e-scooter pages: the hub, with every model on the same scale, and the rules. The figures are in content/scooters.json, as their makers publish them.
import { es, t, number } from "../js/lang.js";
import { DEFAULTS } from "../js/cost.js";
import { json, picture } from "./data.mjs";
import { esc, icon, button, crumbs, cover, local, faqData, more } from "./parts.mjs";
import { publish, section, verdicts, questions, linkCards, still, trimmed } from "./kit.mjs";

const HOME = [t("Home", "Inicio"), "/"];
const HUB = [t("E-scooters", "Patinetes"), "/e-scooters/"];
const say = (pair) => t(pair[0], pair[1]);

export const scooters = json("content/scooters.json").map((one) => ({ ...one, name: `${one.brand} ${one.model}` }));
// What the 3D view needs to know of one of them.
export const scooterModel = (id) => { const one = scooters.find((entry) => entry.id === id); if (!one?.size) throw new Error(`${id}: 3D model of something that is not here, or without its size`); return { name: one.name, page: "", kind: "scooter", L: one.size[0] / 25.4 }; };
const km = (value) => (es ? `${number(value)} km` : `${Math.round(value / 1.609344)} mi`);
const kg = (value) => (es ? `${number(value)} kg` : `${Math.round(value / 0.453592)} lb`);
const cm = (mm) => (es ? number(Math.round(mm / 10)) : `${Math.round(mm / 25.4)}`);
const farthest = Math.max(...scooters.map((one) => one.far));
// The makers that publish two ranges, one slow and one at full speed, tell how much the advertised one shrinks.
const drops = scooters.filter((one) => one.near && one.near !== one.far).map((one) => 1 - one.near / one.far);
export const DROP = { least: Math.round(Math.min(...drops) * 100), most: Math.round(Math.max(...drops) * 100), usual: drops.reduce((sum, drop) => sum + drop, 0) / drops.length };
export const real = (one) => one.near || Math.round(one.far * (1 - DROP.usual));
const spent = scooters.filter((one) => one.wh && one.near).map((one) => one.wh / one.near);
const perKm = spent.reduce((sum, value) => sum + value, 0) / spent.length;

/* One line for each model: how far it goes, what it weighs, and the rest inside */
const facts = (one) => [
    [t("Range, riding slowly", "Autonomía, yendo despacio"), km(one.far)], [t("Range at full speed", "Autonomía a tope"), one.near ? km(one.near) : t("Not published", "No publicada")],
    [t("Weight", "Peso"), kg(one.kg)], [t("Motor", "Motor"), t(`${one.w[0]} W, ${number(one.w[1])} W at its peak`, `${one.w[0]} W, ${number(one.w[1])} W de pico`)],
    one.wh && [t("Battery", "Batería"), `${one.wh} Wh`], one.charge && [t("Full charge", "Carga completa"), t(`${one.charge} hours`, `${number(one.charge)} horas`)],
    one.hill && [t("Steepest hill", "Cuesta máxima"), `${one.hill} %`], one.wheel && [t("Wheels", "Ruedas"), t(`${one.wheel} inches`, `${one.wheel} pulgadas`)],
    one.susp && [t("Suspension", "Suspensión"), say(one.susp)], one.ip && [t("Water resistance", "Resistencia al agua"), one.ip],
    one.rider && [t("Heaviest rider", "Peso máximo del conductor"), kg(one.rider)], one.size && [t("Open", "Abierto"), t(`${cm(one.size[0])} by ${cm(one.size[1])} by ${cm(one.size[2])} in`, `${cm(one.size[0])} × ${cm(one.size[1])} × ${cm(one.size[2])} cm`)],
    one.fold && [t("Folded, it stands", "Plegado mide de alto"), t(`${cm(one.fold)} in`, `${cm(one.fold)} cm`)]
].filter(Boolean);
const site = (one) => new URL(one.url).hostname.replace(/^(www|es-es)\./, "");
const line = (one) => `<li data-reach-item data-kg="${one.kg}" data-real="${real(one)}" data-far="${one.far}" data-w="${one.w[0]}"><details><summary><span class="reach__name"><b>${esc(one.model)}</b><small>${esc(one.brand)}</small></span><span class="reach__bar" style="--far:${(one.far / farthest).toFixed(3)};--near:${(real(one) / farthest).toFixed(3)}"><i${one.near ? "" : ' class="is-guess"'}></i><b>${km(real(one))}${one.near ? "" : ` <small>${t("our estimate", "estimado")}</small>`}</b></span><span class="reach__kg"><b>${kg(one.kg)}</b></span>${icon.plus}</summary><div class="reach__more"><dl>${facts(one).map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>${one.kg > 25 ? `<p class="note">${t("It weighs more than 25 kg and passes 14 km/h, so Spanish insurance law counts it as a motor vehicle, not as a light personal one.", "Pesa más de 25 kg y pasa de 14 km/h, así que para la ley del seguro es un vehículo a motor, no un vehículo personal ligero.")}</p>` : ""}<p><a class="more" href="${esc(one.url)}" rel="nofollow">${t("Figures from", "Cifras de")} ${site(one)}${icon.arrow}</a></p></div></details></li>`;
const chip = (name, key, label, on = false) => `<button class="chip" type="button" data-${name}="${key}" aria-pressed="${on}">${label}</button>`;
const byRange = [...scooters].sort((a, b) => real(b) - real(a) || a.kg - b.kg);
const TRIPS = es ? [["8", "8 km"], ["15", "15 km"], ["25", "25 km"], ["40", "40 km"]] : [["8", "5 mi"], ["16", "10 mi"], ["24", "15 mi"], ["40", "25 mi"]];
const reach = `<div class="sift" data-reach-tools data-js>
<div class="sift__row"><h3 id="reach-trip">${t("There and back", "Ida y vuelta")}</h3><div class="chips" role="group" aria-labelledby="reach-trip">${chip("trip", "", t("Any distance", "Da igual"), true)}${TRIPS.map(([key, label]) => chip("trip", key, label)).join("")}</div></div>
<div class="sift__row"><h3 id="reach-carry">${t("Carrying it", "Cargar con él")}</h3><div class="chips" role="group" aria-labelledby="reach-carry">${chip("carry", "", t("I hardly will", "Casi nunca"), true)}${chip("carry", "18", t("Stairs or trains every day", "Escaleras o tren cada día"))}</div></div>
<div class="sift__row"><h3 id="reach-order">${t("First", "Primero")}</h3><div class="chips" role="group" aria-labelledby="reach-order">${chip("order", "real", t("The farthest", "El que más llega"), true)}${chip("order", "kg", t("The lightest", "El más ligero"))}${chip("order", "w", t("The most powerful", "El más potente"))}</div></div>
<p class="sift__count" role="status" data-reach-count>${t(`${scooters.length} e-scooters`, `${scooters.length} patinetes`)}</p></div>
<div class="reach"><p class="reach__key"><span><i></i>${t("Range at full speed", "Autonomía a tope de velocidad")}</span><span><i class="is-ghost"></i>${t("Advertised range, riding slowly", "La del anuncio, yendo despacio")}</span></p><ul data-reach>${byRange.map(line).join("")}</ul></div>
<p class="note" data-reach-none hidden>${t("None of these does that trip with a third of the battery to spare. Charge at your destination, or look at a 125 scooter.", "Ninguno hace ese viaje y llega con un tercio de batería. Carga en el destino o mira un scooter de 125.")}</p>
<p class="note" style="margin-top:1.25rem">${t(`Ranges are the makers' own, with a rider of about 75 kg on flat ground. Xiaomi only publishes the slow one: there we take off ${Math.round(DROP.usual * 100)}%, which is what the Segways lose on average between the two. The trip filter leaves a third to spare, because cold, hills and age eat into the battery.`, `Las autonomías son las de cada marca, con una persona de unos 75 kg y en llano. Xiaomi solo publica la lenta: ahí restamos un ${Math.round(DROP.usual * 100)} %, que es lo que pierden de media los Segway entre una y otra. El filtro del viaje deja un tercio de margen, porque el frío, las cuestas y los años se comen batería.`)}</p>`;

const points = (list) => `<div class="kinds kinds--three">${list.map(([name, head, text]) => `<div class="kind">${still(name, { sizes: "(max-width: 760px) 92vw, 400px" })}<div><h3>${head}</h3><p>${text}</p></div></div>`).join("")}</div>`;

const hubFaq = [
    { q: t("Why are there no prices?", "¿Por qué no hay precios?"), a: t("Because we could not find an official list price for all of them, and shops change theirs every few weeks. We would rather leave them out than give you an old one. Each model links to its maker, where the current price is.", "Porque no hemos encontrado un precio oficial para todos, y las tiendas lo cambian cada pocas semanas. Preferimos no darlo a darte uno viejo. Cada modelo enlaza con su marca, donde está el de hoy.") },
    { q: t("What does a charge cost?", "¿Cuánto cuesta cargarlo?"), a: t(`A few cents. At full speed they use about ${number(perKm * 1.609344 / 10, 1)} kWh every 100 miles, some $${number(perKm * 1.609344 / 10 * DEFAULTS.power, 2)} of electricity. A gas car that does 29 mpg spends about $${Math.round(100 / 29 * DEFAULTS.gas)}.`, `Céntimos. A tope gastan alrededor de ${number(perKm / 10, 1)} kWh cada 100 km: con la luz a 0,20 € el kWh, unos ${Math.round(perKm / 10 * 20)} céntimos.`) },
    { q: t("Do I need a license or insurance?", "¿Hace falta carnet o seguro?"), a: t("It depends on where you live. California asks for a driver's license or permit; New York does not register them. Spain asks for no license, but it does ask for a helmet, insurance, a registration number and an age of 15.", "Carnet, no. Lo que sí hace falta es tener 15 años, casco, seguro de responsabilidad civil y el patinete inscrito en la DGT con su etiqueta.") },
    { q: t("How long does the battery last?", "¿Cuánto dura la batería?"), a: t("It loses capacity with every charge and with heat. Leave it between 20 and 80 percent when you can, never in the sun or the cold for months, and always charge it with its own charger, where you can see it.", "Pierde capacidad con cada carga y con el calor. Déjala entre el 20 y el 80 % cuando puedas, no la tengas meses al sol o al frío y cárgala siempre con su cargador y a la vista.") },
    { q: t("Can I make it faster?", "¿Se le puede quitar el límite?"), a: t("Do not. The limit is part of what makes it legal: without it you lose the certificate and the insurance, and the brakes were not made for that speed.", "No lo hagas. El límite es parte de lo que lo hace legal: sin él pierdes el certificado y el seguro, y los frenos no están pensados para esa velocidad.") }
];
function hub() {
    const face = "scooter-city";
    publish({
        path: "/e-scooters/", ads: true, scripts: ["/js/scooters.js"], trail: [HOME, [HUB[0], ""]], image: `/images/photos/${face}-1216.webp`, data: [faqData(hubFaq)],
        title: t("E-Scooters Compared: Real Range and Weight | Engine Starters", "Patinetes eléctricos: autonomía real y peso | Engine Starters"),
        description: trimmed(t(`${scooters.length} e-scooters from Segway and Xiaomi on the same scale: how far they really go at full speed, what they weigh and how to choose one.`, `${scooters.length} patinetes de Segway y Xiaomi en la misma escala: hasta dónde llegan de verdad, cuánto pesan, cómo elegir uno y qué pide la ley.`)),
        main: `${cover({ trail: crumbs([HOME, [HUB[0]]]), name: t("E-scooters", "Patinetes eléctricos"), lead: t(`The range on the box is measured at a walking pace. At full speed it falls by ${DROP.least} to ${DROP.most}%. Here is what is left, model by model.`, `La autonomía de la caja se mide yendo despacio. A tope baja entre un ${DROP.least} y un ${DROP.most} %. Esto es lo que queda, modelo a modelo.`), image: face, alt: picture(face).alt })}
${local({ name: HUB[0], links: [["models", t("Range", "Autonomía")], ["fit", t("Is it for you?", "¿Es para ti?")], ["choose", t("How to choose", "Cómo elegir")], ["law", t("The rules", "La norma")], ["faq", t("Questions", "Preguntas")]] })}
${section(t("How far each one goes.", "Hasta dónde llega cada uno."), reach, { id: "models", lead: t("Tell us your trip and whether you have to carry it. Open a model to see all its figures.", "Dinos qué trayecto haces y si vas a cargar con él. Abre un modelo para ver todas sus cifras.") })}
${section(t("Is it for you?", "¿Es para ti?"), verdicts([
            t("Your trip is short, up to 5 miles each way, and there is a bike lane.", "Tu trayecto es corto, hasta unos 8 km por sentido, y hay carril bici."), t("You combine it with the train or the bus and can take it with you.", "Lo combinas con el tren o el metro y te dejan subirlo."), t("You have a socket at home or at work, and somewhere dry to leave it.", "Tienes un enchufe en casa o en el trabajo y un sitio seco donde dejarlo."), t("You want the cheapest way to stop using the car in town.", "Quieres la forma más barata de dejar el coche en ciudad.")
        ].map((text) => ({ text })), t("Yes, if", "Sí, si"), [
            t("Your way there has potholes, cobbles or steep hills. Small wheels feel everything.", "Tu camino tiene baches, adoquines o cuestas fuertes. Las ruedas pequeñas lo notan todo."), t("You ride in the rain. Painted lines and manhole covers become ice.", "Vas a ir con lluvia. Las líneas pintadas y las alcantarillas patinan."), t("You carry shopping or children. It takes one person and a backpack.", "Llevas compra o niños. Es para una persona y una mochila."), t("Your road has no bike lane and cars go fast. A 125 is safer there.", "Tu calle no tiene carril bici y los coches van rápido. Ahí es más seguro un 125.")
        ].map((text) => ({ text })), t("Think again if", "Piénsalo si")), { cls: "surface", id: "fit" })}
${section(t("What to look at, in order.", "Qué mirar, por orden."), points([
            ["scooter-stairs", t("1. The weight", "1. El peso"), t("Under 40 lb you can carry it up a flight of stairs. Over 50 you will regret it by the second day. Pick one up before you buy.", "Con menos de 18 kg lo subes un piso. Con más de 23 te arrepientes al segundo día. Levanta uno antes de comprar.")],
            ["scooter-battery", t("2. The battery", "2. La batería"), t(`Look at the watt-hours, not at the miles. Around ${Math.round(perKm * 1.609344)} Wh take you one mile at full speed. If it comes off, you can charge it upstairs.`, `Mira los vatios hora, no los kilómetros. Con unos ${Math.round(perKm)} Wh haces un kilómetro a tope. Si se saca, la cargas en casa.`)],
            ["scooter-brake", t("3. The brakes", "3. Los frenos"), t("Two, and at least one with a disc or a drum. The electric one helps, but it does not work when the battery is full.", "Dos, y al menos uno de disco o de tambor. El eléctrico ayuda, pero con la batería llena apenas frena.")],
            ["scooter-tire", t("4. The wheels", "4. Las ruedas"), t("Ten inches or more, with air inside. Solid ones never go flat, but every joint in the road comes up to your knees.", "De diez pulgadas o más y con aire. Las macizas no pinchan, pero cada junta de la calle te sube a las rodillas.")],
            ["scooter-motor", t("5. The motor", "5. El motor"), t("It is inside the wheel. With 350 W you get by on the flat; with hills, or more than 180 lb, go for 450 W or more.", "Va dentro de la rueda. Con 350 W te apañas en llano; con cuestas, o si pasas de 80 kg, busca 450 W o más.")],
            ["scooter-parking", t("6. Where it sleeps", "6. Dónde se queda"), t("Folded, it is a foot and a half wide and up to four feet long. Measure the trunk, the elevator and the space under your desk.", "Plegado mide medio metro de ancho y hasta 1,2 de largo. Mide el maletero, el ascensor y el hueco de debajo de la mesa.")]
        ]), { id: "choose" })}
${section(t("The rules changed in 2026.", "La norma cambió en 2026."), `<div class="split"><div><p class="lead">${t("In Spain, helmet, insurance and registration are now compulsory, and on January 22, 2027 e-scooters without a certificate can no longer ride. In the United States each state decides.", "Casco, seguro e inscripción ya son obligatorios, y el 22 de enero de 2027 los patinetes sin certificado dejan de poder circular.")}</p><p class="mores">${more("/e-scooters/certificate/", t("Is yours certified?", "¿El tuyo está certificado?"))}${more("/e-scooters/law/", t("Everything the law asks for", "Todo lo que pide la ley"))}</p></div>${still("scooter-square", { sizes: "(max-width: 760px) 92vw, 640px" })}</div>`, { cls: "surface", id: "law" })}
${questions(hubFaq, t("Common questions", "Preguntas frecuentes"), "", "faq")}
${section(t("Before you decide", "Antes de decidir"), linkCards([
            { href: "/guides/e-scooter-battery-range-and-charging/", label: t("The battery", "La batería"), note: t("What makes it last, and how to charge it safely.", "Qué la hace durar y cómo cargarla sin riesgo.") },
            { href: "/motorcycles/types/scooter/", label: t("Or a 125 scooter?", "¿Y un scooter de 125?"), note: t("Faster and for two, with a license and a parking space.", "Más rápido y para dos, con carnet y sitio donde aparcar.") }, { href: "/choose/", label: t("What suits you?", "¿Qué te conviene?"), note: t("Six questions, and an answer with its reasons.", "Seis preguntas y una respuesta con sus motivos.") }, { href: "/used/checklist/?for=scooter", label: t("Check a used one", "Revisar uno usado"), note: t("What to look at before you pay.", "Qué mirar antes de pagar.") }
        ], "/e-scooters/"), { cls: "surface" })}`
    });
}

/* ---------- The rules ---------- */

const BOE = {
    rules: "https://www.boe.es/eli/es/rd/2026/06/24/518", insurance: "https://www.boe.es/eli/es/l/2025/07/24/5/con", register: "https://www.boe.es/eli/es/rd/2026/01/28/52", traffic: "https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514"
};
const law = (href, label) => `<a href="${href}">${label}</a>`;
const RD518 = law(BOE.rules, "RD 518/2026");
const L5 = law(BOE.insurance, t("Law 5/2025", "Ley 5/2025"));
const RD52 = law(BOE.register, "RD 52/2026");
const SPAIN = [
    [t("Age", "Edad"), t("15 or over", "Desde los 15 años"), t("No license is needed.", "No hace falta carnet."), RD518],
    [t("Helmet", "Casco"), t("Always, and fastened", "Siempre, y abrochado"), t("Approved or certified.", "Homologado o certificado."), RD518],
    [t("Insurance", "Seguro"), t("Compulsory", "Obligatorio"), t("It covers the damage you do to others. Over 25 kg and 14 km/h, the law counts it as a motor vehicle.", "De responsabilidad civil: cubre el daño que haces a otros. Con más de 25 kg y de 14 km/h, la ley lo trata como vehículo a motor."), L5],
    [t("Registration", "Inscripción"), t("In the DGT register, with a label", "En el registro de la DGT, con etiqueta"), t("The label carries its number. If you sell it, the change of owner has to be reported within 30 days.", "La etiqueta lleva su número. Si lo vendes, hay 30 días para comunicar el cambio de titular."), RD52],
    [t("Certificate", "Certificado"), t("The maker's plate has to show it", "Tiene que constar en la placa del fabricante"), t("One sold before January 22, 2024 without it may ride until January 22, 2027.", "Uno vendido antes del 22 de enero de 2024 sin él puede circular hasta el 22 de enero de 2027."), RD52],
    [t("Where", "Por dónde"), t("Where your city says", "Por donde diga tu ayuntamiento"), t("Never on sidewalks, freeways, urban tunnels or roads that cross a town. Between towns, only on bike paths and roads closed to motor traffic.", "Nunca por aceras, autovías, travesías ni túneles urbanos. Entre municipios, solo por vías ciclistas y vías cerradas a los coches."), RD518],
    [t("Lights", "Luces"), t("Always on", "Siempre encendidas"), t("By day it becomes compulsory on October 1, 2027. From sunset to sunrise you also have to wear something that shines or reflects, seen from 150 m.", "De día se exigirá desde el 1 de octubre de 2027. De noche o con mala visibilidad, además, una luz o un reflectante que se vea a 150 m."), RD518],
    [t("Signals", "Señales"), t("With your arm", "Con el brazo"), t("Every time you turn or change lanes, even if yours has turn signals.", "En cada maniobra, aunque el tuyo lleve intermitentes."), RD518],
    [t("Alcohol", "Alcohol"), t("The same limit as a car", "El mismo límite que en coche"), t("0.5 g per liter of blood, or 0.25 mg per liter of breath.", "0,5 g por litro en sangre o 0,25 mg por litro en aire espirado."), law(BOE.traffic, t("Traffic Regulation, art. 20", "Reglamento General de Circulación, art. 20"))]
];
const rules = (list) => `<dl class="rules">${list.map(([what, answer, text, source]) => `<div><dt>${what}</dt><dd><b>${answer}</b><p>${text}</p><small>${source}</small></dd></div>`).join("")}</dl>`;
const NY = law("https://dmv.ny.gov/registration/electric-scooters-and-bicycles-and-other-unregistered-vehicles", "New York DMV");
const CA = law("https://transportation.ucla.edu/micromobility/safety", "UCLA Transportation");
const STATES = [
    [t("New York", "Nueva York"), t("Up to 15 mph, no registration", "Hasta 24 km/h, sin matrícula"), t("Allowed on streets with a limit of 30 mph or less, never on the sidewalk unless the city says so. Cities can add their own rules.", "Se puede ir por calles con límite de 48 km/h o menos, y nunca por la acera salvo que la ciudad lo permita. Cada ciudad puede añadir sus reglas."), NY],
    ["California", t("Up to 15 mph, with a driver's license or permit", "Hasta 24 km/h, con carnet o permiso de aprendizaje"), t("A helmet if you are under 18. No passengers, no sidewalks, and on streets with a limit above 25 mph only in the bike lane.", "Casco si tienes menos de 18 años. Sin pasajeros, sin aceras, y en calles con límite de más de 40 km/h solo por el carril bici."), CA]
];
const DATES = [
    [t("Oct 1, 2026", "1 oct 2026"), t("Helmet and minimum age", "Casco y edad mínima"), t("The new Traffic Regulation comes into force in Spain.", "Entra en vigor el nuevo Reglamento General de Circulación.")],
    [t("Jan 22, 2027", "22 ene 2027"), t("Goodbye to the ones without a certificate", "Adiós a los que no tienen certificado"), t("They can no longer ride on the street, even if they are registered.", "Dejan de poder circular por la calle, aunque estén inscritos.")],
    [t("Oct 1, 2027", "1 oct 2027"), t("Lights on by day", "Luces encendidas de día"), t("The rule already says it. From this date it is enforced.", "La norma ya lo dice. Desde ese día se exige.")]
];
const lawFaq = [
    { q: t("Is mine certified?", "¿El mío está certificado?"), a: t("Look for the maker's plate on the frame: it has to show the certificate number. If you cannot find it, ask the brand with the serial number before January 22, 2027.", "Busca la placa del fabricante en el chasis: tiene que llevar el número del certificado. Si no la ves, pregunta a la marca con el número de serie antes del 22 de enero de 2027.") },
    { q: t("Does my home insurance cover it?", "¿Me vale el seguro de casa?"), a: t("Some policies include third-party cover for these vehicles and others leave them out. Ask for it in writing: what counts is that it meets the minimum the law sets for each vehicle.", "Algunas pólizas de hogar incluyen la responsabilidad civil de estos vehículos y otras la excluyen. Pídelo por escrito: lo que cuenta es que cubra el mínimo que marca la ley para ese vehículo.") },
    { q: t("Can two people ride on it?", "¿Podemos ir dos?"), a: t("No. By definition these vehicles have one place.", "No. Por definición son vehículos de una sola plaza.") },
    { q: t("I am going to buy a used one in Spain. What do I ask for?", "Voy a comprar uno de segunda mano. ¿Qué pido?"), a: t("The certificate, the registration number and the change of owner. Without a certificate, from January 22, 2027 it is only good for private ground.", "El certificado, el número de inscripción y el cambio de titular. Sin certificado, desde el 22 de enero de 2027 solo sirve para recinto privado.") }
];
function rulesPage() {
    const spain = section(t("In Spain", "Lo que pide la ley"), rules(SPAIN), { id: "spain", cls: es ? "" : "surface", lead: t("In force in December 2026. Each line links to its official text.", "En vigor en diciembre de 2026. Cada línea enlaza con su texto en el BOE.") });
    const states = section(t("In the United States", "Y en Estados Unidos"), `${rules(STATES)}<p class="note" style="margin-top:1.25rem">${t("Only these two states, because they are the ones we have checked at an official source. For yours, look at the website of its motor vehicle office and at the rules of your city.", "Solo estos dos estados, porque son los que hemos comprobado en una fuente oficial. En los demás, y en el resto de América, mira la web de tráfico y la ordenanza de tu ciudad.")}</p>`, { id: "states", cls: es ? "surface" : "", lead: t("There is no single rule: each state, and often each city, decides.", "No hay una norma única: decide cada estado y, muchas veces, cada ciudad.") });
    const dates = section(t("Three dates to remember in Spain", "Tres fechas que apuntar"), `<ol class="dates">${DATES.map(([when, what, text]) => `<li><b>${when}</b><h3>${what}</h3><p>${text}</p></li>`).join("")}</ol><p class="mores">${more("/e-scooters/certificate/", t("Is yours certified?", "¿El tuyo está certificado?"))}</p>`, { id: "dates" });
    publish({
        path: "/e-scooters/law/", ads: true, trail: [HOME, HUB, [t("The rules", "Normativa"), ""]], image: "/images/photos/scooter-square-1216.webp", data: [faqData(lawFaq)],
        title: t("E-Scooter Laws in the US and Spain | Engine Starters", "Patinete eléctrico: normativa y seguro 2026 | Engine Starters"),
        description: t("Age, helmet, insurance, registration and where you can ride an e-scooter: the rules of New York, California and Spain, each with its official source.", "Qué pide la ley para ir en patinete eléctrico en España: edad, casco, seguro, inscripción en la DGT, certificado y por dónde circular, con enlace al BOE."),
        main: `${cover({ trail: crumbs([HOME, HUB, [t("The rules", "Normativa")]]), name: t("E-scooter rules", "La norma del patinete"), lead: t("What you may do and what you have to carry, line by line and with its official source.", "Qué puedes hacer y qué tienes que llevar, línea a línea y con su texto en el BOE."), image: "scooter-square", alt: picture("scooter-square").alt })}
${local({ name: t("E-scooter rules", "La norma del patinete"), links: es ? [["spain", "En España"], ["dates", "Fechas"], ["states", "Estados Unidos"], ["faq", "Preguntas"]] : [["states", "United States"], ["spain", "Spain"], ["dates", "Dates"], ["faq", "Questions"]] })}
${es ? spain + dates + states : states + spain + dates}
${questions(lawFaq, t("Common questions", "Preguntas frecuentes"), es ? "" : "surface", "faq")}
${section("", linkCards([
            { href: "/e-scooters/", label: t("Which one goes farthest", "Cuál llega más lejos"), note: t(`${scooters.length} models on the same scale.`, `${scooters.length} modelos en la misma escala.`) }, { href: "/motorcycles/licenses/", label: t("Motorcycle licenses", "Carnets de moto"), note: t("What you can ride with each one.", "Qué puedes llevar con cada uno.") }, { href: "/used/checklist/?for=scooter", label: t("Check a used one", "Revisar uno usado"), note: t("What to look at before you pay.", "Qué mirar antes de pagar.") }
        ], "/e-scooters/law/"), { cls: es ? "surface" : "" })}`
    });
}

export function scooterPages() { hub(); rulesPage(); }
