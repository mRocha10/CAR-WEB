// The inspection list: each point is fine or it is not, and at the end it says what to do. The answers stay in this browser until someone starts again.
import { $, $$ } from "./site.js";
import { appear } from "./flow.js";
import { t } from "./lang.js";

const KEY = "check";
const boards = $$("[data-check]");
const tabs = $$("[data-check-for]");
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(answers)); } catch { /* Private browsing: the list works, it is just not kept. */ } };
let answers = read();
const asked = new URLSearchParams(window.location.search).get("for");
let now = boards.some((board) => board.dataset.check === asked) ? asked : boards.some((board) => board.dataset.check === answers.last) ? answers.last : "car";

const points = (board) => $$("fieldset", board);
const value = (point) => $("input:checked", point)?.value;
function advice(done, all, bad, stops) {
    if (stops.length) return [t("Walk away.", "Déjalo."), t("What you have marked is a reason to look for another one, whatever the price:", "Lo que has marcado es motivo para buscar otro, cueste lo que cueste:"), stops];
    if (bad.length > 3) return [t("Too many things at once.", "Demasiadas cosas a la vez."), t("One by one they can be fixed. Together they tell you how it has been looked after. Get a mechanic's estimate before you talk about money.", "Una a una se arreglan. Juntas dicen cómo lo han cuidado. Pide un presupuesto a un taller antes de hablar de dinero."), bad];
    if (bad.length) return [t("Negotiate.", "Negocia."), t("Ask a shop what these cost and take it off the price:", "Pregunta en un taller cuánto cuesta esto y descuéntalo:"), bad];
    if (done === all) return [t("It looks good.", "Tiene buena pinta."), t("You have found nothing. If it costs more than a month's pay, let a mechanic lift it before you sign.", "No has encontrado nada. Si cuesta más que un mes de tu sueldo, que lo levante un mecánico antes de firmar."), []];
    return [t("So far, so good.", "De momento, bien."), t(`${all - done} points to go.`, `Quedan ${all - done} puntos.`), []];
}
function draw({ fresh = false } = {}) {
    boards.forEach((board) => { board.hidden = board.dataset.check !== now; });
    tabs.forEach((tab) => tab.setAttribute("aria-pressed", String(tab.dataset.checkFor === now)));
    const board = boards.find((entry) => entry.dataset.check === now);
    const all = points(board);
    const done = all.filter(value);
    const bad = all.filter((point) => value(point) === "bad");
    $("[data-check-count]").textContent = t(`${done.length} of ${all.length}`, `${done.length} de ${all.length}`);
    $("[data-check-bar]").style.transform = `scaleX(${done.length / all.length})`;
    $("[data-check-bad]").textContent = bad.length ? (bad.length === 1 ? t("1 problem", "1 problema") : t(`${bad.length} problems`, `${bad.length} problemas`)) : "";
    const [head, text, list] = done.length ? advice(done.length, all.length, bad.map((point) => $("legend", point).textContent), bad.filter((point) => point.dataset.stop === "1").map((point) => $("legend", point).textContent)) : [t("Start at the top.", "Empieza por arriba."), t("The answer builds up as you go.", "La respuesta se va formando a medida que avanzas."), []];
    const say = $("[data-check-say]");
    const before = $("h2", say)?.textContent;
    say.innerHTML = `<h2>${head}</h2><p class="lead">${text}</p>${list.length ? `<ul>${list.map((item) => `<li>${item}</li>`).join("")}</ul>` : ""}`;
    if (!fresh && before !== head) appear(say);
    // The parts that are done say so in their title.
    $$("[data-check-group]", board).forEach((group) => { const own = points(group); $("[data-check-left]", group).textContent = `${own.filter(value).length}/${own.length}`; });
}

$$("[data-check-tools]").forEach((node) => { node.hidden = false; });
boards.forEach((board) => points(board).forEach((point) => { const kept = answers[point.id]; if (kept) $$("input", point).forEach((input) => { input.checked = input.value === kept; }); }));
draw({ fresh: true });
tabs.forEach((tab) => tab.addEventListener("click", () => {
    now = tab.dataset.checkFor;
    answers.last = now;
    save();
    draw();
    appear(boards.find((entry) => entry.dataset.check === now));
    window.history.replaceState(window.history.state, "", `${window.location.pathname}?for=${now}`);
}));
boards.forEach((board) => {
    board.addEventListener("change", (event) => { answers[event.target.closest("fieldset").id] = event.target.value; save(); draw(); });
});
$("[data-check-print]").addEventListener("click", () => window.print());
$("[data-check-reset]").addEventListener("click", () => {
    points(boards.find((entry) => entry.dataset.check === now)).forEach((point) => { delete answers[point.id]; $$("input", point).forEach((input) => { input.checked = false; }); });
    save();
    draw();
    $("h1").scrollIntoView({ block: "center" });
});
