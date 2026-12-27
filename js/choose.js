// "What suits you?": the answer builds up while you choose. The address keeps the answers, so it can be shared.
import { $, $$, getAll } from "./site.js";
import { QUESTIONS, KINDS, advise, examples, monthOf } from "./advice.js";
import { carUrl, cut } from "./photo.js";
import { show } from "./specs.js";
import { flow, appear } from "./flow.js";
import { icon } from "./icons.js";
import { at } from "./paths.js";
import { money } from "./cost.js";
import { t } from "./lang.js";

const form = $("[data-choose]");
const scooters = JSON.parse($("[data-choose-scooters]").textContent);
const board = $("[data-choose-board]");
const answer = $("[data-choose-answer]");
const out = $("[data-choose-out]");
const asked = new URLSearchParams(window.location.search);
const answers = Object.fromEntries(QUESTIONS.map(([key, , list]) => [key, list.some(([value]) => value === asked.get(key)) ? asked.get(key) : undefined]));
let vehicles = null;
let best = "";

const card = (one) => `<a class="pick-card" href="${one.kind || one.styles ? carUrl(one) : at("/e-scooters/")}"><span class="photo">${one.styles ? cut(one, { alt: "", sizes: "(max-width: 760px) 40vw, 250px" }) : `<img class="shot" src="${one.image}" width="640" height="451" alt="" loading="lazy" decoding="async">`}</span><b>${one.name}</b><small>${one.styles ? show("price", one) : one.about}</small></a>`;
const list = (items, mark) => (items.length ? `<ul class="ticks ticks--${mark}">${items.map((text) => `<li>${mark === "yes" ? icon.yes : icon.no}<span>${text}</span></li>`).join("")}</ul>` : "");

function draw({ fresh = false } = {}) {
    const done = QUESTIONS.filter(([key]) => answers[key]).length;
    const { found, out: left } = advise(answers);
    const top = found[0];
    const most = Math.max(...found.map((entry) => entry.points), 1);
    $("[data-choose-count]").textContent = t(`${done} of ${QUESTIONS.length} answered`, `${done} de ${QUESTIONS.length} respuestas`);
    // The ranking: the bars grow and shrink, and the rows change places.
    flow(() => [...board.children], () => {
        const rows = Object.fromEntries([...board.children].map((row) => [row.dataset.kind, row]));
        [...found, ...left].forEach((entry) => {
            const row = rows[entry.kind];
            const no = entry.no.length > 0;
            row.classList.toggle("is-out", no);
            row.classList.toggle("is-top", entry === top && done > 0);
            $("i", row).style.transform = `scaleX(${no || !done ? 0 : Math.max(.04, entry.points / most)})`;
            $("small", row).textContent = no ? entry.no[0] : "";
            board.append(row);
        });
    });
    $("[data-choose-bar]").textContent = done && top ? t(`So far: ${top.short}`, `De momento: ${top.short}`) : t("Answer and it builds up", "Contesta y se va formando");
    if (!done || !top) {
        answer.innerHTML = `<h2>${done ? t("Nothing fits all of that.", "Nada encaja con todo eso.") : t("Your answer will be here.", "Aquí saldrá tu respuesta.")}</h2><p class="lead">${done ? t("Change one of your answers: the list says what rules each one out.", "Cambia una respuesta: la lista dice qué descarta cada uno.") : t("Start with whatever you like. You do not have to answer all of them.", "Empieza por la que quieras. No hace falta contestarlas todas.")}</p>`;
        best = "";
    } else {
        const second = found[1];
        const picks = vehicles ? examples(top.kind, answers, vehicles, scooters) : [];
        const cost = picks[0]?.styles ? monthOf(picks[0], answers) : null;
        const close = second && top.points - second.points < 12;
        answer.innerHTML = `<h2>${top.name}</h2>${list(top.yes, "yes")}${list(top.but, "no")}
${picks.length ? `<h3>${t("For example", "Por ejemplo")}</h3><div class="pick-cards">${picks.map(card).join("")}</div>${cost && answers.km ? `<p class="note">${t(`With your miles, the ${picks[0].name} would spend about ${money(cost)} a month on ${picks[0].ev ? "electricity" : "gas"}.`, `Con tus kilómetros, el ${picks[0].name} gastaría unos ${money(cost)} al mes en ${picks[0].ev ? "electricidad" : "gasolina"}.`)}</p>` : ""}` : ""}
<p class="mores"><a class="btn" href="${at(top.all[0])}">${top.all[1]}${icon.arrow}</a>${top.kind === "used" ? `<a class="more" href="${at("/used/checklist/")}">${t("Inspection list", "Lista de revisión")}${icon.arrow}</a>` : ""}</p>
${second ? `<div class="second"><h3>${close ? t(`Almost level: ${second.name.toLowerCase()}`, `Casi empata: ${second.name.toLowerCase()}`) : t(`If not, ${second.name.toLowerCase()}`, `Si no, ${second.name.toLowerCase()}`)}</h3>${second.yes.length ? `<p>${second.yes[0]}</p>` : ""}${second.but.length ? `<p class="muted">${second.but[0]}</p>` : ""}<a class="more" href="${at(second.all[0])}">${second.all[1]}${icon.arrow}</a></div>` : ""}`;
        if (!fresh && best !== top.kind) appear(answer);
        best = top.kind;
    }
    out.hidden = !left.length || !done;
    out.innerHTML = left.length ? `<h3>${t("Ruled out, and why", "Descartados, y por qué")}</h3><ul>${left.map((entry) => `<li><b>${KINDS[entry.kind].short}.</b> ${entry.no[0]}</li>`).join("")}</ul>` : "";
    $$("input", form).forEach((input) => { input.checked = answers[input.name] === input.value; });
}
function keep() {
    const query = new URLSearchParams(Object.entries(answers).filter(([, value]) => value)).toString();
    window.history.replaceState(window.history.state, "", window.location.pathname + (query ? `?${query}` : ""));
}

form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("change", (event) => { answers[event.target.name] = event.target.value; keep(); draw(); });
$("[data-choose-reset]").addEventListener("click", () => { Object.keys(answers).forEach((key) => { answers[key] = undefined; }); keep(); draw(); });
$$("[data-choose-live]").forEach((node) => { node.hidden = false; });
draw({ fresh: true });
getAll().then((all) => { vehicles = all; draw({ fresh: true }); }).catch(() => { /* Without the list it answers all the same, without examples. */ });

// On a phone the answer is under the questions: a bar keeps it in view until you reach it.
const bar = $("[data-choose-hint]");
new IntersectionObserver(([entry]) => bar.classList.toggle("is-away", entry.isIntersecting || entry.boundingClientRect.top < 0)).observe(answer);
