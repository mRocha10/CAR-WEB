// The comparison page. The address holds the cars, so every comparison can be shared.
import { $, getCars, openSheet, compareUrl, readList } from "./site.js";
import { createStage } from "./stage.js";
import { resolve, silhouettePath } from "./profile.js";
import { METRICS, metric, winners, colours, headline, show, economy, economyKey } from "./specs.js";
import { inches } from "./slot.js";
import { icon } from "./icons.js";

const root = $('[data-stage="compare"]');
const tools = $("[data-tools]");
const results = $("[data-results]");
const stage = createStage(root, { removable: true, sizes: "(max-width: 760px) 92vw, 46vw" });

let cars;
try {
    cars = await getCars();
} catch {
    root.innerHTML = '<p class="note">The car list did not load. Check your connection and reload the page.</p>';
    throw new Error("cars.json did not load");
}
const byId = Object.fromEntries(cars.map((car) => [car.id, car]));

function fromAddress() {
    const query = new URLSearchParams(window.location.search);
    const ids = [1, 2, 3].map((n) => `${query.get(`c${n}b`)}.${query.get(`c${n}m`)}`).filter((id, index, all) => byId[id] && all.indexOf(id) === index);
    if (ids.length) return ids;
    const saved = readList().filter((id) => byId[id]);
    return saved.length ? saved : ["honda.civic", "toyota.corolla"];
}

const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);

// The tests behind the electric ranges, when every car has a range and the tests differ.
const tests = (group) => {
    const names = [...new Set(group.map((car) => car.test))];
    return group.every((car) => car.range !== null) && names.length > 1 ? names : null;
};

function sentences(group) {
    const say = [];
    const fuel = economyKey(group);
    const lead = headline(group);
    const count = ["none", "one", "two", "three", "four"];
    const both = (key) => group.filter((car) => car[key] !== null).length > 1;
    const measured = list([both("price") && "price", both("sec") && "pace", fuel && "economy", both("cargo") && "space"].filter(Boolean));
    const wins = lead.wins[lead.index];
    say.push(lead.index === null
        ? `On ${measured}, they come out level.`
        : `On ${measured}, the <b>${group[lead.index].name}</b> leads on ${wins === lead.total ? `all ${count[wins]}` : `${count[wins]} of the ${count[lead.total]}`}.`);
    const priced = [...group].filter((car) => car.price).sort((a, b) => a.price - b.price);
    if (priced.length > 1 && priced.at(-1).price > priced[0].price) {
        const gap = priced.at(-1).price - priced[0].price;
        say.push(`The ${priced[0].name} costs $${gap.toLocaleString("en-US")} less than the ${priced.at(-1).name}.`);
    }
    const quick = [...group].filter((car) => car.sec !== null).sort((a, b) => a.sec - b.sec);
    if (quick.length > 1) {
        const gap = quick.at(-1).sec - quick[0].sec;
        say.push(gap < 0.3 ? "There is almost nothing between them to 60 mph." : `The ${quick[0].name} reaches 60 mph ${gap.toFixed(1)} seconds sooner than the ${quick.at(-1).name}.`);
    }
    const roomy = [...group].filter((car) => car.cargo !== null).sort((a, b) => b.cargo - a.cargo);
    if (roomy.length > 1 && roomy[0].cargo - roomy.at(-1).cargo >= 1) say.push(`The ${roomy[0].name} has ${(roomy[0].cargo - roomy.at(-1).cargo).toFixed(1)} cu ft more cargo space than the ${roomy.at(-1).name}.`);
    if (tests(group)) say.push(`Their ranges come from different tests (${list(tests(group))}), so we do not pick a winner there.`);
    else if (!fuel && group.filter((car) => economy(car) !== "n/a").length > 1) say.push("Their economy is measured in different units, so we do not pick a winner there.");
    return say;
}

function bars(group) {
    const fuel = economyKey(group);
    const keys = METRICS.map((entry) => entry.key).filter((key) => (["mpg", "mpge", "range"].includes(key) ? key === fuel : true));
    const row = (key) => {
        const best = winners(key, group);
        const top = Math.max(...group.map((car) => car[key] || 0));
        const low = metric(key).better === "low";
        return `<div class="bar"><h3>${metric(key).label}<small>${low ? "Less is better" : "More is better"}</small></h3><ul>${group.map((car, index) => `<li${best.includes(index) ? ' class="is-best"' : ""}><span>${car.name}</span>${car[key] === null ? '<span class="bar__none">Not listed</span>' : `<div class="bar__track"><div class="bar__fill" style="--v:${(car[key] / top).toFixed(4)}"></div><b>${show(key, car)}</b></div>`}</li>`).join("")}</ul></div>`;
    };
    const mixed = `<div class="bar"><h3>${tests(group) ? "Electric range<small>Different tests" : "Economy<small>Different units"}</small></h3><ul>${group.map((car) => `<li><span>${car.name}</span><div class="bar__track"><b>${economy(car)}</b></div></li>`).join("")}</ul></div>`;
    const html = keys.map(row);
    if (!fuel) html.splice(5, 0, mixed);
    return `<div class="bars">${html.join("")}</div>`;
}

function overlay(group) {
    const sized = group.filter((car) => car.L);
    if (sized.length < 2) return "";
    const length = Math.max(...sized.map((car) => car.L));
    const height = Math.max(...sized.map((car) => car.H));
    const strokes = colours(headline(group).index, group.length).map((name) => ({ yellow: "#ffcc00", ink: "#ffffff", steel: "#8fa0a8", white: "#5fb3d9" })[name]);
    const traced = sized.map((car) => `<g transform="translate(${((length - car.L) / 2).toFixed(1)} 0)" fill="none" stroke="${strokes[group.indexOf(car)]}" stroke-width="2.5" stroke-linejoin="round"><path d="${silhouettePath(resolve(car.shape, car.L, car.H), height)}"/></g>`).join("");
    const long = [...sized].sort((a, b) => b.L - a.L);
    const tall = [...sized].sort((a, b) => b.H - a.H);
    const gap = (value) => `${value.toFixed(1)} in (${Math.round(value * 2.54)} cm)`;
    const say = [
        long[0].L - long.at(-1).L < 0.5 ? "They are the same length to within half an inch." : `The ${long[0].name} is ${gap(long[0].L - long.at(-1).L)} longer than the ${long.at(-1).name}.`,
        tall[0].H - tall.at(-1).H < 0.5 ? "They stand equally tall." : `The ${tall[0].name} stands ${gap(tall[0].H - tall.at(-1).H)} taller${sized.length > 2 ? ` than the ${tall.at(-1).name}` : ""}.`
    ];
    return `<section class="section dark"><div class="wrap"><div class="section__head section__head--split"><h2>One on top of the other</h2><p class="lead">${say.join(" ")}</p></div><div class="overlay"><svg viewBox="-2 -2 ${length + 4} ${height + 5}" role="img" aria-label="Outlines of ${list(sized.map((car) => car.name))} at their real length and height">${traced}<path d="M-2 ${height + 1}H${length + 2}" stroke="#525c62" stroke-width="2"/></svg><ul class="overlay__key">${sized.map((car) => `<li><i style="background:${strokes[group.indexOf(car)]}"></i>${car.name}</li>`).join("")}</ul></div></div></section>`;
}

function details(group) {
    const rows = [["Version", "version"], ["Engine", "engine"], ["Transmission", "gearbox"], ["Driver assistance", "assist"], ["Warranty", "warranty"], ["Tank or battery", "tank"]];
    const size = (car) => (car.L ? `${inches(car.L)} long, ${inches(car.W)} wide, ${inches(car.H)} high` : "Not listed");
    const boot = (car) => (car.cargo === null ? "Not listed" : car.cargo3 !== null ? `${car.cargo} cu ft with the third row folded, ${car.cargo3} cu ft with every seat up` : `${car.cargo} cu ft${car.bed ? " in the bed" : ""}`);
    const cell = (value) => (!value || value === "N/A" ? "Not listed" : value);
    return `<div class="table-box"><table class="table detail-table" style="--cars:${group.length}"><thead><tr><th scope="col"><span class="sr">Detail</span></th>${group.map((car) => `<th scope="col">${car.name}</th>`).join("")}</tr></thead><tbody>${rows.map(([label, key]) => `<tr><th scope="row">${label}</th>${group.map((car) => `<td data-label="${car.name}">${cell(car[key])}</td>`).join("")}</tr>`).join("")}${[["Cargo", boot], ["Size", size]].map(([label, text]) => `<tr><th scope="row">${label}</th>${group.map((car) => `<td data-label="${car.name}">${text(car)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function update(next, { replace = false } = {}) {
    if (next.length === stage.cars.length && next.length) stage.change(next);
    else stage.render(next);
    if (next.length < 2) {
        root.insertAdjacentHTML("beforeend", `<div class="slot"><button class="slot__empty" type="button" data-new>${icon.plus}Choose a car to compare</button></div>`);
    }
    tools.innerHTML = `${next.length === 2 ? `<button class="btn btn--line" type="button" data-new>${icon.plus}Add a third car</button>` : ""}${next.length > 1 ? `<button class="btn btn--line" type="button" data-copy>${icon.link}<span>Copy link</span></button>` : ""}`;
    results.innerHTML = next.length > 1
        ? `<section class="section"><div class="wrap"><div class="section__head"><h2>What the figures say</h2></div><div class="said">${sentences(next).map((text) => `<p>${text.replace(/(Model|Class|Series) (?=\w)/g, "$1\u00a0").replace(/[\w.]+-[\w-]+/g, '<span class="keep">$&</span>')}</p>`).join("")}</div></div></section>
<section class="section surface"><div class="wrap"><div class="section__head section__head--split"><h2>Figure by figure</h2><p class="lead">The better figure is in yellow. When there is no yellow, they are level or cannot be ranked.</p></div>${bars(next)}</div></section>
${overlay(next)}
<section class="section"><div class="wrap"><div class="section__head"><h2>Everything else</h2></div>${details(next)}<p class="note" style="margin-top:1.25rem">Figures are a guide and include past models. Cargo is with the rear seats up and any third row folded. They change with year, market and trim, so confirm them with the manufacturer or dealer.</p></div></section>`
        : "";
    document.title = next.length > 1 ? `${next.map((car) => car.name).join(" vs ")} | Engine Starters` : "Compare Cars Side by Side | Free Comparison Tool";
    if (window.location.pathname + window.location.search !== compareUrl(next)) window.history[replace ? "replaceState" : "pushState"](null, "", compareUrl(next));
}

const choose = (index) => openSheet({
    exclude: stage.cars.map((car) => car.id),
    pick: (id) => {
        update(index < stage.cars.length ? stage.cars.map((car, i) => (i === index ? byId[id] : car)) : [...stage.cars, byId[id]]);
        focusSlot(index);
    }
});
// The row may have been rebuilt, so the keyboard goes back to the car that changed.
const focusSlot = (index) => setTimeout(() => root.children[Math.min(index, root.children.length - 1)]?.querySelector("button")?.focus({ preventScroll: true }), 0);
root.addEventListener("click", (event) => {
    const index = [...root.children].indexOf(event.target.closest(".slot"));
    if (event.target.closest("[data-drop]")) {
        update(stage.cars.filter((_, i) => i !== index));
        focusSlot(index);
    } else if (event.target.closest("[data-pick], [data-new]")) choose(index);
});
tools.addEventListener("click", async (event) => {
    if (event.target.closest("[data-new]")) choose(stage.cars.length);
    const copy = event.target.closest("[data-copy]");
    if (copy) {
        const label = $("span", copy);
        try {
            await navigator.clipboard.writeText(window.location.href);
            label.textContent = "Link copied";
        } catch {
            label.textContent = "Copy it from the address bar";
        }
        setTimeout(() => { label.textContent = "Copy link"; }, 2400);
    }
});
window.addEventListener("popstate", () => update(fromAddress().map((id) => byId[id]), { replace: true }));
update(fromAddress().map((id) => byId[id]), { replace: true });
