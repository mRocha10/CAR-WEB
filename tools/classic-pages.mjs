// The motorcycles that are no longer sold new: the page with all of them by decade, and one page for each. They have no price, so they are never ranked against the ones in the shops.
import { NONE, show } from "../js/specs.js";
import { es, t, number, span } from "../js/lang.js";
import { rivals } from "../js/rivals.js";
import { bars, seatText } from "../js/verdict.js";
import { compareUrl, models } from "./data.mjs";
import { esc, icon, button, turner, enlarger, thumb, photoOf, crumbs, scene, local, faqData, more, carUrl, cut } from "./parts.mjs";
import { publish, section, questions, close, linkCards, title, trimmed } from "./kit.mjs";
import { onSale, retired, rides, facing, ride, makers, lands, say, ridePhoto } from "./rides.mjs";
import { HOME, HUB, price, priceFact, base, add, opening, rideCard, licenceSay, against, specs, sources } from "./ride-pages.mjs";
import { taxMore } from "./tax-page.mjs";

const HOUSE = [t("Classics", "Clásicas"), "/motorcycles/classics/"];

/* ---------- The decades ---------- */

const DECADES = [
    [1885, t("1885", "1885"), t("The first one", "La primera"), t("Daimler needed something to try his engine on, and wood was at hand. It had two small wheels at the sides and went at the pace of someone running.", "Daimler necesitaba algo donde probar su motor, y tenía madera a mano. Llevaba dos ruedecitas a los lados e iba al paso de alguien que corre.")],
    [1920, t("The twenties", "Los años 20"), t("Nobody had decided yet", "Aún no estaba decidido"), t("What did a motorcycle look like? One had its engine inside the front wheel, another had seats for three, and BMW drew the one it still makes.", "¿Cómo tenía que ser una moto? Una llevaba el motor dentro de la rueda delantera, otra tenía asientos para tres, y BMW dibujó la que todavía fabrica.")],
    [1930, t("The thirties", "Los años 30"), t("The recipe appears", "Aparece la receta"), t("Triumph puts two cylinders side by side and the rest of Britain copies it for forty years. In Milwaukee, Harley finds the shape of its engine.", "Triumph pone dos cilindros en paralelo, y el resto de Gran Bretaña la copia durante cuarenta años. En Milwaukee, Harley encuentra la forma de su motor.")],
    [1940, t("The forties", "Los años 40"), t("War, and what came after", "La guerra y lo de después"), t("Tens of thousands leave the factory in army green. When it is over, Europe needs to move for very little money, and a scooter arrives from Italy.", "Decenas de miles salen de fábrica en verde militar. Cuando acaba, Europa necesita moverse por muy poco dinero, y de Italia llega un scooter.")],
    [1950, t("The fifties", "Los años 50"), t("To work on two wheels", "A trabajar en dos ruedas"), t("The moped carries half of Europe to the factory. On Sundays, the fast British ones chase the hundred miles an hour.", "El ciclomotor lleva a media Europa a la fábrica. Los domingos, las inglesas rápidas persiguen las cien millas por hora.")],
    [1960, t("The sixties", "Los años 60"), t("Japan knocks at the door", "Japón llama a la puerta"), t("Honda arrives with small bikes that do not leak oil and ends the decade with four cylinders and a disc brake. In Barcelona, Bultaco, Montesa and Derbi live their best years.", "Honda llega con motos pequeñas que no pierden aceite y cierra la década con cuatro cilindros y freno de disco. En Barcelona, Bultaco, Montesa y Derbi viven sus mejores años.")],
    [1970, t("The seventies", "Los años 70"), t("The superbikes", "Las superbikes"), t("More power every spring, in frames that could barely hold it. There is room for everything: two-stroke triples, a rotary engine and the single that won the first Dakar.", "Más potencia cada primavera, en chasis que apenas podían con ella. Cabe de todo: tres cilindros de dos tiempos, un motor rotativo y la monocilíndrica que ganó el primer Dakar.")],
    [1980, t("The eighties", "Los años 80"), t("Racing bikes with plates", "De carreras, con matrícula"), t("Aluminum frames, full fairings and turbos that did not last. BMW puts a big engine in an off-road bike, and the desert starts to sell motorcycles.", "Chasis de aluminio, carenados enteros y turbos que no duraron. BMW pone un motor grande en una moto de campo, y el desierto empieza a vender motos.")],
    [1990, t("The nineties", "Los años 90"), t("Less weight, more design", "Menos peso, más diseño"), t("The Fireblade shows that taking off pounds is worth more than adding horsepower. Ducati makes two that end up in museums. And at school, everyone dreams of a 125.", "La Fireblade demuestra que quitar kilos vale más que poner caballos. Ducati hace dos que acaban en los museos. Y en el instituto todos sueñan con una 125.")],
    [2000, t("The two thousands", "Los años 2000"), t("The last ones without a safety net", "Las últimas sin red"), t("Up to 180 hp and nothing between your hand and the wheel: traction control was still to come. A scooter learns to turn like a motorcycle.", "Hasta 180 CV y nada entre la mano y la rueda: el control de tracción estaba por llegar. Y un scooter aprende a girar como una moto.")],
    [2010, t("Since 2010", "Desde 2010"), t("Yesterday's, today's bargains", "Las de ayer, buenas usadas"), t("Modern, most of them with ABS, and no longer sold new. They are the ones to look for second hand: almost everything a new one has, for less.", "Modernas, casi todas con ABS, y ya no se venden nuevas. Son las que buscar de segunda mano: casi todo lo que tiene una nueva, por menos.")]
].map(([from, name, head, text]) => ({ from, id: `d${from}`, name, head, text }));
DECADES.forEach((decade, index) => { const until = DECADES[index + 1]?.from ?? 3000; decade.list = retired.filter((entry) => entry.years[0] >= decade.from && entry.years[0] < until); });
if (DECADES.reduce((sum, decade) => sum + decade.list.length, 0) !== retired.length || DECADES.some((decade) => !decade.list.length)) throw new Error("tools/classic-pages.mjs: a motorcycle without its decade, or a decade without motorcycles");
const decadeOf = (entry) => [...DECADES].reverse().find((decade) => entry.years[0] >= decade.from);

// A column for each decade with a dot for each motorcycle. Each one leads to its place in the page.
const century = (at = "") => {
    const most = Math.max(...DECADES.map((decade) => decade.list.length));
    const wide = 4;
    const high = Math.ceil(most / wide);
    return `<ol class="century" data-draw style="--high:${high}">${DECADES.map((decade, index) => `<li style="--n:${index}"><a href="${at}#${decade.id}"><svg viewBox="0 0 ${wide * 10} ${high * 10}" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="${decade.list.map((_, index) => `M${(index % wide) * 10 + 5} ${high * 10 - Math.floor(index / wide) * 10 - 5}h0`).join("")}"/></svg><b>${decade.from === 1885 ? "1885" : decade.from === 2010 ? t("2010 on", "2010 y más") : t(`${decade.from}s`, `${decade.from}`)}</b><span>${decade.list.length === 1 ? t("1 motorcycle", "1 moto") : t(`${decade.list.length} motorcycles`, `${decade.list.length} motos`)}</span></a></li>`).join("")}</ol>`;
};

// On the page of the motorcycles, six of the best known and the way in.
export const centuryTeaser = () => `<section class="section surface" id="classics"><div class="wrap"><div class="section__head section__head--split"><h2>${t("A century of motorcycles.", "Un siglo de motos.")}</h2><p class="lead">${t(`${retired.length} that are no longer sold new, from the wooden one of 1885 to those of a few years ago. Why each one matters, and what to check if you buy one.`, `${retired.length} que ya no se venden nuevas, desde la de madera de 1885 hasta las de hace unos años. Por qué importa cada una y qué mirar si te compras una.`)}</p></div>${century(HOUSE[1])}<div class="styles rail" style="margin-top:1.75rem">${["honda.cb750four", "ducati.916", t("indian.chief1940", "bultaco.metralla"), "triumph.bonneville59"].map((id) => rideCard(ride(id))).join("")}</div><p class="mores">${more(HOUSE[1], t("See them all by decade", "Verlas todas por décadas"))}</p></div></section>`;

/* ---------- All of them ---------- */

const HISTORIC = "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2024-18614";
const classicFaq = es ? [
    { q: "¿Cuándo es histórica una moto en España?", a: "Desde los 30 años, si ese modelo ya no se fabrica y se conserva en su estado original. Si tiene matrícula española y la ITV en vigor, el trámite es sencillo: una solicitud en Tráfico con una declaración responsable. Lo regula el Real Decreto 892/2024." },
    { q: "¿Qué ganas con que sea histórica?", a: "Una moto histórica pasa la ITV cada cuatro años, y queda exenta a partir de los 60. Los ciclomotores históricos no la pasan nunca. A cambio, solo puedes usarla 96 días al año como mucho." },
    { q: "¿Se puede usar a diario una clásica?", a: "Una Vespa PX, una Impala o casi cualquier japonesa de los noventa, sí. Con las anteriores a los setenta, piensa en paseos: los frenos, las luces y los neumáticos son los de su época." },
    { q: "¿Qué miro antes de pagar?", a: "Los números, primero: el del motor y el del chasis tienen que coincidir con los papeles. Después, el óxido del depósito y del chasis, y si hay recambios. Lo mecánico casi siempre tiene arreglo; una moto sin documentación, no siempre." }
] : [
    { q: "How old does a motorcycle have to be to count as a classic?", a: "It depends on where you live. Most states give antique or historic plates from the age of 25 or so, and they usually limit how you can use it. In Spain it is 30 years, with the rules of Royal Decree 892/2024." },
    { q: "Can I use an old motorcycle every day?", a: "A Vespa PX or almost any Japanese bike from the nineties, yes. With those from before the seventies think of Sunday rides: the brakes, the lights and the tires are the ones of their time." },
    { q: "What should I check before I pay?", a: "The numbers first: the ones on the engine and on the frame have to match the papers. Then rust in the tank and the frame, and whether there are spare parts. What is mechanical can nearly always be repaired; a motorcycle without papers, not always." },
    { q: "Why is there no price?", a: "Because two of the same model can be worth very different amounts. The condition, the papers and how original it is weigh more than the model. Look at several for sale before you decide." }
];
const REGIONS = [["uk", t("United Kingdom", "Reino Unido")], ["italy", t("Italy", "Italia")], ["japan", t("Japan", "Japón")], ["germany", t("Germany", "Alemania")], ["spain", t("Spain", "España")], ["usa", t("United States", "Estados Unidos")]];
const landOf = (entry) => makers.find((maker) => maker.slug === entry.slug).land;
const regionOf = (entry) => (REGIONS.some(([key]) => key === landOf(entry)) ? landOf(entry) : "other");

function house() {
    const star = ride("honda.cb750four");
    const trail = [HOME, HUB, [HOUSE[0], ""]];
    publish({
        path: HOUSE[1], ads: true, scripts: ["/js/classics.js"], trail, image: photoOf(star, "wide"), data: [faqData(classicFaq), { "@type": "ItemList", numberOfItems: retired.length, itemListElement: retired.map((entry, index) => ({ "@type": "ListItem", position: index + 1, name: `${entry.name} (${entry.years[0]})` })) }],
        title: t(`Classic Motorcycles: ${retired.length} That Made History | Engine Starters`, `Motos clásicas: ${retired.length} que hicieron historia | Engine Starters`),
        description: trimmed(t(`A century of motorcycles by decade, from 1885: ${retired.length} models with their years, power and weight, why they matter and what to check if you buy one.`, `Un siglo de motos por décadas, desde 1885: ${retired.length} modelos con sus años, potencia y peso, por qué importan y qué mirar si te compras una.`)),
        main: `${opening({ trail: [HOME, HUB, [HOUSE[0]]], name: t("A century of motorcycles", "Un siglo de motos"), lead: t(`${retired.length} that are no longer sold new, in order: from one made of wood to the ones your neighbor sold last year.`, `${retired.length} que ya no se venden nuevas, por orden: desde una de madera hasta la que vendió tu vecino el año pasado.`), src: base(star), alt: ridePhoto(star), does: button(`#${DECADES[1].id}`, t("Start at the beginning", "Empezar por el principio")) })}
${local({ name: t("Classics", "Clásicas"), links: [...DECADES.map((decade) => [decade.id, decade.from === 1885 ? "1885" : decade.from === 2010 ? "2010+" : t(`${decade.from}s`, `${decade.from}`)]), ["buy", t("Buying one", "Comprar una")]] })}
<section class="section" id="century"><div class="wrap"><div class="section__head section__head--split"><h2>${t("One dot, one motorcycle.", "Cada punto es una moto.")}</h2><p class="lead">${t("They are placed in the year they went on sale. Choose a decade to go to it.", "Cada una está en la década en que salió a la venta. Elige una para ir a ella.")}</p></div>${century()}
<div class="sift" data-classics-tools data-js style="margin:1.75rem 0 0"><div class="sift__row"><h3 id="sift-land">${t("Country", "País")}</h3><div class="chips" role="group" aria-labelledby="sift-land"><button class="chip" type="button" data-land="" aria-pressed="true">${t("All", "Todos")}</button>${REGIONS.map(([key, name]) => `<button class="chip" type="button" data-land="${key}" aria-pressed="false">${name}</button>`).join("")}<button class="chip" type="button" data-land="other" aria-pressed="false">${t("The rest", "El resto")}</button></div></div><p class="sift__count" role="status" data-classics-count>${t(`${retired.length} motorcycles`, `${retired.length} motos`)}</p></div></div></section>
${DECADES.map((decade, index) => `<section class="section decade${index % 2 ? "" : " surface"}" id="${decade.id}" data-decade><div class="wrap decade__in"><header class="decade__say"><p>${decade.name}</p><h2>${decade.head}</h2><p class="lead">${esc(decade.text)}</p></header><div class="styles">${decade.list.map((entry) => rideCard(entry).replace('<a class="style"', `<a class="style" data-land="${regionOf(entry)}"`)).join("")}</div></div></section>`).join("\n")}
${section(t("If you are thinking of buying one", "Si estás pensando en comprar una"), `${linkCards([
            { href: "/used/checklist/?for=motorcycle", label: t("Check a used motorcycle", "Revisar una moto usada"), note: t("Point by point, with when to walk away.", "Punto por punto, y cuándo dejarla pasar.") },
            { href: "/motorcycles/licenses/", label: t("Which license it takes", "Qué carnet pide"), note: t("Many old ones fit within the A1 or the A2.", "Muchas antiguas entran en el A1 o en el A2.") },
            { href: "/motorcycles/types/retro/", label: t("A new one that looks old", "Una nueva que parezca antigua"), note: t("The look, with today's brakes and a warranty.", "El aspecto, con frenos de hoy y garantía.") }
        ], HOUSE[1])}`, { id: "buy", cls: DECADES.length % 2 ? "" : "surface" })}
${questions(classicFaq, t("Common questions", "Preguntas frecuentes"), DECADES.length % 2 ? "surface" : "")}
<section class="section section--flush"><div class="wrap"><p class="note">${t("The rules for historic vehicles in Spain are in", "Las normas de los vehículos históricos están en el")} <a href="${HISTORIC}">${t("Royal Decree 892/2024", "Real Decreto 892/2024")}</a>. ${t("The page of each motorcycle lists the sources of its figures and who took its photo.", "La página de cada moto dice de dónde salen sus cifras y quién hizo su foto.")}</p></div></section>
${close(star)}`
    });
}

/* ---------- One of them ---------- */

// The one in the shops today that takes its place: the same brand and kind if there is one, with an engine of a similar size.
const HEIR = { "honda.cb750four": "honda.cb750hornet", "honda.africatwin750": "honda.africatwin", "honda.transalp600": "honda.transalp", "honda.goldwing1100": "honda.goldwing", "honda.c70": "honda.supercub", "honda.fireblade92": "honda.fireblade", "honda.hornet600": "honda.cb750hornet", "honda.cbr600f": "honda.cbr600rr", "honda.cb400four": "honda.cb500hornet", "yamaha.r198": "yamaha.r1", "yamaha.tenere600": "yamaha.tenere700", "yamaha.xt500": "yamaha.tenere700", "yamaha.tmax500": "yamaha.tmax", "yamaha.tracer7": "yamaha.tracer9", "yamaha.r6": "yamaha.r7", "suzuki.katana1981": "suzuki.gsxs1000", "suzuki.gsxr750": "suzuki.gsxr1000", "ducati.monster900": "ducati.monster", "ducati.scrambler250": "ducati.scrambler", "ducati.streetfighterv2": "ducati.streetfighter", "ducati.multistrada950": "ducati.multistrada", "ducati.xdiavel": "ducati.diavelv4", "bmw.r80gs": "bmw.r1300gs", "bmw.r1150gs": "bmw.r1300gs", "bmw.r1200gs": "bmw.r1300gs", "triumph.bonneville59": "triumph.bonneville", "triumph.speedtwin1956": "triumph.speedtwin900", "triumph.speedtriple1050": "triumph.speedtriple1200", "royalenfield.bullet": "royalenfield.classic350", "vespa.vespa125": "vespa.primavera", "vespa.primaveraet3": "vespa.primavera", "vespa.px": "vespa.gts", "vespa.gs150": "vespa.gts", "indian.chief1940": "indian.scout101", "motoguzzi.v7sport": "motoguzzi.v7", "aprilia.rsv1000": "aprilia.rsv4", "aprilia.rs250": "aprilia.rs457", "mvagusta.f4": "mvagusta.f3" };
const TODAY = { race: "sport", moped: "scooter" };
export function heir(entry) {
    if (HEIR[entry.id]) { const known = rides.find((other) => other.id === HEIR[entry.id]); if (!known || known.years) throw new Error(`${entry.id}: ${HEIR[entry.id]} is not on sale`); return known; }
    const shape = TODAY[entry.shape] || entry.shape;
    const far = (other) => (other.shape === shape ? 0 : 2.2) + (other.slug === entry.slug ? 0 : 1.4) + Math.abs(Math.log((other.cc || 125) / (entry.cc || 125))) * 1.5 + (other.lbs && other.hp ? 0 : 3) + (Boolean(other.ev) === Boolean(entry.ev) ? 0 : 3);
    return [...onSale].sort((a, b) => far(a) - far(b))[0];
}

// The hundred and forty years as a line, with the ones it was made for.
const lived = (entry) => {
    const [from, to] = entry.years;
    const [first, last] = [1885, 2026];
    const part = (year) => `${((year - first) / (last - first) * 100).toFixed(2)}%`;
    const end = to === "now" ? last : to || from;
    return `<div class="lived" aria-hidden="true"><div class="lived__line"><i style="left:${part(from)};width:max(.625rem, ${((end - from) / (last - first) * 100).toFixed(2)}%)"></i></div><p>${[1885, 1920, 1950, 1980, 2010].map((year) => `<span style="left:${part(year)}">${year}</span>`).join("")}</p></div>`;
};

function classicPage(entry) {
    const { text } = entry.notes;
    const maker = makers.find((other) => other.slug === entry.slug);
    const decade = decadeOf(entry);
    const now = heir(entry);
    const near = rivals(entry, retired);
    const family = maker.old.filter((other) => other !== entry);
    const staged = models[entry.id] || entry.relief;
    const trail = [HOME, HUB, HOUSE, [entry.name, ""]];
    const facts = [priceFact(entry), [t("Power", "Potencia"), show("hp", entry)], [t("Weight", "Peso"), show("lbs", entry)], [t("Top speed", "Velocidad máxima"), show("top", entry)], [t("Seat", "Asiento"), entry.seat ? seatText(entry) : NONE]].filter(([, value]) => value !== NONE).slice(0, staged ? 4 : 5);
    const does = `${entry.relief ? enlarger(entry, t("Enlarge", "Ampliar"), "") : ""}${models[entry.id] ? turner([entry.id], models[entry.id].uid, t("In 3D", "En 3D"), "") : ""}${button(compareUrl([entry, now]), t(`Against one of today`, `Frente a una de hoy`), staged ? " btn--line" : "")}`;
    const long = `${entry.name} (${span(entry.years)})`;
    const old = 2026 - entry.years[0] >= 30;
    // Only what both have can be put side by side.
    const shared = ["hp", "lbs", "ratio", "top", "mpg"].filter((key) => (key === "ratio" ? entry.hp && entry.lbs && now.hp && now.lbs : entry[key] && now[key]));
    publish({
        path: carUrl(entry), trail, dark: Boolean(staged), image: photoOf(entry, "wide"), cls: "car-page",
        title: title(t(`${long}: History, Figures and Buying Tips | Engine Starters`, `${long}: historia, cifras y qué mirar | Engine Starters`), t(`${entry.name}: History, Figures and Buying Tips`, `${entry.name}: historia, cifras y qué mirar`), t(`${entry.name}: History and Figures`, `${entry.name}: historia y cifras`), `${entry.name} | Engine Starters`, entry.name),
        description: trimmed(`${say(text.say)} ${[show("hp", entry), show("lbs", entry)].filter((value) => value !== NONE).join(", ")}${entry.hp || entry.lbs ? ". " : ""}${t("Its story, its figures and what to check if you buy one.", "Su historia, sus cifras y qué mirar si compras una.")}`),
        main: `${staged
            ? scene({ trail: crumbs(trail.map(([name, href]) => [name, href || undefined])), kicker: entry.brand, name: entry.model, photo: { cut: entry.alone, wide: photoOf(entry, "wide"), tall: photoOf(entry, "wide") }, alt: ridePhoto(entry), live: entry, foot: `<dl>${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl><div class="bay__does">${does}</div>` })
            : opening({ trail: trail.map(([name, href]) => [name, href || undefined]), kicker: entry.brand, name: entry.model, lead: say(text.say), src: base(entry), alt: ridePhoto(entry), does, facts })}
${local({ name: entry.model, hop: { label: t(`More from ${decade.name.toLowerCase()}`, `Más de ${decade.from === 1885 || decade.from === 2010 ? "entonces" : decade.name.toLowerCase()}`), list: decade.list.map((other) => [other.name, other === entry ? "" : carUrl(other), price(other), thumb(other)]) }, links: [["story", t("Its story", "Su historia")], ["specs", t("All figures", "Cifras")], ...(shared.length > 1 ? [["today", t("Against today", "Frente a hoy")]] : []), ["buy", t("Buying one", "Comprar una")], ["rivals", t("Of its time", "De su época")], ["sources", t("Sources", "Fuentes")]], action: add(entry) })}
<section class="section" id="story"><div class="wrap"><p class="say">${esc(staged ? say(text.say) : say(text.why))}</p>${staged ? `<p class="lead" style="max-width:46rem">${esc(say(text.why))}</p>` : ""}${lived(entry)}</div></section>
<section class="section surface" id="specs"><div class="wrap"><div class="section__head"><h2>${t("Its figures", "Sus cifras")}</h2></div><div class="specs">${specs(entry).filter(([, list]) => list.length).map(([head, list]) => `<div><h3>${head}</h3><dl class="spec">${list.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl></div>`).join("")}</div></div></section>
${shared.length > 1 ? `<section class="section" id="today"><div class="wrap"><div class="section__head section__head--split"><h2>${t("Against one of today", "Frente a una de hoy")}</h2><p class="lead">${t(`The ${esc(now.name)} is the closest you can buy new. This is what has changed since ${entry.years[0]}.`, `La ${esc(now.name)} es lo más parecido que puedes comprar nuevo. Esto es lo que ha cambiado desde ${entry.years[0]}.`)}</p></div><div class="versus"><a class="versus__pair" href="${compareUrl([entry, now])}">${[entry, now].map((one, index) => `<figure>${cut(one, { pose: index ? "r" : "l", alt: esc(one.name), sizes: "(max-width: 760px) 46vw, 330px" })}<figcaption>${esc(one.name)}</figcaption></figure>`).join("")}</a><div>${bars([entry, now], shared)}</div></div></div></section>` : ""}
<section class="section surface" id="buy"><div class="wrap"><div class="section__head"><h2>${t("If you buy one", "Si te compras una")}</h2></div><p class="say">${esc(say(text.buy))}</p>${entry.licence ? `<div class="licence"><b>${entry.licence}</b><p>${licenceSay(entry)} ${more("/motorcycles/licenses/", t("How licenses work", "Cómo van los carnets"))}</p></div>` : ""}${old && entry.shape !== "race" && es ? `<p class="note" style="margin-top:1.25rem">Tiene más de 30 años, así que puede matricularse como histórica: ${entry.licence === "AM" ? "los ciclomotores históricos no pasan la ITV" : 2026 - entry.years[0] > 60 ? "pasados los 60 años no tiene que pasar la ITV" : "la ITV pasa a ser cada cuatro años"}, y puedes usarla hasta 96 días al año. <a href="${HOUSE[1]}#buy">Cómo funciona</a>.</p>` : ""}<p class="mores">${more("/used/checklist/?for=motorcycle", t("What to check on a used motorcycle", "Qué revisar en una moto usada"))}${taxMore(entry)}</p></div></section>
<section class="section" id="rivals"><div class="wrap"><div class="section__head"><h2>${t("Of its time", "De su época")}</h2></div><div class="duels rail">${near.map((other) => `<a class="duel" href="${carUrl(other)}"><div class="photo">${cut(other, { alt: esc(other.name), sizes: "(max-width: 760px) 92vw, 410px" })}</div><b>${esc(other.name)}</b><span>${span(other.years)}. ${esc(say(other.notes.text.say))}</span></a>`).join("")}</div><p class="mores">${facing(entry).map((other) => more(compareUrl([entry, other]), t(`Against the ${esc(other.name)}`, `Frente a la ${esc(other.name)}`))).join("")}${more(`${HOUSE[1]}#${decade.id}`, t("All the ones of those years", "Todas las de aquellos años"))}</p></div></section>
<section class="section surface"><div class="wrap">${sources(entry)}</div></section>
${family.length ? section(t(`Other ${esc(entry.brand)} classics`, `Otras ${esc(entry.brand)} de antes`), `<div class="styles rail">${family.slice(0, 8).map((other) => rideCard(other)).join("")}</div>${maker.list.length > 1 ? `<p class="mores">${more(maker.url, t(`Everything about ${esc(entry.brand)}`, `Todo sobre ${esc(entry.brand)}`))}</p>` : ""}`) : close(entry)}`
    });
}

export function classicPages() {
    house();
    retired.forEach(classicPage);
}
