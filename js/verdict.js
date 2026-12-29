// What a comparison says in words, bars, sizes and details. Pure text: the build uses it for the finished pages and the comparison tool for every change.
import { METRICS, metric, figure, isRide, sameScale, inEuros, winners, headline, show, economy, economyKey, metres, NONE } from "./specs.js";
import { inches } from "./slot.js";
import { carUrl, cutOf, SIDE } from "./photo.js";
import { es, t, number, dollars, euros, list, metric as units } from "./lang.js";

// Names such as "Model 3" or "F-150" never break in two.
const whole = (text) => text.replace(/(Model|Class|Series) (?=\w)/g, "$1\u00a0").replace(/(?<![\w<="/-])[\w.]+-[\w-]+(?![^<]*>)/g, '<span class="keep">$&</span>');

// Spanish says "el coche" and "la moto", and a group of motorcycles is feminine too.
const she = (car) => car.kind === "bike";
const the = (car) => (she(car) ? "la" : "el");
const ofThe = (car) => (she(car) ? "de la" : "del");
const allShe = (group) => group.every(she);
export const level = (group) => (allShe(group) ? "empatadas" : "empatados");
// The tests behind the electric ranges, when every car has a range and the tests differ.
const tests = (group) => {
    const names = [...new Set(group.map((car) => car.test))];
    return group.every((car) => car.range !== null) && names.length > 1 ? names : null;
};

function sentences(group) {
    const say = [];
    const fuel = economyKey(group);
    const lead = headline(group);
    const count = t(["none", "one", "two", "three", "four"], ["ninguna", "una", "dos", "tres", "cuatro"]);
    const both = (key) => group.filter((car) => car[key] !== null).length > 1;
    const word = { price: t("price", "precio"), sec: t("pace", "aceleración"), fuel: fuel === "range" ? t("range", "autonomía") : t("economy", "consumo"), cargo: t("space", "maletero"), hp: t("power", "potencia"), top: t("top speed", "velocidad"), lbs: t("weight", "peso") };
    const measured = list(lead.four.filter((key) => (key === "fuel" ? fuel : both(key))).map((key) => word[key]));
    const wins = lead.wins[lead.index];
    if (!measured) say.push(t("We do not have the same figures for all of them, so nobody wins here.", "No tenemos las mismas cifras de todos, así que aquí no gana nadie."));
    else if (es) say.push(`En ${measured}, ${lead.index === null ? `quedan ${level(group)}` : `${the(group[lead.index])} <b>${group[lead.index].name}</b> gana en ${wins === lead.total ? "las" : `${count[wins]} de las`} ${count[lead.total]}`}.`);
    else say.push(lead.index === null
        ? `On ${measured}, they come out level.`
        : `On ${measured}, the <b>${group[lead.index].name}</b> leads on ${wins === lead.total ? `all ${count[wins]}` : `${count[wins]} of the ${count[lead.total]}`}.`);
    if (tests(group)) say.push(t(`Their ranges come from different tests (${list(tests(group))}), so we do not pick a winner there.`, `Sus autonomías vienen de pruebas distintas (${list(tests(group))}), así que ahí no damos ganador.`));
    else if (!fuel && group.filter((car) => economy(car) !== NONE).length > 1) say.push(t("Their economy is measured in different units, so we do not pick a winner there.", "Unos gastan combustible y otros electricidad, así que ahí no damos ganador."));
    return say;
}

// Why someone would pick this car over the others in the group. Only what the figures show.
function reasons(group) {
    const fuel = economyKey(group);
    return group.map((car) => {
        const others = group.filter((other) => other !== car);
        const against = others.length > 1 ? t("the next one", allShe(others) ? "la siguiente" : "el siguiente") : `${t("the", the(others[0]))} ${others[0].name}`;
        const ofAgainst = others.length > 1 ? (allShe(others) ? "de la siguiente" : "del siguiente") : `${ofThe(others[0])} ${others[0].name}`;
        // How far this car is ahead of the nearest of the others, or null when it is not ahead of all of them.
        const ahead = (key, low) => {
            const rivals = others.map((other) => figure(key, other, group)).filter((value) => value !== null);
            const own = figure(key, car, group);
            if (own === null || !rivals.length) return null;
            const gap = low ? Math.min(...rivals) - own : own - Math.max(...rivals);
            return gap > 0 ? gap : null;
        };
        // The nearest of the others in one figure, as the Spanish pages show it, so the difference matches the numbers on screen.
        const gap = (key, unit, low) => { const rivals = others.map((other) => other[key]).filter((value) => value !== null && value !== undefined); return Math.abs(unit(car[key]) - unit(low ? Math.min(...rivals) : Math.max(...rivals))); };
        const say = [];
        const price = ahead("price", true);
        const money = inEuros(group) ? euros : dollars;
        if (price) say.push(t(`You want to spend less. It starts ${money(price)} below ${against}.`, `Quieres gastar menos. Cuesta ${money(price)} menos que ${against}.`));
        // Between a vehicle with a roof and one without it, that comes before any figure.
        if (!isRide(car) && others.every(isRide)) say.push(t("You carry people or luggage, or you want to arrive dry.", "Llevas gente o equipaje, o quieres llegar sin mojarte."));
        if (isRide(car) && others.every((other) => !isRide(other)) && car.L && car.W) say.push(t(`Finding a place to park takes longer than the trip. It uses ${Math.round(car.L * car.W / (Math.min(...others.map((other) => other.L * other.W))) * 100)}% of the floor of ${against}.`, `Tardas más en aparcar que en llegar. Ocupa el ${Math.round(car.L * car.W / (Math.min(...others.map((other) => other.L * other.W))) * 100)} % del suelo que ocupa ${against}.`));
        if (car.kind === "scooter" && others.every((other) => other.kind !== "scooter")) say.push(t("Your trips are short and you want to carry it upstairs.", "Tus trayectos son cortos y quieres subirlo a casa o a la oficina."));
        const sec = ahead("sec", true);
        if (sec >= 0.3) say.push(t(`Pace matters to you. It reaches 60 mph in ${show("sec", car)}, ${sec.toFixed(1)} s sooner than ${against}.`, `Te importa la aceleración. Llega a 96 km/h en ${show("sec", car)}, ${number(sec, 1)} s antes que ${against}.`));
        const power = ahead("hp", false);
        if (power >= (group.some(isRide) ? 3 : 10) && !(sec >= 0.3)) say.push(es ? `Quieres más potencia. Tiene ${show("hp", car)}, ${number(gap("hp", units.cv))} más que ${against}.` : `You want more power. It has ${show("hp", car)}, ${Math.round(power)} more than ${against}.`);
        const thrift = fuel && ahead(fuel, false);
        if (es && thrift >= 1) say.push(fuel === "range" ? `Haces muchos kilómetros entre cargas. Recorre ${show("range", car)}, ${gap("range", units.km)} más que ${against}.` : fuel === "mpg" ? `Quieres repostar menos. Gasta ${show(fuel, car)} de media, ${number(gap("mpg", units.l100), 1)} menos que ${against}.` : "Gasta menos electricidad.");
        else if (thrift >= 1) say.push(fuel === "range" ? `You drive far between charges. It goes ${show("range", car)}, ${Math.round(thrift)} mi more than ${against}.` : `You want fewer stops for fuel. It averages ${show(fuel, car)}, ${Math.round(thrift)} more than ${against}.`);
        const light = group.some(isRide) && sameScale(group) && group.every((other) => (other.kind || "") === (car.kind || "")) && ahead("lbs", true);
        if (light >= (car.kind === "scooter" ? 2 : 11)) say.push(car.kind === "scooter" ? t(`You carry it every day. It weighs ${show("lbs", car)}, ${Math.round(light)} lb less than ${against}.`, `Lo vas a cargar cada día. Pesa ${show("lbs", car)}, ${number(gap("lbs", units.kg, true))} menos que ${against}.`) : t(`You want it easy to move at walking pace. It weighs ${show("lbs", car)}, ${Math.round(light)} lb less than ${against}.`, `La quieres fácil de mover en parado. Pesa ${show("lbs", car)}, ${number(gap("lbs", units.kg, true))} kg menos que ${against}.`));
        const low = group.every((other) => other.seat) && ahead("seat", true);
        if (low >= 0.7) say.push(t(`You want both feet flat on the ground. The seat is ${low.toFixed(1)} in lower than on ${against}.`, `Quieres llegar bien al suelo. El asiento está ${number(Math.round(low * 25.4))} mm más bajo que en ${against}.`));
        const EASY = ["AM", "A1", "A2", "A"];
        if (car.licence && group.every((other) => other.licence) && others.every((other) => EASY.indexOf(other.licence) > EASY.indexOf(car.licence))) say.push(es ? `Tienes el carnet ${car.licence}. ${others.length > 1 ? "Las otras piden uno mayor" : `${the(others[0]) === "la" ? "La" : "El"} ${others[0].name} pide el ${others[0].licence}`}.` : "");
        if (car.ev && others.every((other) => !other.ev)) say.push(t("You can charge at home. It uses no gas.", "Puedes cargar en casa. No gasta gasolina."));
        if (!car.ev && others.every((other) => other.ev)) say.push(t("You have nowhere to charge at home or at work.", "No tienes dónde cargar, ni en casa ni en el trabajo."));
        const cargo = ahead("cargo", false);
        if (cargo >= 1) say.push(es ? `Cargas mucho. Su maletero tiene ${show("cargo", car)}, ${number(gap("cargo", units.liters))} más que el ${ofAgainst}.` : `You carry more. It holds ${show("cargo", car)}, ${Math.round(cargo * 10) / 10} more than ${against}.`);
        if (car.cargo3 !== null && others.every((other) => other.cargo3 === null && !isRide(other))) say.push(t("You sometimes need a third row of seats.", "A veces necesitas una tercera fila de asientos."));
        const short = ahead("L", true);
        if (short >= 3 && !group.some(isRide)) say.push(t(`Parking is tight where you live. It is ${Math.round(short)} in shorter than ${against}.`, `Aparcas en sitios justos. Mide ${units.cm(short)} cm menos que ${against}.`));
        const kept = say.filter(Boolean);
        if (!kept.length) kept.push(isRide(car) ? t("You prefer it after riding both. None of these figures puts it ahead.", she(car) ? "La prefieres después de probarlas. Ninguna de estas cifras la pone por delante." : "Lo prefieres después de probarlos. Ninguna de estas cifras lo pone por delante.") : t("You prefer it after driving both. None of these figures puts it ahead.", "Lo prefieres después de probarlos. Ninguna de estas cifras lo pone por delante."));
        return kept.slice(0, 4);
    });
}

const choose = (group) => `<div class="choose" style="--cars:${group.length}">${reasons(group).map((say, index) => `<div><h3>${whole(`${t("Choose the", `Elige ${the(group[index])}`)} ${group[index].name} ${t("if", "si")}`)}</h3><ul>${say.map((text) => `<li>${whole(text)}</li>`).join("")}</ul></div>`).join("")}</div>`;

// only: the figures to show, when not all of them.
function bars(group, only = null) {
    const fuel = economyKey(group);
    const keys = METRICS.filter((entry) => !entry.kinds || (group.some(isRide) && group.every((car) => car.hp >= 3))).map((entry) => entry.key).filter((key) => (["mpg", "mpge", "range"].includes(key) ? key === fuel : true));
    const row = (key) => {
        const best = winners(key, group);
        const { seen = (value) => value, seenBetter } = metric(key);
        const value = (car) => figure(key, car, group);
        const top = Math.max(...group.map((car) => (value(car) ? seen(value(car)) : 0)));
        const low = (seenBetter || metric(key).better) === "low";
        const { per = "", chart = show } = metric(key);
        return `<div class="bar"><h3>${metric(key).label}<small>${per}${low ? t("Less is better", "Menos es mejor") : t("More is better", "Más es mejor")}</small></h3><ul>${group.map((car, index) => `<li${best.includes(index) ? ' class="is-best"' : ""}><span>${car.name}</span>${value(car) === null ? `<span class="bar__none">${t("Not listed", "Sin dato")}</span>` : `<div class="bar__track" style="--v:${(seen(value(car)) / top).toFixed(4)}"><div class="bar__fill"></div><b>${chart === show ? show(key, car, group) : chart(value(car))}</b></div>`}</li>`).join("")}</ul></div>`;
    };
    // Some cars have no economy figure at all: say so, and only speak of different units when there are two of them.
    const known = group.filter((car) => economy(car) !== NONE);
    const lone = known.length === 1 && known[0].range !== null; // one with a range beside one that burns gas and whose maker gives no figure
    const why = lone ? t("Economy or range<small>", "Consumo o autonomía<small>") : tests(group) ? t("Electric range<small>Different tests", "Autonomía eléctrica<small>Pruebas distintas") : economyKey(known) ? `${metric(economyKey(known)).label}<small>` : t("Economy<small>Different units", "Consumo<small>Unidades distintas");
    const mixed = known.length ? `<div class="bar"><h3>${why}</small></h3><ul>${group.map((car) => `<li><span>${car.name}</span>${known.includes(car) ? `<div class="bar__track"><b>${economy(car)}</b></div>` : `<span class="bar__none">${t("Not listed", "Sin dato")}</span>`}</li>`).join("")}</ul></div>` : "";
    // A figure nobody in the group has says nothing.
    const html = keys.filter((key) => (!only || only.includes(key)) && group.some((car) => figure(key, car, group) !== null)).map(row);
    if (!fuel && !only) html.splice(5, 0, mixed);
    return `<div class="bars">${html.join("")}</div>`;
}

/* The garage: the space someone has against the real size of each car */
// In feet, or in meters on the Spanish pages. UNIT turns either into the inches of the data.
const GARAGE = es ? { length: 6, width: 3, height: 2.1 } : { length: 20, width: 10, height: 7 };
const UNIT = es ? 39.3701 : 12;
const LIMITS = es ? [1.5, 18] : [5, 60];
const SIDES = [["length", "L", t("Length", "Largo")], ["width", "W", t("Width", "Ancho")], ["height", "H", t("Height", "Alto")]];
function fit(car, garage) {
    if (!car.L) return { fits: null, say: t("We have no size for this one.", "No tenemos sus medidas.") };
    const spare = SIDES.filter(([, key]) => car[key]).map(([side, key, label]) => ({ side, label: label.toLowerCase(), left: garage[side] * UNIT - car[key] }));
    const over = spare.filter((entry) => entry.left < 0);
    const amount = (value) => (es ? `${units.cm(Math.abs(value))} cm` : `${Math.abs(value).toFixed(0)} in`);
    const left = (words) => list(spare.map((entry) => `${amount(entry.left)} ${words(entry)}`));
    if (es) return over.length ? { fits: false, say: `No cabe: se pasa ${list(over.map((entry) => `${amount(entry.left)} de ${entry.label}`))}.` } : { fits: true, say: `Cabe, y sobran ${left((entry) => `de ${entry.label}`)}.` };
    if (over.length) return { fits: false, say: `Does not fit. ${over.map((entry) => `${amount(entry.left)} too ${{ length: "long", width: "wide", height: "tall" }[entry.side]}`).join(", ")}.` };
    return { fits: true, say: `Fits, with ${left((entry) => `in ${entry.label}`).replace(" in length", " left in length")}.` };
}
// The garage from the side, with the car inside at its real scale: its nose near the back wall and the door behind it.
function parked(car, garage, group) {
    const meters = (value) => value * 0.0254;
    const [long, high] = [meters(garage.length * UNIT), meters(garage.height * UNIT)];
    const edge = 0.25;
    // Every drawing of the group takes the same space, so the cars can be compared with each other too.
    const wide = Math.max(long, ...group.map((other) => meters(other.L || 0) + 0.3)) + edge * 2;
    const tall = Math.max(high, ...group.map((other) => meters(other.H || 0))) + edge * 2;
    const part = (value, of) => `${(value / of * 100).toFixed(2)}%`;
    const length = meters(car.L);
    const nose = Math.min(0.3, Math.max(0, (long - length) / 2));
    const shot = SIDE[car.kind || "car"];
    const picture = car.turn && !car.front
        ? `<img class="park__car" src="${cutOf(car, "s")}" width="960" height="540" alt="" loading="lazy" decoding="async" style="left:${part(edge + nose + length / 2 - shot.wide / 2, wide)};bottom:${part(edge - shot.floor, tall)};width:${part(shot.wide, wide)}">`
        : `<i class="park__box" style="left:${part(edge + nose, wide)};bottom:${part(edge, tall)};width:${part(length, wide)};height:${part(meters(car.H || 43), tall)}"></i>`;
    return `<div class="park" style="aspect-ratio:${wide.toFixed(3)} / ${tall.toFixed(3)}" aria-hidden="true"><i class="park__room" style="left:${part(edge, wide)};bottom:${part(edge, tall)};width:${part(long, wide)};height:${part(high, tall)}"></i>${picture}</div>`;
}
function sizes(group, garage) {
    return `<ul class="fits" style="--cars:${group.length}">${group.map((car) => { const { fits, say } = fit(car, garage); return `<li${fits === false ? ' class="is-over"' : ""}>${car.L ? parked(car, garage, group) : ""}<b>${car.name}</b>${say}</li>`; }).join("")}</ul><div class="sizes">${SIDES.map(([side, key, label]) => {
        const room = garage[side] * UNIT;
        const top = Math.max(room, ...group.map((car) => car[key] || 0));
        return `<div class="size" style="--room:${(room / top).toFixed(4)}"><h3>${label}</h3><ul>${group.map((car) => `<li${car[key] > room ? ' class="is-over"' : ""}><span>${car.name}</span><i style="--v:${((car[key] || 0) / top).toFixed(4)}"></i><b>${car[key] ? inches(car[key]) : t("Not listed", "Sin dato")}</b></li>`).join("")}</ul><p>${es ? `Tu garaje: ${metres(room)}` : `Your garage: ${garage[side]} ft`}</p></div>`;
    }).join("")}</div>`;
}
const garageForm = (garage = GARAGE) => `<form class="garage-form" data-garage>${SIDES.map(([side, , label]) => `<div class="field"><label for="garage-${side}">${label}, ${t("in feet", "en metros")}</label><input id="garage-${side}" name="${side}" type="number" inputmode="decimal" min="${LIMITS[0]}" max="${LIMITS[1]}" step="${es ? 0.1 : 0.5}" value="${garage[side]}"></div>`).join("")}</form>`;

function details(group) {
    const cell = (value) => (!value || value === "N/A" ? t("Not listed", "Sin dato") : value);
    // A row nobody has a figure for says nothing: motorcycles have no driver assistance and cars have no seat height.
    const rows = [[t("Version", "Versión"), "version"], [t("Engine", "Motor"), "engine"], [t("Transmission", "Cambio"), "gearbox"], [t("License in Spain", "Carnet"), "licence"], [t("Driver assistance", "Ayudas a la conducción"), "assist"], [t("Warranty", "Garantía"), "warranty"], [t("Tank or battery", "Depósito o batería"), "tank"]].filter(([, key]) => (key !== "licence" && !group.some(isRide)) || group.some((car) => car[key]));
    const extra = [...(group.some((car) => car.seat) ? [[t("Seat height", "Altura del asiento"), seatText]] : []), ...(group.every(isRide) ? [] : [[t("Cargo", "Maletero"), cargoText]]), [t("Size", "Medidas"), sizeText]];
    return `<div class="table-box"><table class="table detail-table" style="--cars:${group.length}"><thead><tr><th scope="col"><span class="sr">${t("Detail", "Detalle")}</span></th>${group.map((car) => `<th scope="col"><a href="${carUrl(car)}">${car.name}</a></th>`).join("")}</tr></thead><tbody>${rows.map(([label, key]) => `<tr><th scope="row">${label}</th>${group.map((car) => `<td data-label="${car.name}">${cell(car[key])}</td>`).join("")}</tr>`).join("")}${extra.map(([label, text]) => `<tr><th scope="row">${label}</th>${group.map((car) => `<td data-label="${car.name}">${text(car)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
const seatText = (car) => (!car.seat ? t("Not listed", "Sin dato") : es ? `${number(Math.round(car.seat * 25.4))} mm` : `${car.seat.toFixed(1)} in`);
const sizeText = (car) => (!car.L ? t("Not listed", "Sin dato") : !car.W || !car.H ? t(`${inches(car.L)} long${car.W ? `, ${inches(car.W)} wide` : ""}`, `${inches(car.L)} de largo${car.W ? `, ${inches(car.W)} de ancho` : ""}`) : es ? `${inches(car.L)} de largo, ${inches(car.W)} de ancho, ${inches(car.H)} de alto` : `${inches(car.L)} long, ${inches(car.W)} wide, ${inches(car.H)} high`);
const liters = (value) => `${number(units.liters(value))} litros`;
const cargoText = (car) => (car.cargo === null ? t("Not listed", "Sin dato") : es ? (car.cargo3 !== null ? `${liters(car.cargo)} con la tercera fila plegada, ${liters(car.cargo3)} con todas las plazas en uso` : `${liters(car.cargo)}${car.bed ? " en la caja" : ""}`) : car.cargo3 !== null ? `${car.cargo} cu ft with the third row folded, ${car.cargo3} cu ft with every seat up` : `${car.cargo} cu ft${car.bed ? " in the bed" : ""}`);

// Motorcycles and e-scooters fit in any garage. What matters is how much they take up and how high the seat is.
const BIG = [["L", t("Length", "Largo")], ["seat", t("Seat height", "Altura del asiento")], ["H", t("Height", "Alto")], ["W", t("Width", "Ancho")]];
function big(group) {
    const known = BIG.filter(([key]) => group.filter((car) => car[key]).length > 1).slice(0, 3);
    if (!known.length) return "";
    return `<section class="section" id="fits"><div class="wrap"><div class="section__head section__head--split"><h2>${t("How big they are", "Cómo son de grandes")}</h2><p class="lead">${t("A longer one takes up more when you park, and a lower seat makes it easier to put your feet down.", "Una más larga ocupa más al aparcar, y con el asiento más bajo llegas mejor al suelo.")}</p></div><div class="panel"><div class="sizes sizes--own" style="--sizes:${known.length}">${known.map(([key, label]) => {
        const top = Math.max(...group.map((car) => car[key] || 0));
        return `<div class="size"><h3>${label}</h3><ul>${group.map((car) => `<li><span>${car.name}</span><i style="--v:${((car[key] || 0) / top).toFixed(4)}"></i><b>${car[key] ? (key === "seat" ? seatText(car) : inches(car[key])) : t("Not listed", "Sin dato")}</b></li>`).join("")}</ul></div>`;
    }).join("")}</div></div></div></section>`;
}

// In Spanish, where the prices come from: euros when every one has a price in Spain, and dollars for all of them when one does not.
const said = (group) => {
    if (!es || group.every(isRide)) return "";
    const without = group.filter((car) => !car.eur && car.price !== null);
    if (without.length) return without.length < group.length ? ` Los precios salen en dólares porque ${list(without.map((car) => `${the(car)} ${car.name}`))} no ${without.length > 1 ? "tienen" : "tiene"} precio en España.` : " Los precios son de lista en Estados Unidos, en dólares.";
    const before = group.filter((car) => car.eurYear);
    return ` El precio de los coches es el valor medio que da Hacienda para 2027 a uno con menos de un año, con impuestos${before.length ? `, y el ${list(before.map((car) => `del ${car.name}`))}, el de ${before[0].eurYear}` : ""}: la tarifa de uno nuevo suele ser más alta. Basado en datos de la <a href="https://www.boe.es">Agencia Estatal Boletín Oficial del Estado</a>.`;
};
// Everything under the photos.
const results = (group, garage = GARAGE) => `<section class="section" id="which"><div class="wrap"><div class="section__head"><h2>${t("Which one is for you", "Cuál es para ti")}</h2><div class="said">${sentences(group).map((text) => `<p>${whole(text)}</p>`).join("")}</div></div>${choose(group)}</div></section>
<section class="section" id="figures"><div class="wrap"><div class="section__head section__head--split"><h2>${t("Figure by figure", "Cifra a cifra")}</h2><p class="lead">${t("The better figure is in green. When there is no green, they are level or cannot be ranked.", "La mejor cifra va en verde. Si no hay verde, están empatados o no se pueden comparar.")}</p></div>${bars(group)}</div></section>
${group.every(isRide) ? big(group) : `<section class="section" id="fits"><div class="wrap"><div class="section__head section__head--split"><h2>${t("Will it fit in your garage?", "¿Cabe en tu garaje?")}</h2><p class="lead">${t("Measure yours from wall to wall and up to the open door. Widths do not count the mirrors, and you still need room to get out.", "Mide el tuyo de pared a pared y hasta la puerta abierta. El ancho no cuenta los retrovisores, y necesitas sitio para salir.")}</p></div><div class="panel">${garageForm(garage)}<div data-sizes aria-live="polite">${sizes(group, garage)}</div></div></div></section>`}
<section class="section" id="details"><div class="wrap"><div class="section__head"><h2>${t("Everything else", "Todo lo demás")}</h2></div>${details(group)}<p class="note" style="margin-top:1.25rem">${group.some(isRide) ? t("Figures are a guide. Weights are ready to ride unless the page of the model says otherwise. They change with year, market and version, so confirm them with the maker or dealer. The page of each one lists where its figures come from.", "Las cifras son orientativas. El peso es con todo lleno, salvo que la ficha diga otra cosa. Cambian con el año, el país y la versión: confírmalas con la marca. La página de cada modelo enlaza de dónde salen.") : t("Figures are a guide and include past models. Cargo is with the rear seats up and any third row folded. They change with year, market and trim, so confirm them with the manufacturer or dealer. Each car's page lists where its figures come from.", "Las cifras son orientativas e incluyen modelos de otros años. El maletero se mide con los asientos traseros puestos y la tercera fila plegada. Cambian con el año, el país y el acabado: confírmalas con la marca. La página de cada coche enlaza de dónde salen.")}${said(group)}</p></div></section>`;

export { dollars, whole, sentences, reasons, choose, bars, fit, sizes, garageForm, GARAGE, LIMITS, details, sizeText, cargoText, seatText, she, the, ofThe, results, big };
