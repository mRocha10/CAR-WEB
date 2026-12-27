// One car in the garage: its photo, its name with the button that changes it, four figures and its length against the others.
import { metres } from "./specs.js";
import { card } from "./photo.js";
import { icon } from "./icons.js";
import { es, t } from "./lang.js";

const inches = (value) => (es ? metres(value) : `${value.toFixed(1).replace(/\.0$/, "")} in (${metres(value)})`);
const facts = (list) => list.map((fact) => `<div${fact.best ? ' class="is-best"' : ""}><dt>${fact.label}</dt><dd>${fact.text}</dd></div>`).join("");
const size = (car) => (car.L ? inches(car.L) : t("Not listed", "Sin dato"));
const NO_MODEL = t("There is no free 3D model of it.", "No hay un modelo 3D libre.");

// data-said: who made the 3D model that takes the place of the photo (js/live.js).
function slot(car, max, figures, { removable = false, sizes } = {}) {
    return `<div class="slot" data-slot="${car.id}"${car.relief ? " data-relief" : ""}><div class="slot__photo">${card(car, { eager: true, sizes })}</div>
<div class="slot__bar"><button class="slot__pick" type="button" data-pick aria-haspopup="dialog"><span><b>${car.name}</b><span>${car.engine}</span></span><em>${icon.swap}${t("Change", "Cambiar")}</em></button>${removable ? `<button class="slot__drop" type="button" data-drop aria-label="${t("Remove", "Quitar")} ${car.name}">${icon.close}</button>` : ""}</div>
<dl class="facts" data-facts>${facts(figures)}</dl>
<div class="slot__size"><i style="--share:${((car.L || max) / max).toFixed(4)}"></i><span>${t("Length", "Longitud")} <b data-size>${size(car)}</b></span></div>
<p class="slot__by" data-said>${car.turn || car.relief ? "" : NO_MODEL}</p></div>`;
}

export { slot, facts, inches, size, NO_MODEL };
