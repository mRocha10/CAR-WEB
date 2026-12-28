// The recall search: brand, model and year. The address keeps them, so a car page can link straight to its own. Without JavaScript there is a list of brands and the official search.
import { $, load, getCars } from "./site.js";
import { ABOUT, recall } from "./recalls.js";
import { appear } from "./flow.js";
import { t } from "./lang.js";

const form = $("[data-recalls]");
const box = $("[data-recall-list]");
const say = $("[data-recall-say]");
const { brand, model, year } = form.elements;
const files = {};
const get = (slug) => (files[slug] ||= load(`/data/recalls/${t("", "es/")}${slug}.json`).catch((error) => { delete files[slug]; throw error; }));
const option = (value, label) => `<option value="${value}">${label}</option>`;
const cars = await getCars();
const slugOf = (car) => car.page.split("/")[0];

async function models() {
    model.disabled = year.disabled = true;
    if (!brand.value) { model.innerHTML = option("", t("Model", "Modelo")); return; }
    const data = await get(brand.value);
    const own = cars.filter((car) => slugOf(car) === brand.value && data[car.m]).sort((a, b) => a.model.localeCompare(b.model, "en", { numeric: true }));
    model.innerHTML = option("", t("Choose a model", "Elige un modelo")) + own.map((car) => option(car.m, car.model)).join("");
    model.disabled = false;
}
async function ages() {
    if (!model.value) { year.innerHTML = option("", t("Year", "Año")); year.disabled = true; return; }
    const list = (await get(brand.value))[model.value];
    const all = [...new Set(list.flatMap((entry) => entry[3]))].sort((a, b) => b - a);
    year.innerHTML = option("", t("Any year", "Todos los años")) + all.map((entry) => option(entry, entry)).join("");
    year.disabled = !all.length;
}
async function draw() {
    if (!model.value) { box.innerHTML = ""; say.hidden = true; return; }
    const car = cars.find((entry) => slugOf(entry) === brand.value && entry.m === model.value);
    const list = (await get(brand.value))[model.value].filter((entry) => !year.value || entry[3].includes(Number(year.value)));
    const topics = Object.entries(list.reduce((sum, entry) => ({ ...sum, [entry[2]]: (sum[entry[2]] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
    const name = `${car.name}${year.value ? t(` (${year.value})`, ` de ${year.value}`) : ""}`;
    say.hidden = false;
    say.innerHTML = list.length
        ? `<h2>${name}: ${list.length === 1 ? t("1 campaign", "1 campaña") : t(`${list.length} campaigns`, `${list.length} campañas`)}</h2><p>${topics[0][1] > 1 ? `${t("Most about", "Lo más repetido:")} ${topics.slice(0, 3).map(([key, count]) => `${ABOUT[key].toLowerCase()} (${count})`).join(", ")}. ` : ""}${t("Each one covers only some of the cars of those years: the VIN says whether yours is in.", "Cada una afecta solo a una parte de los coches de esos años: el bastidor dice si el tuyo está dentro.")}</p>`
        : `<h2>${name}</h2><p>${t("The NHTSA has no campaign on record for it since 2012.", "La NHTSA no tiene ninguna campaña registrada desde 2012.")}</p>`;
    box.innerHTML = list.map(recall).join("");
    appear(box);
}
function keep() {
    const query = new URLSearchParams([["brand", brand.value], ["model", model.value], ["year", year.value]].filter(([, value]) => value)).toString();
    window.history.replaceState(window.history.state, "", window.location.pathname + (query ? `?${query}` : ""));
}
const trouble = () => { say.hidden = false; say.innerHTML = `<p>${t("The list did not load. Check your connection and try again.", "La lista no se ha cargado. Mira la conexión y prueba otra vez.")}</p>`; };

const asked = new URLSearchParams(window.location.search);
try {
    if ([...brand.options].some((entry) => entry.value === asked.get("brand"))) {
        brand.value = asked.get("brand");
        await models();
        if ([...model.options].some((entry) => entry.value === asked.get("model"))) {
            model.value = asked.get("model");
            await ages();
            if ([...year.options].some((entry) => entry.value === asked.get("year"))) year.value = asked.get("year");
            await draw();
        }
    }
} catch { trouble(); }
form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("change", async (event) => {
    try {
        if (event.target === brand) { await models(); await ages(); }
        if (event.target === model) await ages();
        await draw();
        keep();
        if (event.target === brand) model.focus();
    } catch { trouble(); }
});
