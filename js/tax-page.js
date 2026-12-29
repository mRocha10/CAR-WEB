// The tax calculator: brand, model, version, date and region. The rules are in js/tax.js, and the prices of each brand are asked for when someone chooses it. The address keeps what is chosen, so a car page can link straight to its own.
import { $, $$, load } from "./site.js";
import { YEAR, REGIONS, DROP, CAMPER_DROP, age, bikePrice, official, tax, money, percent, everywhere, print } from "./tax.js";
import { flow, appear, calm } from "./flow.js";
import { es, t, number, euros } from "./lang.js";

const form = $("[data-tax]");
const { brand, model, year, month, region, paid, power, size, fuel, force, find, hired } = form.elements;
const out = $("[data-out]");
const pick = $("[data-pick]");
const pickOne = $("[data-pick-one]");
const pickAll = $("[data-pick-all]");
const pickList = $("[data-pick-list]");
const labels = $("[data-label]");
const every = $("[data-every]");
const everyLead = $("[data-every-lead]");

const FUEL = { G: t("gasoline", "gasolina"), D: t("diesel", "diésel"), Elc: t("electric", "eléctrico"), H: t("hydrogen", "hidrógeno"), PHEV: t("plug-in hybrid", "híbrido enchufable"), GyE: t("hybrid", "híbrido"), DyE: t("diesel hybrid", "híbrido diésel"), S: t("LPG or gas", "gasolina y gas"), SyE: t("LPG hybrid", "híbrido a gas"), M: t("ethanol", "etanol") };
const HYBRIDS = ["GyE", "DyE", "SyE", "PHEV"];
const SHOWN = 6;
const OPEN = { Todos: t("All", "Todos"), Otros: t("Others", "Otros") }; // what the table does not name
const option = (value, label) => `<option value="${value}">${label}</option>`;
const clean = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const monthName = (value) => new Intl.DateTimeFormat(t("en", "es"), { month: "long" }).format(new Date(2027, value - 1, 15));

// The table is for what is bought in its year. Before it starts, the sum is made for its first day.
const today = new Date();
const early = today.getFullYear() < YEAR;
const now = early ? { year: YEAR, month: 1 } : { year: today.getFullYear(), month: today.getMonth() + 1 };

let kind = "car";
let versions = []; // those of the model chosen
let chosen = null;
let whole = false; // the list with every version, not just the first ones
let touched = false; // someone has said which label it has

const files = {};
const get = (file) => (files[file] ||= load(`/data/values/${file}.json`).catch((error) => { delete files[file]; throw error; }));

/* ---------- The prices of the order that do not fit ---------- */

const ODD = new Set(form.dataset.odd.split(" "));
const isOdd = (version) => kind === "car" && ODD.has(`${brand.value}:${print(version)}`);
// The other versions with an engine like its own, sold in its years: between which prices they are. Only said when its price is clearly out of there.
function odd(version) {
    if (!isOdd(version)) return "";
    const [, first, last, cc, fuel, cv, , fresh] = version;
    const like = versions.filter((other) => other !== version && !isOdd(other) && other[4] === fuel && Math.abs(other[3] - cc) < 60 && Math.abs(other[5] - cv) <= Math.max(6, cv * 0.05) && other[1] <= (last || YEAR) + 2 && (other[2] || YEAR) >= first - 2).map((other) => other[7]);
    const [low, high] = [Math.min(...like), Math.max(...like)];
    const rest = like.length && (low > fresh * 1.2 || high < fresh / 1.2)
        ? low === high ? t(`and the one with an engine like it, ${euros(low)}`, `y la que tiene un motor como el suyo, ${euros(low)}`) : t(`and the ones with an engine like it, from ${euros(low)} to ${euros(high)}`, `y las que tienen un motor como el suyo, de ${es ? number(low) : euros(low)} a ${euros(high)}`)
        : t("far from the rest of the model", "muy lejos del resto del modelo");
    return `<p class="tax__odd"><b>${t("This price does not fit the others.", "Este precio no cuadra con los demás.")}</b> ${t(`New, this version is down as ${euros(fresh)}, ${rest}. That is how the official table has it, and it may be a mistake. Ask the tax office of the region before you pay.`, `De nueva, esta versión sale a ${euros(fresh)}, ${rest}. Así viene en la tabla oficial, y puede ser una errata. Pregunta en la oficina tributaria de la comunidad antes de pagar.`)}</p>`;
}

/* ---------- What is chosen ---------- */

const when = () => (year.value ? { year: Number(year.value), month: Number(month.value) || 12 } : null);
const home = () => REGIONS.find((entry) => entry.id === region.value);
const bikeSize = () => { const value = Number(size.value); return value > 0 ? value : 0; };

function vehicleOf(version, over) {
    const common = { kind, over, hired: hired.checked, paid: Number(paid.value) || 0 };
    if (kind === "bike") {
        const electric = power.value === "kw";
        const own = { ...common, cc: electric ? 0 : bikeSize(), kw: electric ? bikeSize() : 0, fiscal: 0, electric, hybrid: false, label: electric ? "0" : "" };
        return { ...own, fresh: bikePrice(own) };
    }
    const [, , , cc, fuel, , fiscal, fresh] = version;
    const electric = fuel === "Elc" || fuel === "H";
    const asked = new FormData(form).get("label");
    return { ...common, fresh, cc, kw: 0, fiscal: Math.abs(fiscal), counted: fiscal < 0, unknown: !fiscal, electric, hybrid: HYBRIDS.includes(fuel), fuel, label: electric ? "0" : asksLabel(version) ? (asked === "no" ? "" : asked) : "" };
}
// The label of the DGT only changes the tax in some regions, and only a hybrid or a gas car can have a good one without being electric.
const asksLabel = (version) => { const place = home(); return kind !== "bike" && place && place.zero !== undefined && version && (HYBRIDS.includes(version[4]) || version[4] === "S"); };

/* ---------- The lists ---------- */

const loosen = () => { fuel.value = force.value = find.value = ""; };

async function brands() {
    const index = await get("index");
    brand.innerHTML = option("", t("Choose", "Elige")) + index[kind === "camper" ? "campers" : "cars"].map(([slug, name]) => option(slug, clean(name))).join("");
}
async function models() {
    versions = []; chosen = null; whole = false; loosen();
    if (!brand.value) { model.innerHTML = option("", t("Model", "Modelo")); model.disabled = true; return; }
    const data = await get(`${kind}s/${brand.value}`);
    const names = Object.keys(data);
    model.innerHTML = (names.length > 1 ? option("", t("Choose", "Elige")) : "") + names.map((name) => option(clean(name), clean(OPEN[name] || name))).join("");
    model.disabled = false;
    if (names.length === 1) await pickModel();
}
async function pickModel() {
    chosen = null; whole = false; loosen();
    versions = model.value ? (await get(`${kind}s/${brand.value}`))[model.value] || [] : [];
    if (versions.length === 1) [chosen] = versions;
}

// On sale in the year it was registered, or the one before: some are registered from stock.
const sold = (version) => !year.value || ((!version[1] || version[1] <= Number(year.value)) && (!version[2] || version[2] >= Number(year.value) - 1));
const about = (version) => [version[5] ? `${number(version[5])} ${t("hp", "CV")}` : "", version[3] ? `${number(version[3])} cc` : "", FUEL[version[4]] || "", version[1] ? `${version[1]}-${version[2] || t("today", "hoy")}` : ""].filter(Boolean).map((part) => `<span>${part}</span>`).join(" · ");
const matches = (version, words) => { const text = plain(`${version[0]} ${version[5]} ${version[5]}cv ${version[5]}hp ${version[3]}cc ${FUEL[version[4]] || ""} ${/\b(aut|dsg|tiptronic|s.?tronic|cvt|edc|eat\d|dct|multitronic|dkg|steptronic)\b/i.test(version[0]) ? t("automatic", "automatico") : ""}`); return words.every((word) => text.includes(word)); };
function candidates() {
    const own = versions.filter(sold);
    return { list: own.length ? own : versions, others: own.length ? versions.length - own.length : 0, none: !own.length && Boolean(year.value) };
}
// The list is long for some models. Fuel and power are in the papers, and leave it in a few.
function narrowed() {
    const words = plain(find.value).split(/\s+/).filter(Boolean);
    return candidates().list.filter((version) => (!fuel.value || version[4] === fuel.value) && (!force.value || String(version[5]) === force.value) && matches(version, words));
}
function filters(list) {
    const fill = (select, first, values, name) => { const had = select.value; select.innerHTML = option("", first) + values.map((value) => option(value, name(value))).join(""); select.value = values.map(String).includes(had) ? had : ""; select.disabled = values.length < 2; };
    fill(fuel, t("Any fuel", "Combustible"), [...new Set(list.map((version) => version[4]))].filter(Boolean), (value) => { const name = FUEL[value] || value; return name[0].toUpperCase() + name.slice(1); });
    fill(force, t("Any power", "Potencia"), [...new Set(list.filter((version) => !fuel.value || version[4] === fuel.value).map((version) => version[5]))].filter(Boolean).sort((a, b) => a - b), (value) => t(`${value} hp (${Math.round(value * 0.7355)} kW)`, `${value} CV (${Math.round(value * 0.7355)} kW)`));
}
const row = (version) => `<li data-print="${print(version)}"><label><input type="radio" name="version" value="${versions.indexOf(version)}"><span><b>${clean(version[0])}</b><small>${about(version)}</small></span><em>${euros(version[7])}</em></label></li>`;

function drawPick() {
    pick.hidden = kind === "bike" || !versions.length;
    if (pick.hidden) return;
    pickOne.hidden = !chosen;
    pickAll.hidden = Boolean(chosen);
    if (chosen) {
        pickOne.innerHTML = `<span><b>${clean(chosen[0])}</b><small>${about(chosen)}</small></span>${versions.length > 1 ? `<button class="btn btn--line" type="button" data-again>${t("Change", "Cambiar")}</button>` : ""}`;
        return;
    }
    const { list, others, none } = candidates();
    filters(list);
    const found = narrowed();
    const shown = whole ? found : found.slice(0, SHOWN);
    $("[data-pick-find]").hidden = list.length <= SHOWN;
    $("[data-pick-count]").textContent = none ? t(`None on sale in ${year.value}: these are the others.`, `Ninguna estaba a la venta en ${year.value}: estas son las demás.`)
        : !found.length ? t("None like that. Take something off.", "Ninguna así. Quita algo.")
        : `${found.length === 1 ? t("1 version", "1 versión") : t(`${number(found.length)} versions`, `${number(found.length)} versiones`)}${year.value ? t(` on sale in ${year.value}`, ` a la venta en ${year.value}`) : ""}. ${t("On the right, its price new for the tax office.", "A la derecha, su valor de nuevo para Hacienda.")}`;
    flow(() => $$("li", pickList), () => { pickList.innerHTML = shown.map(row).join(""); }, { key: (node) => node.dataset.print, time: 320 });
    $("[data-pick-more]").innerHTML = `${found.length > shown.length ? `<button class="btn btn--line" type="button" data-whole>${t(`See all ${number(found.length)}`, `Ver las ${number(found.length)}`)}</button>` : ""}${others && !none ? `<span>${t(`${number(others)} more were not on sale that year.`, `Otras ${number(others)} no estaban a la venta ese año.`)}</span>` : ""}`;
}
function drawLabel() {
    const ask = asksLabel(chosen);
    if (ask && !touched) form.elements.label.value = chosen[4] === "PHEV" ? "0" : "eco";
    labels.hidden = !ask;
}
function drawKind() {
    $$("[data-kind]").forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.kind === kind)));
    $$("[data-for]", form).forEach((node) => { if (node !== pick) node.hidden = !node.dataset.for.split(" ").includes(kind); });
    $$("[data-size]", form).forEach((node) => { node.hidden = node.dataset.size !== power.value; });
}

/* ---------- The sum ---------- */

const line = (name, value, note = "") => `<div><dt>${name}${note ? `<small>${note}</small>` : ""}</dt><dd>${value}</dd></div>`;
const years = (over) => (over ? (over === 1 ? t("1 year old", "1 año cumplido") : t(`${over} years old`, `${over} años cumplidos`)) : t("in its first year", "en su primer año"));
const missing = () => {
    const list = [];
    if (kind === "bike") { if (!bikeSize()) list.push(power.value === "kw" ? t("the power", "la potencia") : t("the engine size", "la cilindrada")); } else if (!brand.value) list.push(t("the brand", "la marca")); else if (!model.value) list.push(t("the model", "el modelo"));
    if (!year.value) list.push(t("the year of registration", "el año de matriculación"));
    if (!region.value) list.push(t("your region", "tu comunidad"));
    return list;
};
const listed = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} ${t("and", "y")} ${words[words.length - 1]}`);

// The next drop of the value, if it comes within the year of this table.
function drop(vehicle, place, from, gone) {
    if (!month.value || gone.months < 0) return "";
    const table = kind === "camper" ? CAMPER_DROP : DROP;
    if (vehicle.over >= table.length - 1) return "";
    const next = { ...vehicle, over: vehicle.over + 1 };
    const turn = from.year + vehicle.over + 1;
    if (turn !== YEAR || now.year !== YEAR) return "";
    const less = place && place.main !== null ? tax(place, vehicle).due - tax(place, next).due : 0;
    if (less < 1 && place && place.main !== null) return "";
    const what = less >= 1 ? t(`you would pay ${money(tax(place, next).due)}, ${money(less)} less`, `pagarías ${money(tax(place, next).due)}, ${money(less)} menos`) : t(`its value goes down to ${euros(official(next).value)}`, `su valor baja a ${euros(official(next).value)}`);
    return `<p class="tax__tip">${gone.soon ? t(`It turns ${vehicle.over + 1} this month. From the day after, ${what}.`, `Este mes cumple ${vehicle.over + 1} ${vehicle.over ? "años" : "año"}. Desde el día siguiente, ${what}.`) : t(`In ${monthName(from.month)} it turns ${vehicle.over + 1}. From the day after, ${what}.`, `En ${monthName(from.month)} cumple ${vehicle.over + 1} ${vehicle.over ? "años" : "año"}. Desde el día siguiente, ${what}.`)}</p>`;
}
const links = (place) => [place.law, ...(place.more || [])].map(([name, href]) => `<a href="${href}">${name}</a>`).join(" · ");

function sum() {
    const from = when();
    const place = home();
    const ready = from && (kind === "bike" ? bikeSize() : versions.length);
    if (!ready) return { html: waiting(), key: "wait" };
    const gone = age(from, now);
    if (kind !== "bike" && !chosen) return range(place, gone);
    const vehicle = vehicleOf(chosen, gone.over);
    const { left, value, base, rule, due } = place ? tax(place, vehicle) : { ...official(vehicle), base: 0, rule: null, due: null };
    const name = kind === "bike" ? t(`A motorcycle of ${number(bikeSize())} ${power.value}`, `Una moto de ${number(bikeSize())} ${power.value === "kw" ? "kW" : "cc"}`) : `${brand.selectedOptions[0].text}${OPEN[model.value] ? "" : ` ${model.value}`}`;
    const strong = rule && rule.fee === undefined && vehicle.kind === "car" && ["andalucia", "asturias", "baleares", "castilla-y-leon"].includes(place.id);
    // Where the fiscal horsepower decides, how many it has.
    const counted = vehicle.counted ? t(" (worked out by us)", " (calculados por nosotros)") : "";
    const why = !rule ? "" : !strong || !vehicle.fiscal || (rule.rate !== 8 && rule.rate !== place.main) ? rule.why
        : rule.rate === 8 ? t(`It has ${number(vehicle.fiscal, 1)} fiscal horsepower${counted}: over 15.`, `Tiene ${number(vehicle.fiscal, 1)} caballos fiscales${counted}: más de 15.`)
        : `${rule.why} ${t(`It has ${number(vehicle.fiscal, 1)} fiscal horsepower${counted}.`, `Tiene ${number(vehicle.fiscal, 1)} caballos fiscales${counted}.`)}`;
    const head = due === null
        ? `<p class="tax__name">${t("Official value", "Valor de Hacienda")}</p><p class="tax__sum">${money(value)}</p>${place ? `<p>${place.line}</p>` : `<p>${t("Choose your region to see the tax.", "Elige tu comunidad para ver el impuesto.")}</p>`}`
        : `<p class="tax__name">${t(`Tax in ${place.name}`, `Impuesto en ${place.name}`)}</p><p class="tax__sum">${place.foral ? `<small>${t("about", "unos")}</small> ` : ""}${money(due)}</p><p>${rule.fee === undefined ? (rule.rate ? t(`${percent(rule.rate)} of ${money(base)}.`, `El ${percent(rule.rate)} de ${money(base)}.`) : t("You pay nothing.", "No pagas nada.")) : t("A fixed amount.", "Cuota fija.")} ${rule.free ? t("You do not have to file the form either.", "Tampoco tienes que presentar el impreso.") : ""}</p>`;
    const paper = `<dl class="tax__lines">
${line(t("Price new, in the table", "Valor de nuevo, en la tabla"), euros(vehicle.fresh))}
${line(t("What counts for its age", "Lo que cuenta por su edad"), percent(left), years(gone.over))}
${vehicle.hired ? line(t("Taxi, driving school or rental", "Taxi, autoescuela o alquiler"), percent(70)) : ""}
${line(t(`Official value ${YEAR}`, `Valor de Hacienda ${YEAR}`), money(value))}
${vehicle.paid ? line(t("What you pay", "Lo que pagas"), euros(vehicle.paid), vehicle.paid > value ? t("It is higher, so this one counts.", "Es más alto: cuenta este.") : t("It is lower, so the official value counts.", "Es más bajo: cuenta el de Hacienda.")) : ""}
${rule ? line(rule.fee === undefined ? t("Rate", "Tipo") : t("Fixed amount", "Cuota fija"), rule.fee === undefined ? percent(rule.rate) : money(rule.fee), why) : ""}</dl>`;
    const notes = [
        rule?.note,
        strong && vehicle.unknown ? t("The table does not say how many fiscal horsepower it has. Look at its technical papers: above 15, the rate is 8%.", "La tabla no dice cuántos caballos fiscales tiene. Míralo en su ficha técnica: con más de 15, el tipo es del 8 %.") : "",
        place?.id === "navarra" && !rule.free ? t("Navarre has its own table of values, and this sum uses the national one. For the exact figure, look it up on its page.", "Navarra tiene su propia tabla de valores y esta cuenta usa la estatal. Para la cifra exacta, míralo en su web.") : "",
        !month.value && from.year > YEAR - 14 ? t("Without the month we count December, the most expensive case.", "Sin el mes contamos diciembre, el caso más caro.") : "",
        early ? t(`This is for a purchase from January 1, ${YEAR}. If you sign before, the ${YEAR - 1} table is the one that counts.`, `Es para una compra desde el 1 de enero de ${YEAR}. Si firmas antes, vale la tabla de ${YEAR - 1}.`) : now.year > YEAR ? t(`These are the values for ${YEAR}. There is a newer table: check it before you pay.`, `Estos son los valores de ${YEAR}. Hay una tabla más nueva: compruébala antes de pagar.`) : ""
    ].filter(Boolean);
    const foot = place ? `<p class="tax__law">${place.term && !rule?.free ? `${place.own === false ? t(`You have ${place.term}, the national term, because the law of the region sets none of its own.`, `Tienes ${place.term}, el plazo estatal, porque la ley autonómica no fija otro.`) : t(`You have ${place.term} to pay.`, `Tienes ${place.term} para pagar.`)} ` : ""}${links(place)}</p>` : "";
    const lead = `${name}, ${years(gone.over)}. ${vehicle.paid > value ? t(`What counts is what you pay: ${euros(vehicle.paid)}.`, `Cuenta lo que pagas: ${euros(vehicle.paid)}.`) : t(`For the tax office it is worth ${euros(value)}.`, `Para Hacienda vale ${euros(value)}.`)}`;
    return { html: `${head}${kind === "car" ? odd(chosen) : ""}${paper}${drop(vehicle, place, from, gone)}${notes.map((note) => `<p class="note">${note}</p>`).join("")}${foot}`, key: "sum", vehicle, lead, over: gone.over };
}
const waiting = () => { const list = missing(); return `<p class="tax__wait">${list.length ? t(`Still to say: ${listed(list)}.`, `${list.length === 1 ? "Falta" : "Faltan"} ${listed(list)}.`) : t("Choose the version.", "Elige la versión.")}</p>`; };
// Before the version is known: between which figures it will be.
function range(place, gone) {
    const those = narrowed();
    const list = (those.length ? those : candidates().list).map((version) => { const vehicle = vehicleOf(version, gone.over); return place && place.main !== null ? tax(place, vehicle).due : official(vehicle).value; });
    const [low, high] = [Math.min(...list), Math.max(...list)];
    const isTax = place && place.main !== null;
    return { html: `<p class="tax__name">${isTax ? t(`Tax in ${place.name}`, `Impuesto en ${place.name}`) : t("Official value", "Valor de Hacienda")}</p><p class="tax__sum tax__sum--range">${low === high ? euros(low) : es ? `De ${number(Math.round(low))} a ${euros(high)}` : `${euros(low)} to ${euros(high)}`}</p><p>${low === high ? t("The same in every version. Choose yours to see the sum.", "Sale lo mismo en todas las versiones. Elige la tuya para ver la cuenta.") : t("It depends on the version. Choose yours from the list.", "Depende de la versión. Elige la tuya en la lista.")}${place ? "" : ` ${t("With your region we work out the tax.", "Con tu comunidad sacamos el impuesto.")}`}</p>`, key: "range" };
}

let shown = "";
function draw() {
    drawKind(); drawPick(); drawLabel();
    const result = sum();
    if (result.html !== shown) {
        out.innerHTML = result.html;
        if (shown) appear(out, 220);
        shown = result.html;
    }
    out.dataset.state = result.key;
    if (result.vehicle) {
        everyLead.textContent = result.lead;
        flow(() => $$("li", every), () => { every.innerHTML = everywhere(result.vehicle, region.value); }, { key: (node) => $("span", node).textContent, time: 480 });
    }
    $$("[data-over]").forEach((node) => node.classList.toggle("is-here", kind !== "camper" && result.over !== undefined && Number(node.dataset.over) === Math.min(result.over, DROP.length - 1)));
}
function keep() {
    const query = new URLSearchParams([
        ["kind", kind === "car" ? "" : kind], ...(kind === "bike" ? [[power.value, size.value]] : [["brand", brand.value], ["model", model.value], ["v", chosen && versions.length > 1 ? print(chosen) : ""]]),
        ["year", year.value], ["month", month.value], ["region", region.value]
    ].filter(([, value]) => value)).toString();
    window.history.replaceState(window.history.state, "", window.location.pathname + (query ? `?${query}` : ""));
}
const trouble = () => { shown = ""; out.innerHTML = `<p class="tax__wait">${t("The table did not load. Check your connection and try again.", "La tabla no se ha cargado. Mira la conexión y prueba otra vez.")}</p>`; };

/* ---------- Start and changes ---------- */

const has = (list, value) => value && [...list.options].some((entry) => entry.value === value);
const asked = new URLSearchParams(window.location.search);
try {
    if (["bike", "camper"].includes(asked.get("kind"))) kind = asked.get("kind");
    if (asked.get("kw")) power.value = "kw";
    if (Number(asked.get("cc") || asked.get("kw")) > 0) size.value = asked.get("cc") || asked.get("kw");
    [[year, "year"], [month, "month"], [region, "region"]].forEach(([list, name]) => { if (has(list, asked.get(name))) list.value = asked.get(name); });
    await brands();
    if (kind !== "bike" && has(brand, asked.get("brand"))) {
        brand.value = asked.get("brand");
        await models();
        if (has(model, asked.get("model"))) { model.value = asked.get("model"); await pickModel(); }
        chosen = versions.find((version) => print(version) === asked.get("v")) || chosen;
    }
    draw();
} catch { trouble(); }

form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("change", async (event) => {
    const { target } = event;
    try {
        if (target === brand) await models();
        if (target === model) await pickModel();
        if (target === year && chosen && !sold(chosen) && versions.some(sold)) chosen = null;
        if (target === fuel || target === force) whole = false;
        if (target.name === "label") touched = true;
        if (target.name === "version") { chosen = versions[Number(target.value)]; touched = false; }
        draw();
        keep();
        if (target.name === "version") {
            appear(pickOne);
            $("[data-again]", pickOne)?.focus({ preventScroll: true });
            if (pick.getBoundingClientRect().top < 0) pick.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
        }
    } catch { trouble(); }
});
form.addEventListener("input", ({ target }) => {
    if (target === find) { whole = false; draw(); }
    if (target === paid || target === size) { draw(); keep(); }
});
form.addEventListener("click", ({ target }) => {
    if (target.closest("[data-whole]")) { whole = true; drawPick(); $(`li:nth-child(${SHOWN + 1}) input`, pickList)?.focus({ preventScroll: true }); }
    if (target.closest("[data-again]")) { chosen = null; draw(); keep(); ($("[data-pick-find]").hidden ? $("input", pickList) : fuel)?.focus({ preventScroll: true }); }
});
$$("[data-kind]").forEach((chip) => chip.addEventListener("click", async () => {
    if (chip.dataset.kind === kind) return;
    kind = chip.dataset.kind; brand.value = "";
    try { await brands(); await models(); draw(); keep(); } catch { trouble(); }
}));
