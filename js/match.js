// Two places for two cars, which open the comparison. It closes most pages and is also in the menu. Shared by the build and the browser.
import { cut } from "./photo.js";
import { icon } from "./icons.js";
import { show } from "./specs.js";
import { t, span } from "./lang.js";
import { at } from "./paths.js";

const PAGE = at("/compare/");
const place = (car, index) => `<a class="match__slot${car ? " is-full" : ""}" href="${PAGE}" data-match-slot="${index}"${car ? ` data-match-car="${car.id}"` : ""} aria-haspopup="dialog"><span class="match__photo">${car ? cut(car, { pose: index ? "r" : "l", alt: "", sizes: "(max-width: 760px) 44vw, 380px" }) : icon.plus}</span><b>${car ? car.name : t("Choose one", "Elige uno")}</b><small>${car ? `${car.years ? span(car.years) : show("price", car)}<em>${t("Change", "Cambiar")}</em>` : t("Brand or model", "Marca o modelo")}</small></a>`;
// With one car, the comparison opens with it and suggests its rivals.
const matchUrl = (cars) => { const list = cars.filter(Boolean); return `${PAGE}${list.length ? `?${list.map((car, index) => `c${index + 1}b=${car.b}&amp;c${index + 1}m=${car.m}`).join("&amp;")}` : ""}`; };
const matcher = (cars = [null, null]) => `<div class="match" data-match><div class="match__row">${place(cars[0], 0)}<i aria-hidden="true">vs</i>${place(cars[1], 1)}</div><a class="btn" data-match-go href="${matchUrl(cars)}">${t("Compare them", "Compararlos")}${icon.arrow}</a></div>`;

export { matcher, matchUrl, place };
