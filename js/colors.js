// The colors you can try on a car in 3D. They only touch the bodywork, and they are our shades, not the maker's list: the page says so.
import { t } from "./lang.js";

// Each paint as the viewer wants it: linear light, from 0 to 1.
const SHADES = {
    white: [t("White", "Blanco"), [0.74, 0.74, 0.73]],
    silver: [t("Silver", "Plata"), [0.36, 0.37, 0.39]],
    black: [t("Black", "Negro"), [0.009, 0.009, 0.011]],
    red: [t("Red", "Rojo"), [0.36, 0.008, 0.012]],
    yellow: [t("Yellow", "Amarillo"), [0.76, 0.42, 0.012]],
    green: [t("Green", "Verde"), [0.012, 0.09, 0.045]],
    blue: [t("Blue", "Azul"), [0.012, 0.075, 0.34]]
};
const OWN = "own"; // the one the model came with
const hex = (color) => `#${color.map((value) => Math.round(255 * (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055)).toString(16).padStart(2, "0")).join("")}`;
const linear = (code) => [1, 3, 5].map((at) => parseInt(code.slice(at, at + 2), 16) / 255).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
// A car that came in white does not need our white too.
const alike = (one, other, far) => [1, 3, 5].reduce((sum, at) => sum + Math.abs(parseInt(one.slice(at, at + 2), 16) - parseInt(other.slice(at, at + 2), 16)), 0) < far;
// The studio has more light than the models that keep their own, so under it the same paint goes darker.
const shade = (key, model) => { const color = SHADES[key]?.[1]; return color ? color.map((value) => value * (model.look === "own" ? 1 : 0.55)) : null; };
const said = (key) => (SHADES[key] ? SHADES[key][0] : t("Original color", "Color original"));

const dot = (key, name, color, on) => `<button class="shade" type="button" data-shade="${key}" aria-pressed="${on}" aria-label="${name}" title="${name}" style="--c:${color}"></button>`;
const worn = new Map(); // the last color of each car, so the full screen view opens with the one you picked
// body: what the model says about its bodywork (content/models.json). own: the color it came with. A model with bad paint has no own, and starts with one of ours.
const wornBy = (model) => worn.get(model.id) || model.body?.start || OWN;
// The row of paints. only: the ones that suit a model whose wheels are painted with the body.
function paints(model) {
    const { own, only } = model.body;
    const now = wornBy(model);
    return `<div class="paints" role="group" aria-label="${t("Color of the car", "Color del coche")}" data-paints><p data-worn>${said(now)}</p><div>${own ? dot(OWN, t("Original color", "Color original"), own, now === OWN) : ""}${Object.entries(SHADES).filter(([key, [, color]]) => (!only || only.includes(key)) && !(own && alike(own, hex(color), key === "white" ? 100 : 48))).map(([key, [name, color]]) => dot(key, name, hex(color), now === key)).join("")}</div></div>`;
}

function show(row, key) {
    row.querySelectorAll("[data-shade]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.shade === key)));
    row.querySelector("[data-worn]").textContent = said(key);
}
// Connects a row of paints with the car on screen. view() gives the viewer, or nothing if it is not there yet.
function connect(row, model, view) {
    const wear = (key) => {
        const has = (name) => row.querySelector(`[data-shade="${name}"]`);
        if (!has(key)) { if (!has(OWN)) return; key = OWN; }
        worn.set(model.id, key);
        show(row, key);
        view()?.dress(shade(key, model));
    };
    row.addEventListener("click", (event) => {
        const button = event.target.closest("[data-shade]");
        if (button) wear(button.dataset.shade);
    });
    show(row, wornBy(model));
    return wear;
}

// The viewer has a menu with squares of color. They are for drawing the mesh over the car, which nobody expects, so here they paint it. code: what the viewer says, such as FF0000FF.
function nearest(code) {
    const [r, g, b] = [0, 2, 4].map((at) => parseInt(`${code || ""}`.replace("#", "").slice(at, at + 2), 16) / 255 || 0);
    if (Math.max(r, g, b) - Math.min(r, g, b) < 0.1) return r < 0.3 ? "black" : r < 0.9 ? "silver" : "white";
    if (r > 0.6 && g > 0.6) return "yellow";
    return r >= g && r >= b ? "red" : g >= b ? "green" : "blue";
}

export { paints, connect, shade, linear, nearest, show, wornBy, worn, SHADES, OWN };
