// Recall campaigns of the American safety agency (NHTSA), as data/recalls/<brand>.json keeps them. Shared by the build and the browser.
// Each one is [number, date, what it is about, model years, what happens, what it can cause, 1 when the car should not be driven].
// In English they carry the text of the agency. In Spanish, one sentence of ours (content/es/recalls.json, which the build puts in data/recalls/es/) and the link to the official text.
import { es, t } from "./lang.js";
import { icon } from "./icons.js";

const ABOUT = {
    airbag: t("Air bags", "Airbags"), belts: t("Seat belts", "Cinturones"), brakes: t("Brakes", "Frenos"), steering: t("Steering", "Dirección"), gearbox: t("Transmission and driveline", "Cambio y transmisión"),
    engine: t("Engine", "Motor"), fuel: t("Fuel system", "Sistema de combustible"), battery: t("High-voltage battery", "Batería de alto voltaje"), electric: t("Electrical system", "Sistema eléctrico"), lights: t("Lights", "Luces"), camera: t("Rear camera", "Cámara trasera"),
    assist: t("Driver assistance", "Ayudas a la conducción"), seats: t("Seats", "Asientos"), body: t("Body and doors", "Carrocería y puertas"), suspension: t("Suspension", "Suspensión"), wheels: t("Wheels and tires", "Ruedas y neumáticos"),
    view: t("Windows and wipers", "Cristales y limpiaparabrisas"), other: t("Labels and equipment", "Etiquetas y equipamiento")
};
const MONTHS = es ? ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"] : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (date) => { const [year, month, number] = date.split("-"); return es ? `${Number(number)} ${MONTHS[month - 1]} ${year}` : `${MONTHS[month - 1]} ${Number(number)}, ${year}`; };
// 2018, 2019, 2020 and 2022 are "2018 to 2020, 2022".
function years(list) {
    const runs = [];
    list.forEach((year) => { const last = runs.at(-1); if (last && year === last[1] + 1) last[1] = year; else runs.push([year, year]); });
    return runs.map(([from, to]) => (from === to ? from : to === from + 1 ? `${from}, ${to}` : t(`${from} to ${to}`, `${from} a ${to}`))).join(", ");
}
const safe = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const official = (number) => `https://www.nhtsa.gov/recalls?nhtsaId=${number}`;
const recall = ([number, date, about, list, what, risk, park]) => {
    const when = `${list.length > 1 ? t("Model years", "Años de modelo") : t("Model year", "Año de modelo")} ${years(list)}`;
    const head = es ? `<b>${safe(what)}</b><small>${ABOUT[about]}. ${when}</small>` : `<b>${ABOUT[about]}</b><small>${when}</small>`;
    const text = es ? (risk ? `<p>${safe(risk)}</p>` : "") : `<div><p>${safe(what)}</p>${risk ? `<p>${safe(risk)}</p>` : ""}</div>`;
    return `<details class="recall"><summary><span class="recall__what">${head}</span>${park ? `<em>${t("Do not drive it", "No conducirlo")}</em>` : ""}<time datetime="${date}">${day(date)}</time>${icon.plus}</summary><div class="fold">${text}<p><a class="more" href="${official(number)}" rel="nofollow">${t(`Campaign ${number}`, `Campaña ${number}, en inglés`)}${icon.arrow}</a></p></div></details>`;
};

export { ABOUT, recall, years, day };
