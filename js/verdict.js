// What a comparison says in words, bars, sizes and details. Pure text: the build uses it for the finished pages and the comparison tool for every change.
import { METRICS, metric, winners, headline, show, economy, economyKey, metres, NONE } from "./specs.js";
import { inches } from "./slot.js";
import { carUrl, cutOf, SIDE } from "./photo.js";
import { es, t, number, dollars, list, metric as units } from "./lang.js";

// Names such as "Model 3" or "F-150" never break in two.
const whole = (text) => text.replace(/(Model|Class|Series) (?=\w)/g, "$1\u00a0").replace(/(?<![\w<="/-])[\w.]+-[\w-]+(?![^<]*>)/g, '<span class="keep">$&</span>');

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
    const measured = list([both("price") && t("price", "precio"), both("sec") && t("pace", "aceleración"), fuel && (fuel === "range" ? t("economy", "autonomía") : t("economy", "consumo")), both("cargo") && t("space", "maletero")].filter(Boolean));
    const wins = lead.wins[lead.index];
    if (es) say.push(`En ${measured}, ${lead.index === null ? "quedan empatados" : `el <b>${group[lead.index].name}</b> gana en ${wins === lead.total ? "las" : `${count[wins]} de las`} ${count[lead.total]}`}.`);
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
        const against = others.length > 1 ? t("the next one", "el siguiente") : `${t("the", "el")} ${others[0].name}`;
        // How far this car is ahead of the nearest of the others, or null when it is not ahead of all of them.
        const ahead = (key, low) => {
            const rivals = others.map((other) => other[key]).filter((value) => value !== null && value !== undefined);
            if (car[key] === null || car[key] === undefined || !rivals.length) return null;
            const gap = low ? Math.min(...rivals) - car[key] : car[key] - Math.max(...rivals);
            return gap > 0 ? gap : null;
        };
        // The nearest of the others in one figure, as the Spanish pages show it, so the difference matches the numbers on screen.
        const gap = (key, unit, low) => { const rivals = others.map((other) => other[key]).filter((value) => value !== null && value !== undefined); return Math.abs(unit(car[key]) - unit(low ? Math.min(...rivals) : Math.max(...rivals))); };
        const say = [];
        const price = ahead("price", true);
        if (price) say.push(t(`You want to spend less. It starts ${dollars(price)} below ${against}.`, `Quieres gastar menos. Cuesta ${dollars(price)} menos que ${against}.`));
        const sec = ahead("sec", true);
        if (sec >= 0.3) say.push(t(`Pace matters to you. It reaches 60 mph in ${show("sec", car)}, ${sec.toFixed(1)} s sooner than ${against}.`, `Te importa la aceleración. Llega a 96 km/h en ${show("sec", car)}, ${number(sec, 1)} s antes que ${against}.`));
        const power = ahead("hp", false);
        if (power >= 10 && !(sec >= 0.3)) say.push(es ? `Quieres más potencia. Tiene ${show("hp", car)}, ${number(gap("hp", units.cv))} más que ${against}.` : `You want more power. It has ${show("hp", car)}, ${Math.round(power)} more than ${against}.`);
        const thrift = fuel && ahead(fuel, false);
        if (es && thrift >= 1) say.push(fuel === "range" ? `Haces muchos kilómetros entre cargas. Recorre ${show("range", car)}, ${gap("range", units.km)} más que ${against}.` : fuel === "mpg" ? `Quieres repostar menos. Gasta ${show(fuel, car)} de media, ${number(gap("mpg", units.l100), 1)} menos que ${against}.` : "Gasta menos electricidad.");
        else if (thrift >= 1) say.push(fuel === "range" ? `You drive far between charges. It goes ${show("range", car)}, ${Math.round(thrift)} mi more than ${against}.` : `You want fewer stops for fuel. It averages ${show(fuel, car)}, ${Math.round(thrift)} more than ${against}.`);
        if (car.ev && others.every((other) => !other.ev)) say.push(t("You can charge at home. It uses no gas.", "Puedes cargar en casa. No gasta gasolina."));
        if (!car.ev && others.every((other) => other.ev)) say.push(t("You have nowhere to charge at home or at work.", "No tienes dónde cargar, ni en casa ni en el trabajo."));
        const cargo = ahead("cargo", false);
        if (cargo >= 1) say.push(es ? `Cargas mucho. Su maletero tiene ${show("cargo", car)}, ${number(gap("cargo", units.liters))} más que el d${against}.` : `You carry more. It holds ${show("cargo", car)}, ${Math.round(cargo * 10) / 10} more than ${against}.`);
        if (car.cargo3 !== null && others.every((other) => other.cargo3 === null)) say.push(t("You sometimes need a third row of seats.", "A veces necesitas una tercera fila de asientos."));
        const short = ahead("L", true);
        if (short >= 3) say.push(t(`Parking is tight where you live. It is ${Math.round(short)} in shorter than ${against}.`, `Aparcas en sitios justos. Mide ${units.cm(short)} cm menos que ${against}.`));
        if (!say.length) say.push(t("You prefer it after driving both. None of these figures puts it ahead.", "Lo prefieres después de probarlos. Ninguna de estas cifras lo pone por delante."));
        return say.slice(0, 4);
    });
}

const choose = (group) => `<div class="choose" style="--cars:${group.length}">${reasons(group).map((say, index) => `<div><h3>${whole(`${t("Choose the", "Elige el")} ${group[index].name} ${t("if", "si")}`)}</h3><ul>${say.map((text) => `<li>${whole(text)}</li>`).join("")}</ul></div>`).join("")}</div>`;

function bars(group) {
    const fuel = economyKey(group);
    const keys = METRICS.map((entry) => entry.key).filter((key) => (["mpg", "mpge", "range"].includes(key) ? key === fuel : true));
    const row = (key) => {
        const best = winners(key, group);
        const { seen = (value) => value, seenBetter } = metric(key);
        const top = Math.max(...group.map((car) => (car[key] ? seen(car[key]) : 0)));
        const low = (seenBetter || metric(key).better) === "low";
        return `<div class="bar"><h3>${metric(key).label}<small>${low ? t("Less is better", "Menos es mejor") : t("More is better", "Más es mejor")}</small></h3><ul>${group.map((car, index) => `<li${best.includes(index) ? ' class="is-best"' : ""}><span>${car.name}</span>${car[key] === null ? `<span class="bar__none">${t("Not listed", "Sin dato")}</span>` : `<div class="bar__track"><div class="bar__fill" style="--v:${(seen(car[key]) / top).toFixed(4)}"></div><b>${show(key, car)}</b></div>`}</li>`).join("")}</ul></div>`;
    };
    // Some cars have no economy figure at all: say so, and only speak of different units when there are two of them.
    const known = group.filter((car) => economy(car) !== NONE);
    const why = tests(group) ? t("Electric range<small>Different tests", "Autonomía eléctrica<small>Pruebas distintas") : economyKey(known) ? `${metric(economyKey(known)).label}<small>` : t("Economy<small>Different units", "Consumo<small>Unidades distintas");
    const mixed = known.length ? `<div class="bar"><h3>${why}</small></h3><ul>${group.map((car) => `<li><span>${car.name}</span>${known.includes(car) ? `<div class="bar__track"><b>${economy(car)}</b></div>` : `<span class="bar__none">${t("Not listed", "Sin dato")}</span>`}</li>`).join("")}</ul></div>` : "";
    // A figure nobody in the group has says nothing.
    const html = keys.filter((key) => group.some((car) => car[key] !== null)).map(row);
    if (!fuel) html.splice(5, 0, mixed);
    return `<div class="bars">${html.join("")}</div>`;
}

/* The garage: the space someone has against the real size of each car */
// In feet, or in meters on the Spanish pages. UNIT turns either into the inches of the data.
const GARAGE = es ? { length: 6, width: 3, height: 2.1 } : { length: 20, width: 10, height: 7 };
const UNIT = es ? 39.3701 : 12;
const LIMITS = es ? [1.5, 18] : [5, 60];
const SIDES = [["length", "L", t("Length", "Largo")], ["width", "W", t("Width", "Ancho")], ["height", "H", t("Height", "Alto")]];
function fit(car, garage) {
    if (!car.L) return { fits: null, say: t("We have no size for this car.", "No tenemos las medidas de este coche.") };
    const spare = SIDES.map(([side, key, label]) => ({ side, label: label.toLowerCase(), left: garage[side] * UNIT - car[key] }));
    const over = spare.filter((entry) => entry.left < 0);
    const amount = (value) => (es ? `${units.cm(Math.abs(value))} cm` : `${Math.abs(value).toFixed(0)} in`);
    if (es) return over.length ? { fits: false, say: `No cabe: se pasa ${list(over.map((entry) => `${amount(entry.left)} de ${entry.label}`))}.` } : { fits: true, say: `Cabe, y sobran ${amount(spare[0].left)} de largo, ${amount(spare[1].left)} de ancho y ${amount(spare[2].left)} de alto.` };
    if (over.length) return { fits: false, say: `Does not fit. ${over.map((entry) => `${amount(entry.left)} too ${{ length: "long", width: "wide", height: "tall" }[entry.side]}`).join(", ")}.` };
    return { fits: true, say: `Fits, with ${amount(spare[0].left)} left in length, ${amount(spare[1].left)} in width and ${amount(spare[2].left)} in height.` };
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
    const picture = car.turn && !car.front
        ? `<img class="park__car" src="${cutOf(car, "s")}" width="960" height="540" alt="" loading="lazy" decoding="async" style="left:${part(edge + nose + length / 2 - SIDE.wide / 2, wide)};bottom:${part(edge - SIDE.floor, tall)};width:${part(SIDE.wide, wide)}">`
        : `<i class="park__box" style="left:${part(edge + nose, wide)};bottom:${part(edge, tall)};width:${part(length, wide)};height:${part(meters(car.H), tall)}"></i>`;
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
    const rows = [[t("Version", "Versión"), "version"], [t("Engine", "Motor"), "engine"], [t("Transmission", "Cambio"), "gearbox"], [t("Driver assistance", "Ayudas a la conducción"), "assist"], [t("Warranty", "Garantía"), "warranty"], [t("Tank or battery", "Depósito o batería"), "tank"]];
    const cell = (value) => (!value || value === "N/A" ? t("Not listed", "Sin dato") : value);
    const extra = [[t("Cargo", "Maletero"), cargoText], [t("Size", "Medidas"), sizeText]];
    return `<div class="table-box"><table class="table detail-table" style="--cars:${group.length}"><thead><tr><th scope="col"><span class="sr">${t("Detail", "Detalle")}</span></th>${group.map((car) => `<th scope="col"><a href="${carUrl(car)}">${car.name}</a></th>`).join("")}</tr></thead><tbody>${rows.map(([label, key]) => `<tr><th scope="row">${label}</th>${group.map((car) => `<td data-label="${car.name}">${cell(car[key])}</td>`).join("")}</tr>`).join("")}${extra.map(([label, text]) => `<tr><th scope="row">${label}</th>${group.map((car) => `<td data-label="${car.name}">${text(car)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
const sizeText = (car) => (!car.L ? t("Not listed", "Sin dato") : es ? `${inches(car.L)} de largo, ${inches(car.W)} de ancho, ${inches(car.H)} de alto` : `${inches(car.L)} long, ${inches(car.W)} wide, ${inches(car.H)} high`);
const liters = (value) => `${number(units.liters(value))} litros`;
const cargoText = (car) => (car.cargo === null ? t("Not listed", "Sin dato") : es ? (car.cargo3 !== null ? `${liters(car.cargo)} con la tercera fila plegada, ${liters(car.cargo3)} con todas las plazas en uso` : `${liters(car.cargo)}${car.bed ? " en la caja" : ""}`) : car.cargo3 !== null ? `${car.cargo} cu ft with the third row folded, ${car.cargo3} cu ft with every seat up` : `${car.cargo} cu ft${car.bed ? " in the bed" : ""}`);

// Everything under the photos.
const results = (group, garage = GARAGE) => `<section class="section" id="which"><div class="wrap"><div class="section__head"><h2>${t("Which one is for you", "Cuál es para ti")}</h2><div class="said">${sentences(group).map((text) => `<p>${whole(text)}</p>`).join("")}</div></div>${choose(group)}</div></section>
<section class="section" id="figures"><div class="wrap"><div class="section__head section__head--split"><h2>${t("Figure by figure", "Cifra a cifra")}</h2><p class="lead">${t("The better figure is in green. When there is no green, they are level or cannot be ranked.", "La mejor cifra va en verde. Si no hay verde, están empatados o no se pueden comparar.")}</p></div>${bars(group)}</div></section>
<section class="section" id="fits"><div class="wrap"><div class="section__head section__head--split"><h2>${t("Will it fit in your garage?", "¿Cabe en tu garaje?")}</h2><p class="lead">${t("Measure yours from wall to wall and up to the open door. Widths do not count the mirrors, and you still need room to get out.", "Mide el tuyo de pared a pared y hasta la puerta abierta. El ancho no cuenta los retrovisores, y necesitas sitio para salir.")}</p></div><div class="panel">${garageForm(garage)}<div data-sizes aria-live="polite">${sizes(group, garage)}</div></div></div></section>
<section class="section" id="details"><div class="wrap"><div class="section__head"><h2>${t("Everything else", "Todo lo demás")}</h2></div>${details(group)}<p class="note" style="margin-top:1.25rem">${t("Figures are a guide and include past models. Cargo is with the rear seats up and any third row folded. They change with year, market and trim, so confirm them with the manufacturer or dealer. Each car's page lists where its figures come from.", "Las cifras son orientativas e incluyen modelos de otros años. El maletero se mide con los asientos traseros puestos y la tercera fila plegada. Cambian con el año, el país y el acabado: confírmalas con la marca. La página de cada coche enlaza de dónde salen.")}</p></div></section>`;

export { dollars, whole, sentences, reasons, choose, bars, fit, sizes, garageForm, GARAGE, LIMITS, details, sizeText, cargoText, results };
