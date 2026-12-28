// The 3D view at full screen: one car, or two side by side at the same scale. Turn one and the other follows.
import { $, hold } from "./site.js";
import { carUrl, photoOf } from "./photo.js";
import { icon } from "./icons.js";
import { credit } from "./credit.js";
import { paints, connect, shade, wornBy } from "./colors.js";
import { onMesh, posable } from "./live.js";
import { switcher } from "./lamps.js";
import { calm } from "./flow.js";
import { viewer, motion, side, getModels, getScript, spinner, touch, ANGLES } from "./turntable.js";
import { t, or, and, number } from "./lang.js";

/* The view itself: a panel as big as the window */
let panel;
let views = [];
let drive = null;

const she = (model) => model.kind === "bike"; // in Spanish a motorcycle is a she
const weight = (list) => number(Math.max(1, Math.round(list.reduce((sum, model) => sum + model.mb, 0))));

function build() {
    panel = document.createElement("dialog");
    panel.className = "turn";
    panel.tabIndex = -1;
    document.body.append(panel);
    panel.addEventListener("click", (event) => {
        if (event.target.closest("[data-shut]")) panel.close();
        const angle = event.target.closest("[data-angle]");
        if (angle) drive?.go(Number(angle.dataset.angle));
        if (event.target.closest("[data-spin]")) drive?.spin();
    });
    panel.addEventListener("pointerover", (event) => drive?.out(event.target));
    panel.addEventListener("keydown", (event) => { if (!event.ctrlKey && !event.metaKey && !event.altKey && drive?.key(event.key)) event.preventDefault(); });
    panel.addEventListener("close", () => {
        hold(false);
        views.forEach((view) => view.gone());
        views = [];
        drive = null;
        // The viewers go with the panel, so they stop using the graphics card.
        setTimeout(() => { if (!panel.open) panel.innerHTML = ""; }, 200);
        if (window.location.hash === "#3d") window.history.replaceState(null, "", window.location.pathname + window.location.search);
    });
    let wait;
    window.addEventListener("resize", () => { clearTimeout(wait); wait = setTimeout(() => { if (panel.open) drive?.fit(); }, 200); });
}

async function openTurn(ids) {
    if (!panel) build();
    const all = await getModels(ids);
    const list = ids.filter((id) => all[id]).slice(0, 2).map((id) => ({ id, ...all[id] }));
    if (!list.length) return;
    const names = list.map((model) => model.name);
    const turnIt = she(list[0]) ? "girarla" : "girarlo";
    // Sizes are compared only when both cars list their length.
    const flat = list.every((model) => model.relief); // photos on the platform (js/relief.js): they stand still, there is no other side to look from
    const longest = list.length > 1 && list.every((model) => model.inches) ? Math.max(...list.map((model) => model.inches)) : 0;
    list.forEach((model) => { model.size = longest ? model.inches / longest : 1; });
    panel.setAttribute("aria-label", flat ? and(...names) : t(`${and(...names)} in 3D`, `${and(...names)} en 3D`));
    panel.classList.remove("is-ready", "is-posed");
    panel.innerHTML = `<div class="turn__top"><p class="turn__title">${list.length > 1 ? or(...names) : names[0]}</p><button class="turn__shut" type="button" data-shut autofocus>${icon.close}<span>${t("Close", "Cerrar")}</span></button></div>
<div class="turn__cars" style="--n:${list.length}">${list.map((model) => `<div class="turn__car"><div class="turn__frame"><img src="${photoOf(model, window.innerWidth < 600 ? "tall" : "wide")}" alt=""></div>${model.body ? `<div class="rig">${paints(model)}</div>` : ""}</div>`).join("")}</div>
<p class="turn__wait" role="status">${flat ? t("Setting it on the platform", "Subiéndola a la plataforma") : t(`Bringing in the 3D ${list.length > 1 ? "models" : "model"}, about ${weight(list)} MB`, `Trayendo ${list.length > 1 ? "los modelos" : "el modelo"} en 3D, unos ${weight(list)} MB`)}<i></i></p>
<div class="turn__foot"><div class="turn__angles" role="group" aria-label="${t("Look from", "Mirar desde")}">${(flat ? [] : ANGLES).map(([label], index) => `<button class="chip" type="button" data-angle="${index}">${label}</button>`).join("")}${list.some((model) => model.lamps) ? switcher("chip") : ""}${flat ? "" : `<button class="chip" type="button" data-spin>${spinner(!calm.matches)}</button>`}</div><div class="turn__notes">${list.map((model) => `<p>${list.length > 1 ? `<b>${model.name}</b>. ` : ""}${credit(model)}${window.location.pathname === carUrl(model) ? "" : ` <a href="${carUrl(model)}">${t(`Figures of the ${model.name}`, `Ficha ${she(model) ? "de la" : "del"} ${model.name}`)}</a>.`}</p>`).join("")}${longest ? `<p>${t("Both at the same scale.", list.every(she) ? "Las dos a la misma escala." : "Los dos a la misma escala.")}${list.some((model) => model.relief) ? "" : t(" Turn one and the other follows.", list.every(she) ? " Gira una y la otra la sigue." : " Gira uno y el otro le sigue.")}</p>` : `<p>${flat ? (touch.matches ? t("Pinch to get closer.", "Pellizca para acercarte.") : t("Scroll to get closer.", "Usa la rueda para acercarte.")) : touch.matches ? t("Drag to turn it, pinch to get closer, tap to stop it.", `Arrastra para ${turnIt}, pellizca para acercarte, toca para ${she(list[0]) ? "pararla" : "pararlo"}.`) : t("Drag to turn it, scroll to get closer.", `Arrastra para ${turnIt}, usa la rueda para acercarte.`)}</p>`}</div></div>`;
    hold(true);
    panel.showModal();

    const posed = list.every(posable);
    const mine = [...panel.querySelectorAll(".turn__frame")].map((frame, index) => viewer(list[index], frame, { color: shade(wornBy(list[index]), list[index]), posed }));
    mine.forEach((view) => {
        const row = $("[data-paints]", view.frame.parentElement);
        if (row) view.seat = { wear: connect(row, view.model, () => view) };
    });
    const current = () => panel.open && views === mine;
    views = mine;
    // The cars on their platforms from the start, in a picture of their models, while the viewer comes.
    let stands = false;
    const pose = async () => {
        await Promise.all(mine.map((view) => view.pose()));
        if (!current()) return;
        const stand = () => { side(mine, ANGLES[0][2]); mine.forEach((view) => view.stand()); };
        stand();
        stands = true;
        panel.classList.add("is-posed");
        const shine = () => { if (!current() || panel.classList.contains("is-ready")) return; stand(); requestAnimationFrame(shine); };
        requestAnimationFrame(shine);
        mine.forEach((view) => view.lit().catch(() => {}));
    };
    try {
        if (posed) await pose().catch(() => {});
        if (!flat) await getScript();
        if (!current()) return;
        await Promise.all(mine.map((view) => view.start()));
        if (!current()) return;
        const engine = motion(mine, { home: panel, isOpen: current, posed: stands, onMesh, onSpin(on) { const button = $("[data-spin]", panel); if (button) button.innerHTML = spinner(on); } });
        await new Promise((resolve) => { setTimeout(resolve, 260); });
        if (!current()) return;
        engine.begin();
        drive = engine;
        panel.classList.add("is-ready");
        if (stands) engine.home(); else engine.go(0, 2200);
    } catch {
        if (!current()) return;
        const wait = $(".turn__wait", panel);
        wait.classList.add("is-lost");
        wait.innerHTML = flat ? t("It did not load. Check your connection and try again.", "No se ha cargado. Comprueba la conexión y vuelve a probar.") : `${t("The 3D view did not load. Check your connection, or", "La vista en 3D no se ha cargado. Comprueba la conexión, o")} <a href="https://sketchfab.com/3d-models/${list.find((model) => model.uid).uid}" target="_blank" rel="noopener">${t("open it on Sketchfab", "ábrela en Sketchfab")}</a>.`;
    }
}

export { openTurn };
