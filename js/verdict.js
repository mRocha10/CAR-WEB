// What a comparison says in words, bars, sizes and details. Pure text: the build uses it for the finished pages and the comparison tool for every change.
import { METRICS, metric, winners, headline, show, economy, economyKey } from "./specs.js";
import { inches } from "./slot.js";
import { carUrl } from "./photo.js";

const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);
const dollars = (value) => `$${Math.round(value).toLocaleString("en-US")}`;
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
    const count = ["none", "one", "two", "three", "four"];
    const both = (key) => group.filter((car) => car[key] !== null).length > 1;
    const measured = list([both("price") && "price", both("sec") && "pace", fuel && "economy", both("cargo") && "space"].filter(Boolean));
    const wins = lead.wins[lead.index];
    say.push(lead.index === null
        ? `On ${measured}, they come out level.`
        : `On ${measured}, the <b>${group[lead.index].name}</b> leads on ${wins === lead.total ? `all ${count[wins]}` : `${count[wins]} of the ${count[lead.total]}`}.`);
    if (tests(group)) say.push(`Their ranges come from different tests (${list(tests(group))}), so we do not pick a winner there.`);
    else if (!fuel && group.filter((car) => economy(car) !== "n/a").length > 1) say.push("Their economy is measured in different units, so we do not pick a winner there.");
    return say;
}

// Why someone would pick this car over the others in the group. Only what the figures show.
function reasons(group) {
    const fuel = economyKey(group);
    return group.map((car) => {
        const others = group.filter((other) => other !== car);
        const against = others.length > 1 ? "the next one" : `the ${others[0].name}`;
        // How far this car is ahead of the nearest of the others, or null when it is not ahead of all of them.
        const ahead = (key, low) => {
            const rivals = others.map((other) => other[key]).filter((value) => value !== null && value !== undefined);
            if (car[key] === null || car[key] === undefined || !rivals.length) return null;
            const gap = low ? Math.min(...rivals) - car[key] : car[key] - Math.max(...rivals);
            return gap > 0 ? gap : null;
        };
        const say = [];
        const price = ahead("price", true);
        if (price) say.push(`You want to spend less. It starts ${dollars(price)} below ${against}.`);
        const sec = ahead("sec", true);
        if (sec >= 0.3) say.push(`Pace matters to you. It reaches 60 mph in ${show("sec", car)}, ${sec.toFixed(1)} s sooner than ${against}.`);
        const power = ahead("hp", false);
        if (power >= 10 && !(sec >= 0.3)) say.push(`You want more power. It has ${show("hp", car)}, ${Math.round(power)} more than ${against}.`);
        const thrift = fuel && ahead(fuel, false);
        if (thrift >= 1) say.push(fuel === "range" ? `You drive far between charges. It goes ${show("range", car)}, ${Math.round(thrift)} mi more than ${against}.` : `You want fewer stops for fuel. It averages ${show(fuel, car)}, ${Math.round(thrift)} more than ${against}.`);
        if (car.ev && others.every((other) => !other.ev)) say.push("You can charge at home. It uses no gas.");
        if (!car.ev && others.every((other) => other.ev)) say.push("You have nowhere to charge at home or at work.");
        const cargo = ahead("cargo", false);
        if (cargo >= 1) say.push(`You carry more. It holds ${show("cargo", car)}, ${Math.round(cargo * 10) / 10} more than ${against}.`);
        if (car.cargo3 !== null && others.every((other) => other.cargo3 === null)) say.push("You sometimes need a third row of seats.");
        const short = ahead("L", true);
        if (short >= 3) say.push(`Parking is tight where you live. It is ${Math.round(short)} in shorter than ${against}.`);
        if (!say.length) say.push("You prefer it after driving both. None of these figures puts it ahead.");
        return say.slice(0, 4);
    });
}

const choose = (group) => `<div class="choose" style="--cars:${group.length}">${reasons(group).map((say, index) => `<div><h3>${whole(`Choose the ${group[index].name} if`)}</h3><ul>${say.map((text) => `<li>${whole(text)}</li>`).join("")}</ul></div>`).join("")}</div>`;

function bars(group) {
    const fuel = economyKey(group);
    const keys = METRICS.map((entry) => entry.key).filter((key) => (["mpg", "mpge", "range"].includes(key) ? key === fuel : true));
    const row = (key) => {
        const best = winners(key, group);
        const top = Math.max(...group.map((car) => car[key] || 0));
        const low = metric(key).better === "low";
        return `<div class="bar"><h3>${metric(key).label}<small>${low ? "Less is better" : "More is better"}</small></h3><ul>${group.map((car, index) => `<li${best.includes(index) ? ' class="is-best"' : ""}><span>${car.name}</span>${car[key] === null ? '<span class="bar__none">Not listed</span>' : `<div class="bar__track"><div class="bar__fill" style="--v:${(car[key] / top).toFixed(4)}"></div><b>${show(key, car)}</b></div>`}</li>`).join("")}</ul></div>`;
    };
    const mixed = `<div class="bar"><h3>${tests(group) ? "Electric range<small>Different tests" : "Economy<small>Different units"}</small></h3><ul>${group.map((car) => `<li><span>${car.name}</span><div class="bar__track"><b>${economy(car)}</b></div></li>`).join("")}</ul></div>`;
    // A figure nobody in the group has says nothing.
    const html = keys.filter((key) => group.some((car) => car[key] !== null)).map(row);
    if (!fuel) html.splice(5, 0, mixed);
    return `<div class="bars">${html.join("")}</div>`;
}

/* The garage: the space someone has against the real size of each car */
const GARAGE = { length: 20, width: 10, height: 7 };
const SIDES = [["length", "L", "Length"], ["width", "W", "Width"], ["height", "H", "Height"]];
function fit(car, garage) {
    if (!car.L) return { fits: null, say: "We have no size for this car." };
    const spare = SIDES.map(([side, key, label]) => ({ side, label: label.toLowerCase(), left: garage[side] * 12 - car[key] }));
    const over = spare.filter((entry) => entry.left < 0);
    const amount = (value) => `${Math.abs(value).toFixed(0)} in`;
    if (over.length) return { fits: false, say: `Does not fit. ${over.map((entry) => `${amount(entry.left)} too ${{ length: "long", width: "wide", height: "tall" }[entry.side]}`).join(", ")}.` };
    return { fits: true, say: `Fits, with ${amount(spare[0].left)} left in length, ${amount(spare[1].left)} in width and ${amount(spare[2].left)} in height.` };
}
function sizes(group, garage) {
    return `<div class="sizes">${SIDES.map(([side, key, label]) => {
        const room = garage[side] * 12;
        const top = Math.max(room, ...group.map((car) => car[key] || 0));
        return `<div class="size" style="--room:${(room / top).toFixed(4)}"><h3>${label}</h3><ul>${group.map((car) => `<li${car[key] > room ? ' class="is-over"' : ""}><span>${car.name}</span><i style="--v:${((car[key] || 0) / top).toFixed(4)}"></i><b>${car[key] ? inches(car[key]) : "Not listed"}</b></li>`).join("")}</ul><p>Your garage: ${garage[side]} ft</p></div>`;
    }).join("")}</div><ul class="fits" style="--cars:${group.length}">${group.map((car) => `<li><b>${car.name}</b>${fit(car, garage).say}</li>`).join("")}</ul>`;
}
const garageForm = (garage = GARAGE) => `<form class="garage-form" data-garage>${SIDES.map(([side, , label]) => `<div class="field"><label for="garage-${side}">${label}, in feet</label><input id="garage-${side}" name="${side}" type="number" inputmode="decimal" min="5" max="60" step="0.5" value="${garage[side]}"></div>`).join("")}</form>`;

function details(group) {
    const rows = [["Version", "version"], ["Engine", "engine"], ["Transmission", "gearbox"], ["Driver assistance", "assist"], ["Warranty", "warranty"], ["Tank or battery", "tank"]];
    const cell = (value) => (!value || value === "N/A" ? "Not listed" : value);
    const extra = [["Cargo", cargoText], ["Size", sizeText]];
    return `<div class="table-box"><table class="table detail-table" style="--cars:${group.length}"><thead><tr><th scope="col"><span class="sr">Detail</span></th>${group.map((car) => `<th scope="col"><a href="${carUrl(car)}">${car.name}</a></th>`).join("")}</tr></thead><tbody>${rows.map(([label, key]) => `<tr><th scope="row">${label}</th>${group.map((car) => `<td data-label="${car.name}">${cell(car[key])}</td>`).join("")}</tr>`).join("")}${extra.map(([label, text]) => `<tr><th scope="row">${label}</th>${group.map((car) => `<td data-label="${car.name}">${text(car)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
const sizeText = (car) => (car.L ? `${inches(car.L)} long, ${inches(car.W)} wide, ${inches(car.H)} high` : "Not listed");
const cargoText = (car) => (car.cargo === null ? "Not listed" : car.cargo3 !== null ? `${car.cargo} cu ft with the third row folded, ${car.cargo3} cu ft with every seat up` : `${car.cargo} cu ft${car.bed ? " in the bed" : ""}`);

// Everything under the photos.
const results = (group, garage = GARAGE) => `<section class="section"><div class="wrap"><div class="section__head"><h2>Which one is for you</h2><div class="said">${sentences(group).map((text) => `<p>${whole(text)}</p>`).join("")}</div></div>${choose(group)}</div></section>
<section class="section surface"><div class="wrap"><div class="section__head section__head--split"><h2>Figure by figure</h2><p class="lead">The better figure is in yellow. When there is no yellow, they are level or cannot be ranked.</p></div>${bars(group)}</div></section>
<section class="section dark"><div class="wrap"><div class="section__head section__head--split"><h2>Will it fit in your garage?</h2><p class="lead">Measure yours from wall to wall and up to the open door. Widths do not count the mirrors, and you still need room to get out.</p></div>${garageForm(garage)}<div data-sizes aria-live="polite">${sizes(group, garage)}</div></div></section>
<section class="section"><div class="wrap"><div class="section__head"><h2>Everything else</h2></div>${details(group)}<p class="note" style="margin-top:1.25rem">Figures are a guide and include past models. Cargo is with the rear seats up and any third row folded. They change with year, market and trim, so confirm them with the manufacturer or dealer. Each car's page lists where its figures come from.</p></div></section>`;

export { list, dollars, whole, sentences, reasons, choose, bars, fit, sizes, garageForm, GARAGE, details, sizeText, cargoText, results };
