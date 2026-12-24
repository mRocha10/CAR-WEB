// One car standing on the shared road, with its picker button, dimension line and four figures.
import { carSvg } from "./profile.js";
import { metres } from "./specs.js";
import { icon } from "./icons.js";

const inches = (value) => `${value.toFixed(1).replace(/\.0$/, "")} in (${metres(value)})`;
const facts = (list) => list.map((fact) => `<div${fact.best ? ' class="is-best"' : ""}><dt>${fact.label}</dt><dd>${fact.text}</dd></div>`).join("");

function slot(car, max, colour, figures, removable = false) {
    const known = Boolean(car.L);
    return `<div class="slot" data-slot="${car.id}"><div class="slot__bar"><button class="slot__pick" type="button" data-pick aria-haspopup="dialog"><span><b>${car.name}</b><span>${car.engine}</span></span><em>${icon.swap}Change</em></button>${removable ? `<button class="slot__drop" type="button" data-drop aria-label="Remove ${car.name}">${icon.close}</button>` : ""}</div>
<div class="slot__road"><div class="slot__car" style="--len:${car.L || 0};--max:${max}">${known ? carSvg(car.shape, car.L, car.H, { colour }) : ""}</div></div>
<div class="slot__rule"><div class="slot__size" style="--len:${car.L || max};--max:${max}"><span data-size>${known ? inches(car.L) : "Size not listed"}</span></div></div>
<dl class="facts" data-facts>${facts(figures)}</dl></div>`;
}

export { slot, facts, inches };
