// Home page: the two cars you can change, and the chart of every model.
import { $, $$, getCars, openSheet, compareLink, readList, toggle } from "./site.js";
import { createStage } from "./stage.js";
import { cut, carUrl } from "./photo.js";
import { headline, show, economy, economyLabel, metric, SPRINT } from "./specs.js";
import { icon } from "./icons.js";
import { es, t, number, worth, metric as units } from "./lang.js";
import { appear, calm } from "./flow.js";
import { hold } from "./draw.js";

const cars = await getCars();
const byId = Object.fromEntries(cars.map((car) => [car.id, car]));

/* The two cars */
const root = $('[data-stage="home"]');
const stage = createStage(root, { sizes: "(max-width: 760px) 92vw, 46vw" });
stage.adopt($$(".slot", root).map((node) => byId[node.dataset.slot]));

const COUNT = t(["none", "one", "two", "three", "four"], ["ninguna", "una", "dos", "tres", "cuatro"]);
function verdict(pair) {
    const { index, wins, total } = headline(pair);
    if (es) return `El verde marca la mejor cifra. ${index === null ? "Estos dos quedan empatados" : `El ${pair[index].name} gana en ${wins[index] === total ? "las" : `${COUNT[wins[index]]} de las`} ${COUNT[total]}`}.`;
    return index === null ? "Green marks the better figure. These two come out level." : `Green marks the better figure. The ${pair[index].name} leads on ${wins[index] === total ? `all ${COUNT[total]}` : `${COUNT[wins[index]]} of the ${COUNT[total]}`}.`;
}
function swap(next) {
    stage.change(next);
    $("[data-stage-link]").href = compareLink(next);
    $("[data-stage-note]").textContent = verdict(next);
    $$("[data-try]").forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.try === next.map((car) => car.id).join(","))));
}
root.addEventListener("click", (event) => {
    if (!event.target.closest("[data-pick]")) return;
    const index = [...root.children].indexOf(event.target.closest(".slot"));
    openSheet({ exclude: stage.cars.map((car) => car.id), pick: (id) => swap(stage.cars.map((car, i) => (i === index ? byId[id] : car))) });
});
$$("[data-try]").forEach((chip) => {
    chip.setAttribute("aria-pressed", "false");
    chip.addEventListener("click", () => swap(chip.dataset.try.split(",").map((id) => byId[id])));
});

/* The chart */
const VIEWS = {
    hp: { ticks: [200, 400, 600, 800, 1000, 1500, 2000], raw: (cv) => cv / 1.01387, log: true, unit: t("hp", "CV"), best: t("more power", "más potencia") },
    sec: { ticks: [2, 4, 6, 8, 10, 12], unit: t("s to 60 mph", "s hasta 96 km/h"), best: t("a quicker 0-60", "más aceleración") },
    cargo: { ticks: es ? [0, 500, 1000, 1500, 2000, 2500, 3000, 3500, 4000] : [0, 20, 40, 60, 80, 100, 120, 140], raw: (liters) => liters / 28.3168, unit: t("cu ft of cargo", "litros de maletero"), best: t("more space", "más espacio") },
    mpg: { ticks: es ? [24, 12, 8, 6, 5, 4] : [10, 20, 30, 40, 50, 60], raw: (l100) => 235.2146 / l100, unit: t("mpg", "l/100 km"), best: t("better economy", "menos consumo") }
};
const PRICES = [20000, 50000, 100000, 200000, 500000, 1000000, 2000000];
const plot = $("[data-plot]");
const card = $("[data-card]");
const note = $("[data-map-note]");
const state = { view: "hp", style: "", id: "chevrolet.corvette" };
let points = [];

function frontier(list, low) {
    // Cars no cheaper model beats on this figure.
    let best = low ? Infinity : -Infinity;
    return [...list].sort((a, b) => worth(a.car) - worth(b.car) || (low ? a.value - b.value : b.value - a.value)).filter((point) => {
        const wins = low ? point.value < best : point.value > best;
        if (wins) best = point.value;
        return wins;
    });
}

// The line is drawn from the cheapest car to the dearest.
const sweep = (delay, duration) => $(".map__line", plot).animate([{ strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDasharray: "1 1", strokeDashoffset: 0 }], { delay, duration, easing: "cubic-bezier(.45, 0, .3, 1)", fill: "backwards" });
// The first time someone gets to the chart, the cars come up in the order of their price, the line goes with them, and the one that is picked comes last.
function enter() {
    const { width } = plot.getBoundingClientRect();
    $$("svg > circle", plot).forEach((node, index) => node.animate([{ opacity: 0, transform: "translateY(22px)" }, {}], { delay: (points[index].x / width) * 780, duration: 560, easing: "cubic-bezier(.23, 1, .32, 1)", fill: "backwards" }));
    sweep(160, 1080);
    $("[data-focus]", plot).animate([{ opacity: 0 }, { opacity: 1 }], { delay: 1050, duration: 320, easing: "ease-out", fill: "backwards" });
}

// moving: another figure or another body style was picked, so each dot travels from where it was.
function drawPlot(moving = false) {
    const { width, height } = plot.getBoundingClientRect();
    const view = VIEWS[state.view];
    const low = metric(state.view).better === "low";
    const known = cars.filter((car) => car.price && car[state.view] !== null);
    const values = known.map((car) => car[state.view]);
    const pad = { left: 20, right: 56, top: 44, bottom: 40 };
    const scale = (value, from, to, start, end, log) => {
        const f = log ? Math.log : (n) => n;
        return start + ((f(value) - f(from)) / (f(to) - f(from))) * (end - start);
    };
    const [min, max] = [Math.min(...values) * (view.log ? 0.9 : 1), Math.max(...values) * 1.03];
    const prices = known.map(worth);
    const [cheap, dear] = [Math.min(...prices) * 0.92, Math.max(...prices) * 1.1];
    const x = (price) => scale(price, cheap, dear, pad.left + 8, width - pad.right, true);
    const y = (value) => scale(value, min, max, low ? pad.top : height - pad.bottom - 8, low ? height - pad.bottom - 8 : pad.top, view.log);

    const old = moving && !calm.matches ? new Map(points.map((point) => [point.car.id, point])) : null;
    points = known.map((car) => ({ car, value: car[state.view], x: x(worth(car)), y: y(car[state.view]), on: !state.style || car.styles.includes(state.style) })).sort((a, b) => worth(a.car) - worth(b.car));
    const shown = points.filter((point) => point.on);
    const line = frontier(shown, low);
    const path = line.map((point, index) => (index ? `H${point.x.toFixed(1)}V${point.y.toFixed(1)}` : `M${point.x.toFixed(1)} ${point.y.toFixed(1)}`)).join("");
    const money = (price) => (es ? (price >= 1e6 ? `${price / 1e6} M€` : `${number(price)} €`) : price >= 1e6 ? `$${price / 1e6}M` : `$${price / 1000}k`);
    // The marks of the scale in Spanish are metric, and the chart is drawn with the American figures.
    const ticks = view.ticks.map((tick) => [tick, es && view.raw ? view.raw(tick) : tick]);
    const narrow = width < 520;

    plot.innerHTML = `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true">${ticks.filter(([, tick]) => tick >= min && tick <= max).map(([label, tick]) => `<line x1="${pad.left}" x2="${width - pad.right + 8}" y1="${y(tick)}" y2="${y(tick)}"/><text x="${width - pad.right + 14}" y="${y(tick) + 4}">${number(label)}</text>`).join("")}${PRICES.filter((price) => price >= cheap && price <= dear && !(narrow && (width < 330 ? [50000, 100000, 500000, 1000000] : [50000, 200000, 1000000]).includes(price))).map((price) => `<text x="${x(price)}" y="${height - 14}" text-anchor="middle">${money(price)}</text>`).join("")}<text x="${pad.left}" y="24">${view.unit}, ${t("better at the top", "lo mejor arriba")}</text><path d="${path}" class="map__line" pathLength="1"/>${points.map((point) => `<circle class="dot${point.on ? "" : " is-off"}${line.includes(point) ? " is-front" : ""}" cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="${narrow ? 4.5 : 5.5}"/>`).join("")}<g data-focus></g></svg>`;
    if (old) {
        $$("svg > :not(circle, .map__line)", plot).forEach((node) => appear(node, 500));
        sweep(240, 760);
        $$("svg > circle", plot).forEach((node, index) => {
            const before = old.get(points[index].car.id);
            node.animate([before ? { transform: `translate(${before.x - points[index].x}px, ${before.y - points[index].y}px)` } : { opacity: 0 }, before ? { transform: "none" } : {}], { duration: 620, easing: "cubic-bezier(.23, 1, .32, 1)" });
        });
    }
    if (!shown.some((point) => point.car.id === state.id)) state.id = (line[Math.floor(line.length / 2)] || points[0]).car.id;
    note.textContent = t(`The line joins the cars that no cheaper model beats: for ${view.best}, you have to pay more.`, `La línea une los coches a los que ninguno más barato supera: si quieres ${view.best}, toca pagar más.`) + (state.view === "mpg" ? t(" Electric cars are left out because they do not use fuel.", " Los eléctricos no salen porque no gastan gasolina.") : "") + t("", " Los que no tienen precio en España van por el de Estados Unidos, pasado a euros.");
    focus(state.id);
}

function focus(id) {
    state.id = id;
    const point = points.find((entry) => entry.car.id === id);
    const { car } = point;
    const name = car.name;
    const group = $("[data-focus]", plot);
    group.innerHTML = `<circle class="map__ring" cx="${point.x}" cy="${point.y}" r="13"/><circle class="dot is-picked" cx="${point.x}" cy="${point.y}" r="7"/><g class="tag"><rect rx="14"/><text>${name}</text></g>`;
    const wide = $("text", group).getComputedTextLength() + 24;
    const left = Math.max(4, Math.min(point.x - wide / 2, plot.clientWidth - wide - 4));
    const above = point.y > 74;
    $(".tag", group).setAttribute("transform", `translate(${left} ${above ? point.y - 50 : point.y + 22})`);
    $("rect", group).setAttribute("width", wide);
    $("rect", group).setAttribute("height", 28);
    $("text", group).setAttribute("x", 12);
    $("text", group).setAttribute("y", 19);
    const added = readList().includes(id);
    card.innerHTML = `<h3><a href="${carUrl(car)}">${name}</a></h3><div class="map__car">${cut(car, { alt: "", sizes: "340px" })}</div><dl>${[[t("Price", "Precio"), show("price", car)], [t("Power", "Potencia"), show("hp", car)], [SPRINT, show("sec", car)], [economyLabel(car), economy(car)], [t("Cargo", "Maletero"), show("cargo", car)]].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl><button class="btn" type="button" data-toggle="${id}">${added ? `${icon.close}${t("Remove from comparison", "Quitar de la comparación")}` : `${icon.plus}${t("Add to comparison", "Añadir a la comparación")}`}</button>`;
}

const nearest = (event) => {
    const box = plot.getBoundingClientRect();
    const [px, py] = [event.clientX - box.left, event.clientY - box.top];
    return points.filter((point) => point.on).reduce((best, point) => {
        const distance = Math.hypot(point.x - px, point.y - py);
        return distance < best.distance ? { distance, id: point.car.id } : best;
    }, { distance: Infinity, id: null });
};
const follow = (event) => {
    const hit = nearest(event);
    if (hit.id && hit.id !== state.id && (event.type === "click" || hit.distance < 40)) focus(hit.id);
};
plot.addEventListener("click", follow);
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) plot.addEventListener("pointermove", follow);
plot.addEventListener("keydown", (event) => {
    const move = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (move) {
        event.preventDefault();
        const shown = points.filter((point) => point.on);
        const next = shown[shown.findIndex((point) => point.car.id === state.id) + move];
        if (next) focus(next.car.id);
    } else if (event.key === "Enter") {
        toggle(state.id);
    }
});
card.addEventListener("click", (event) => {
    const button = event.target.closest("[data-toggle]");
    if (button) toggle(button.dataset.toggle);
});
document.addEventListener("shortlist", () => points.length && focus(state.id));

const press = (group, on) => group.forEach((chip) => chip.setAttribute("aria-pressed", String(chip === on)));
$$("[data-view]").forEach((chip, _, group) => chip.addEventListener("click", () => { state.view = chip.dataset.view; press(group, chip); drawPlot(true); }));
$$("[data-style]").forEach((chip, _, group) => chip.addEventListener("click", () => { state.style = chip.dataset.style; press(group, chip); drawPlot(true); }));
let lastWidth = 0;
let first = true;
new ResizeObserver(([entry]) => {
    if (Math.round(entry.contentRect.width) !== lastWidth) {
        lastWidth = Math.round(entry.contentRect.width);
        drawPlot();
        if (!first) return;
        first = false;
        if (!calm.matches && entry.target.getBoundingClientRect().top > window.innerHeight * 0.9) hold(plot, (passed) => { if (!passed) enter(); });
    }
}).observe(plot);
