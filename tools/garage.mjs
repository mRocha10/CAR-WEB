// The garage of a brand, of cars or of motorcycles, and the photos that stand in it for the vehicles with no 3D model.
import { es, t } from "../js/lang.js";
import { credit } from "../js/credit.js";
import { esc, icon, button, turner, enlarger, cutout, photoOf, carUrl } from "./parts.mjs";
import { models, reliefs, credits, byId, LICENCE } from "./data.mjs";
import { rideById } from "./rides.mjs";

// What a photo needs to stand on the platform (js/relief.js), in lengths of the vehicle, and who took it.
export const inRelief = (id) => {
    const { eye, high, long, box, light, tall, cut, feet } = reliefs[id]; // tall: how high it really is, when the photo does not tell. cut: where it is in the photo of it that waits for the platform. feet: where its wheels touch the ground in the photo
    const entry = byId[id] || rideById[id];
    const one = Math.max(long, (entry.L || 0) * 0.0254);
    const part = (value) => +(value / one).toFixed(4);
    const { by, licence, page: from, shows } = entry.notes?.credit || credits[id];
    return { name: entry.name, page: entry.page, kind: entry.kind, inches: entry.L, mb: 0.3, high: part(tall || high), wide: entry.kind ? 0.35 : +((entry.W || 72) / (entry.L || 180)).toFixed(3), relief: { eye: eye.map(part), box, light, aim: tall && part(high / 2), cut, feet }, credit: { by, licence, page: from, deed: LICENCE[licence], shows: Array.isArray(shows) ? shows[es ? 1 : 0] : shows } };
};

// The page opens in the brand's garage: one car at a time, and the row at the foot to pick another. js/showroom.js puts the 3D model in place of the photo when it has loaded. Without JavaScript the cars stand side by side.
// facts, price and alt: how to write the ones of each vehicle. top: what goes next to the name. title: the name on top, when it is not just the brand's.
export function garage({ name, title = name, trail, list, facts, price, alt, top = "" }) {
    const bike = list[0].kind === "bike";
    const bay = (car, index) => {
        const model = models[car.id] || (car.relief ? inRelief(car.id) : null); // a 3D model, or its photo
        return `<li class="bay" id="${car.m}" data-car="${car.id}"${car.relief ? " data-relief" : ""}>${car.alone ? cutout(car.alone, alt(car), { lazy: index > 0 }) : `<picture class="bay__photo"><source media="(max-width: 599px)" srcset="${photoOf(car, bike ? "card" : "tall")}" ${bike ? 'width="900" height="600"' : 'width="900" height="1080"'}><img src="${photoOf(car, "wide")}" ${bike ? 'width="1440" height="960"' : 'width="1920" height="1104"'} alt="${alt(car)}"${index ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async" draggable="false"></picture>`}
<div class="wrap bay__in"><h2 style="--n:${car.model.length}">${esc(car.model)}</h2><div class="bay__foot"><dl>${facts(car).map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl><div class="bay__does">${button(carUrl(car), car.model.length > 10 ? `${bike ? t("See this one", "Ver esta moto") : t("See this car", "Ver este coche")}<span class="sr">: ${esc(car.model)}</span>` : `${bike ? t("See the", "Ver la") : t("See the", "Ver el")} ${esc(car.model)}`)}${car.relief ? enlarger(car, `${t("Enlarge", "Ampliar")}<span class="sr">: ${esc(car.model)}</span>`) : model ? turner([car.id], model.uid, `<span data-label>${t("In 3D", "En 3D")}</span><span class="sr">: ${esc(car.model)}</span>`) : ""}</div><div class="bay__note">${model ? `<p class="bay__by">${credit({ kind: car.kind, ...model })} <span data-tail>${bike ? t("Drag it to turn it.", "Arrástrala para girarla.") : t("Drag it to turn it.", "Arrástralo para girarlo.")}</span></p>` : ""}<p data-said>${model ? "" : bike ? t("There is no free 3D model of this motorcycle.", "No hay un modelo 3D libre de esta moto.") : t("There is no free 3D model of this car.", "No hay un modelo 3D libre de este coche.")}</p></div></div></div></li>`;
    };
    return `<section class="walk walk--garage${list.length === 1 ? " walk--single" : list.length < 4 ? " walk--few" : ""}" data-garage aria-label="${t(`${esc(name)} garage`, `Garaje de ${esc(name)}`)}">
<div class="walk__top">${trail}<div class="wrap"><h1>${esc(title)}</h1>${top}</div></div>
<ul class="walk__track" data-walk tabindex="0" aria-label="${t(`${esc(name)} models. Use the left and right arrow keys to move between ${bike ? "motorcycles" : "cars"}.`, `Modelos de ${esc(name)}. Usa las flechas izquierda y derecha para pasar de ${bike ? "una moto a otra" : "un coche a otro"}.`)}">${list.map(bay).join("\n")}</ul>
<nav class="walk__index" data-walk-index aria-label="${t(`${esc(name)} models`, `Modelos de ${esc(name)}`)}"><div class="wrap">${list.map((car, index) => `<a href="#${car.m}"${models[car.id] || car.relief ? ' style="--load:.05"' : ""}${index ? "" : ' aria-current="true"'}><img src="${photoOf(car, "thumb")}" width="360" height="240" alt=""${index > 4 ? ' loading="lazy"' : ""} decoding="async"><b>${esc(car.model)}</b><span>${price(car)}</span></a>`).join("")}</div></nav>
</section>`;
}
