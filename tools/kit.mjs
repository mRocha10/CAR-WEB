// Pieces shared by the pages of every kind of vehicle: publishing, sections, lists, questions and the links at the end.
import { t } from "../js/lang.js";
import { matcher } from "../js/match.js";
import { page, faq, icon, esc, photo, place, thumb } from "./parts.mjs";
import { write, cars, picture } from "./data.mjs";
import { rides } from "./rides.mjs";

export const written = [];
export const named = {};
export function publish(options) {
    named[options.path] = options.title.split(" | ")[0];
    write(`${place(options.path)}${options.path.endsWith("/") ? "index.html" : ""}`.slice(1), page(options));
    if (!options.noindex) written.push(options.path);
}

export const resolve = (href, from) => {
    if (/^(https?:|mailto:|#)/.test(href)) return href;
    if (!href.startsWith("/") || !href.split(/[?#]/)[0].endsWith("/")) throw new Error(`${from}: ${href} is not one of our addresses`);
    return href;
};
export const items = (list, from) => `<ul>${list.map((item) => `<li>${item.href ? `<a href="${resolve(item.href, from)}">${esc(item.label)}</a>. ${esc(item.note)}` : item.label ? `<strong>${esc(item.label)}.</strong> ${esc(item.text)}` : esc(item.text)}</li>`).join("")}</ul>`;
export const rows = (blocks, from) => `<div class="rows">${blocks.map((block) => `<div class="row"><h3>${esc(block.h)}</h3><div>${block.p.map((text) => `<p>${esc(text)}</p>`).join("")}${block.items.length ? items(block.items, from) : ""}</div></div>`).join("")}</div>`;
export const folds = (blocks, from) => `<div class="faq">${blocks.map((block) => `<details><summary>${esc(block.h)}${icon.plus}</summary><div class="fold">${block.p.map((text) => `<p>${esc(text)}</p>`).join("")}${block.items.length ? items(block.items, from) : ""}</div></details>`).join("")}</div>`;
export const steps = (list) => `<ul class="steps">${list.map((item) => `<li><h3>${esc(item.label)}</h3><p>${esc(item.text)}</p></li>`).join("")}</ul>`;
export const linkCards = (list, from) => `<div class="links">${list.map((item) => `<a href="${resolve(item.href, from)}"><div><b>${esc(item.label)}</b>${item.note ? `<span>${esc(item.note)}</span>` : ""}</div>${icon.arrow}</a>`).join("")}</div>`;
export const verdicts = (yes, yesTitle, no, noTitle) => `<div class="verdicts"><div class="verdict"><h3>${esc(yesTitle)}</h3><ul class="ticks">${yes.map((item) => `<li>${icon.yes}<span>${esc(item.text)}</span></li>`).join("")}</ul></div><div class="verdict verdict--no"><h3>${esc(noTitle)}</h3><ul class="ticks">${no.map((item) => `<li>${icon.no}<span>${esc(item.text)}</span></li>`).join("")}</ul></div></div>`;
export const section = (title, body, { cls = "", lead = "", id = "" } = {}) => `<section class="section ${cls}"${id ? ` id="${id}"` : ""}><div class="wrap">${title ? `<div class="section__head${lead ? " section__head--split" : ""}"><h2>${title}</h2>${lead ? `<p class="lead">${esc(lead)}</p>` : ""}</div>` : ""}${body}</div></section>`;
export const questions = (entries, title = t("Common questions", "Preguntas frecuentes"), cls = "", id = "") => section("", `<div class="split"><h2>${title}</h2>${faq(entries)}</div>`, { cls, id });
// The end of most pages: two places for two cars, the first one already taken by the car the page is about.
export const close = (entry = null) => `<section class="close"><div class="wrap close__in"><div><h2>${t("Torn between two? Put them side by side.", "¿Dudas entre dos? Ponlos cara a cara.")}</h2><p class="lead">${t(`Any two of the ${cars.length + rides.length} cars and motorcycles here, figure by figure.`, `Dos de los ${cars.length + rides.length} coches y motos de esta web, cifra a cifra.`)}</p></div>${matcher([entry, null])}</div></section>`;
export const title = (...options) => options.find((text) => text.length <= 62) || options[options.length - 1];
export const trimmed = (text, limit = 158) => (text.length <= limit ? text : `${text.slice(0, limit).replace(/[\s,.;:]+\S*$/, "")}.`);

export const still = (name, options) => photo(name, picture(name).alt, options);
