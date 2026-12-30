// Behaviour shared by every page: search, car picker, shortlist and small page helpers. The menu is in js/menu.js.
import { thumb, carUrl } from "./photo.js";
import { icon } from "./icons.js";
import { show } from "./specs.js";
import { search, near, plain, styleOf } from "./search.js";
import { es, t, span } from "./lang.js";
import { place } from "./paths.js";
import { flow, appear, calm } from "./flow.js";
import { watch } from "./draw.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* Data, fetched once and only when something needs it */
const load = (file) => fetch(file).then((response) => {
    if (!response.ok) throw new Error(`${file}: ${response.status}`);
    return response.json();
});
let carsPromise;
let pagesPromise;
const getCars = () => (carsPromise ||= load(t("/data/cars.json", "/data/cars-es.json")).catch((error) => { carsPromise = null; throw error; }));
// Motorcycles and e-scooters are in a list of their own: the car finder and its chart do not need them. The search, the comparison and the shortlist want everything.
let allPromise;
const getAll = () => (allPromise ||= Promise.all([getCars(), load(t("/data/rides.json", "/data/rides-es.json"))]).then(([cars, rides]) => [...cars, ...rides]).catch((error) => { allPromise = null; throw error; }));
const getPages = () => (pagesPromise ||= load(t("/data/pages.json", "/data/pages-es.json")).catch((error) => { pagesPromise = null; throw error; }));
const compareUrl = (cars) => `${place("/compare/")}?${cars.map((car, index) => `c${index + 1}b=${car.b}&c${index + 1}m=${car.m}`).join("&")}`;
// The same for a link in the page: after a "#", so it is not one more page for a search engine (js/glide.js).
const compareLink = (cars) => compareUrl(cars).replace("?", "#");

// While a panel is open the page behind stays still, and it does not get wider when the scrollbar goes.
function hold(on) {
    const root = document.documentElement;
    if (!on && $("dialog[open]")) return; // one closed over another that is still open
    root.style.paddingRight = on ? `${window.innerWidth - root.clientWidth}px` : "";
    root.style.overflow = on ? "hidden" : "";
}

/* The menu: the panels of the header and the sheet of the phones are in js/menu.js, which comes when someone reaches for them */
const wideMenu = window.matchMedia("(min-width: 1000px)");
const menus = () => import("./menu.js");
const nav = $("#nav");
nav.addEventListener("pointerover", (event) => { if (event.pointerType !== "touch") { const item = event.target.closest("[data-menu-item]"); menus().then(({ enter }) => enter(item && item.matches(":hover") ? item : null)); } }, { once: true });
nav.addEventListener("focusin", () => menus(), { once: true });
// It is ready before the first visit to the menu, so it opens at once: first on a computer, and on a phone when the page has had time for its own photos.
window.addEventListener("load", () => setTimeout(() => (window.requestIdleCallback || setTimeout)(() => menus().then(({ getMenu }) => getMenu()).catch(() => {}), { timeout: 4000 }), wideMenu.matches ? 0 : 2500));
$$("[data-menu]").forEach((button) => button.addEventListener("click", async () => (await menus()).openDrawer()));
$$('[data-dock="cars"]').forEach((link) => link.addEventListener("click", async (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    try { (await menus()).openDrawer("cars"); } catch { window.location.href = link.href; }
}));

// On the way down the page has the screen for itself: the header and the bar at the foot of a phone go away. They come back as soon as you go up.
const local = $(".local");
let lastY = window.scrollY;
// A link to another part of the page lands with the header away, going up too: it would cover the heading you asked for.
let jump = 0;
document.addEventListener("click", (event) => { if (event.target.closest('a[href^="#"]')) jump = Date.now() + 1200; });
window.addEventListener("scroll", () => {
    const y = Math.max(0, window.scrollY);
    if (Math.abs(y - lastY) < 8) return;
    const down = (y > lastY || Date.now() < jump) && y > 160 && y + window.innerHeight < document.documentElement.scrollHeight - 80;
    lastY = y;
    if (down === document.body.classList.contains("is-down")) return;
    const before = local?.getBoundingClientRect().top;
    document.body.classList.toggle("is-down", down);
    // The bar with the parts of the page follows the header, up or down.
    const gap = local ? before - local.getBoundingClientRect().top : 0;
    if (gap && !calm.matches) local.animate([{ transform: `translateY(${gap}px)` }, { transform: "none" }], { duration: 360, easing: "cubic-bezier(.23, 1, .32, 1)" });
}, { passive: true });

// The header and the bars take the color of what is under them: dark over the hall where the cars turn, light over the rest.
const head = $(".head");
const dock = $(".dock");
const halls = $$(".walk, .garage, .room");
// The page that follows the hall has round corners, so the bar waits until they have gone under it.
const over = (nodes, y) => nodes.some((node) => { const { top, bottom } = node.getBoundingClientRect(); return top <= y && bottom > y - 30; });
const tint = () => {
    const down = document.body.classList.contains("is-down");
    const dark = over(halls, (down ? 0 : head.offsetHeight) + (local && local.getBoundingClientRect().top <= (down ? 1 : head.offsetHeight + 1) ? local.offsetHeight : 0) + 1);
    dock.classList.toggle("is-dark", over([...halls, $(".foot")], window.innerHeight - 24));
    if (dark === document.body.classList.contains("on-dark")) return;
    document.body.classList.toggle("on-dark", dark);
    $('meta[name="theme-color"]').content = dark ? "#08090a" : "#f3f3f1";
};
let tinting = 0;
const askTint = () => { tinting ||= requestAnimationFrame(() => { tinting = 0; tint(); }); };
window.addEventListener("scroll", askTint, { passive: true });
window.addEventListener("resize", askTint);
askTint();

/* Search sheet: finds pages and cars, or picks a car for the comparison */
let sheet;
let onPick;
let taken = [];
let pickKind = "car";
const KINDS = [["car", t("Cars", "Coches")], ["bike", t("Motorcycles", "Motos")], ["scooter", t("E-scooters", "Patinetes")]];
const closeSheet = () => { sheet.close(); hold(false); };
const KIND_WORD = { Page: t("Page", "Página"), Brand: t("Brand", "Marca"), "Body style": t("Body style", "Carrocería"), Guide: t("Guide", "Guía"), Component: t("Guide", "Guía"), Comparison: t("Comparison", "Comparación"), "Motorcycle brand": t("Motorcycle brand", "Marca de motos"), "Motorcycle type": t("Type of motorcycle", "Tipo de moto"), Term: t("Glossary", "Glosario") };
function buildSheet() {
    sheet = document.createElement("dialog");
    sheet.className = "sheet";
    sheet.innerHTML = `<div class="sheet__top">${icon.search}<input type="text" role="combobox" aria-expanded="true" aria-controls="sheet-list" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button class="sheet__close" type="button" aria-label="${t("Close", "Cerrar")}">${icon.close}</button></div><div class="sheet__list" id="sheet-list" role="listbox"></div>`;
    document.body.append(sheet);
    const input = $("input", sheet);
    const list = $(".sheet__list", sheet);

    const select = (index) => {
        const hits = $$(".hit", list);
        hits.forEach((hit, i) => hit.setAttribute("aria-selected", String(i === index)));
        input.setAttribute("aria-activedescendant", hits[index]?.id || "");
        hits[index]?.scrollIntoView({ block: "nearest" });
    };
    input.addEventListener("input", () => fill(input.value));
    input.addEventListener("keydown", (event) => {
        const hits = $$(".hit", list);
        const at = hits.findIndex((hit) => hit.getAttribute("aria-selected") === "true");
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            select(event.key === "ArrowDown" ? Math.min(at + 1, hits.length - 1) : Math.max(at - 1, 0));
        } else if (event.key === "Enter") {
            event.preventDefault();
            (hits[at] || hits[0])?.click();
        }
    });
    $(".sheet__close", sheet).addEventListener("click", closeSheet);
    sheet.addEventListener("click", (event) => {
        if (event.target === sheet) closeSheet();
        const kind = event.target.closest("[data-kind]");
        if (kind) {
            pickKind = kind.dataset.kind;
            input.value = "";
            fill("");
        }
        const car = event.target.closest("[data-car]");
        if (car && onPick) {
            onPick(car.dataset.car);
            closeSheet();
        }
    });
    sheet.addEventListener("close", () => hold(false));
}

async function fill(text) {
    const list = $(".sheet__list", sheet);
    const query = plain(text);
    try {
        const [cars, pages] = await Promise.all([getAll(), onPick ? [] : getPages()]);
        const kindOf = (car) => car.kind || "car";
        const free = cars.filter((car) => !taken.includes(car.id) && (!onPick || query || kindOf(car) === pickKind));
        const carHit = (car) => {
            const inner = `<div class="hit__photo">${thumb(car)}</div><span>${onPick && !query ? car.model : car.name}<small>${styleOf(car)}${car.years ? `, ${span(car.years)}` : car.price === null ? "" : `, ${show("price", car)}`}</small></span>`;
            return onPick ? `<button class="hit" type="button" role="option" data-car="${car.id}">${inner}</button>` : `<a class="hit" role="option" href="${carUrl(car)}">${inner}${icon.arrow}</a>`;
        };
        // Every result has its picture: the logo of a brand, the car of a body style, the two cars of a comparison.
        const pageHit = ([kind, name, href, , image]) => `<a class="hit" role="option" href="${href}">${image ? `<div class="hit__photo${kind === "Brand" ? " hit__photo--logo" : ""}">${image.split(",").map((src) => `<img${src.includes("/studio/") ? ' class="cut"' : ""} src="${src}" alt="" loading="lazy" decoding="async">`).join("")}</div>` : `<div class="hit__photo hit__photo--icon">${icon.arrow}</div>`}<span>${name}<small>${KIND_WORD[kind]}</small></span>${icon.arrow}</a>`;
        const chips = (list, kind) => `<div class="sheet__chips sheet__chips--${kind}">${list.map(([, name, href, , image]) => `<a class="hit" role="option" href="${href}">${kind === "logos" ? `<img src="${image}" alt="" loading="lazy" decoding="async">` : ""}<span>${name}</span></a>`).join("")}</div>`;
        const of = (kind) => pages.filter((entry) => entry[0] === kind);
        let html;
        if (query) {
            const items = [...pages.map((entry) => [entry[0], entry[1], entry[3] || "", pageHit(entry)]), ...free.map((car) => [{ bike: "Motorcycle", scooter: "E-scooter" }[car.kind] || "Car", car.name, `${car.engine} ${styleOf(car)} ${car.styles.join(" ")} ${car.fuel} ${car.kind ? t("motorcycle motorbike", car.kind === "bike" ? "moto motocicleta" : "patinete vmp") : ""} ${car.years?.[0] < 1996 ? "classic vintage old motorcycles clasica clasicas antigua antiguas historica motos" : ""}`, carHit(car)])];
            html = search(text, items).slice(0, 40).join("");
            if (!html) {
                const close = near(text, items);
                if (close.length) html = `<p class="sheet__none">${t("We do not have", "No tenemos")} "${text.trim().replace(/[<>&"]/g, "")}". ${t("The closest:", "Lo más parecido:")}</p>${close.join("")}`;
            }
        } else {
            const lately = readSeen().map((id) => free.find((car) => car.id === id)).filter(Boolean);
            const again = lately.length ? `<h3>${t("Seen lately", "Vistos hace poco")}</h3>${lately.slice(0, onPick ? 4 : 3).map(carHit).join("")}` : "";
            if (onPick) {
                const groups = {};
                free.forEach((car) => (groups[car.brand] ||= []).push(car));
                html = `<div class="sheet__kinds chips" role="group" aria-label="${t("Kind of vehicle", "Tipo de vehículo")}">${KINDS.map(([key, name]) => `<button class="chip" type="button" data-kind="${key}" aria-pressed="${key === pickKind}">${name}</button>`).join("")}</div>${again}${Object.entries(groups).map(([brand, group]) => `<h3>${brand}</h3>${group.map(carHit).join("")}`).join("")}`;
            } else html = `${again}<h3>${t("Go to", "Ir a")}</h3>${of("Page").slice(0, 5).map(pageHit).join("")}<h3>${t("Car brands", "Marcas de coches")}</h3>${chips(of("Brand"), "logos")}<h3>${t("Motorcycle brands", "Marcas de motos")}</h3>${chips(of("Motorcycle brand"), "words")}<h3>${t("By type", "Por tipo")}</h3>${chips([...of("Body style"), ...of("Motorcycle type")], "words")}<h3>${t("Guides", "Guías")}</h3>${of("Guide").map(pageHit).join("")}`;
        }
        // The visitor may have typed more while the data was loading.
        if (query !== plain($("input", sheet).value)) return;
        list.innerHTML = html || `<p class="sheet__none">${t("Nothing matches", "No hay nada con")} "${text.replace(/[<>&"]/g, "")}". ${t("Try a brand or a shorter model name.", "Prueba con una marca o con un nombre más corto.")}</p>`;
        $$(".hit", list).forEach((hit, index) => { hit.id = `hit-${index}`; hit.tabIndex = -1; hit.setAttribute("aria-selected", String(index === 0 && Boolean(query))); });
        list.scrollTop = 0;
    } catch {
        list.innerHTML = `<p class="sheet__none">${t("The list did not load. Check your connection and try again.", "La lista no se ha cargado. Comprueba la conexión y prueba otra vez.")}</p>`;
    }
}

function openSheet({ pick = null, exclude = [], kind = "car" } = {}) {
    if (!sheet) buildSheet();
    pickKind = kind;
    onPick = pick;
    taken = exclude;
    const input = $("input", sheet);
    const label = pick ? t("Choose a vehicle", "Elige un vehículo") : t("Search the whole encyclopedia", "Busca en toda la enciclopedia");
    sheet.setAttribute("aria-label", label);
    input.setAttribute("aria-label", label);
    input.placeholder = pick ? t("Brand or model", "Marca o modelo") : t("A model, a brand, a word", "Un modelo, una marca, una palabra");
    input.value = "";
    hold(true);
    sheet.showModal();
    input.focus();
    fill("");
}
$$("[data-search]").forEach((button) => button.addEventListener("click", () => openSheet()));
document.addEventListener("keydown", (event) => {
    if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.target.closest("input, textarea, select, dialog")) {
        event.preventDefault();
        openSheet();
    }
});

/* Shortlist: up to three cars, kept for this visit only */
const KEY = "shortlist";
const MAX = 3;
const onComparePage = document.querySelector('[data-stage="compare"]');
const readList = () => {
    try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { return []; }
};
let tray;
async function drawTray(message = "") {
    const ids = readList();
    $$("[data-add]").forEach((button) => {
        const on = ids.includes(button.dataset.add);
        button.setAttribute("aria-pressed", String(on));
        if (button.classList.contains("add")) (button.querySelector("span") || button).textContent = on ? t("Added", "Añadido") : t("Compare", "Comparar");
    });
    document.dispatchEvent(new CustomEvent("shortlist", { detail: ids }));
    const door = $('[data-dock="compare"]');
    if (ids.length) door.dataset.count = ids.length;
    else delete door.dataset.count;
    if (onComparePage) return;
    document.body.classList.toggle("has-tray", ids.length > 0);
    if (!ids.length) {
        // It goes down the way it came up; the next shortlist gets a new one.
        const old = tray;
        tray = null;
        if (!old) return;
        old.inert = true;
        if (calm.matches) old.remove();
        else old.animate([{ transform: "none" }, { transform: "translateY(100%)" }], { duration: 240, easing: "cubic-bezier(.4, 0, 1, 1)", fill: "forwards" }).finished.finally(() => old.remove());
        return;
    }
    const cars = (await getAll()).filter((car) => ids.includes(car.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    if (!tray) {
        tray = document.createElement("aside");
        tray.className = "tray";
        tray.setAttribute("aria-label", t("Your shortlist", "Tu lista corta"));
        document.body.append(tray);
    }
    tray.innerHTML = `<div class="wrap tray__in"><ul>${cars.map((car) => `<li>${thumb(car)}<span><i>${car.brand} </i>${car.model}</span><button type="button" data-untray="${car.id}" aria-label="${t("Remove", "Quitar")} ${car.name}">${icon.close}</button></li>`).join("")}</ul><p class="tray__say" role="status">${message || (cars.length === 1 ? t("Add one more to compare.", "Añade otro para comparar.") : "")}</p>${cars.length > 1 ? `<a class="btn" href="${compareLink(cars)}">${t(`Compare<span> the ${cars.length}</span>`, `Comparar<span> los ${cars.length}</span>`)}${icon.arrow}</a>` : ""}</div>`;
}
function toggle(id) {
    const ids = readList();
    const at = ids.indexOf(id);
    if (at >= 0) ids.splice(at, 1);
    else if (ids.length >= MAX) return drawTray(t("Three is the limit. Remove one first.", "El límite son tres. Quita uno antes."));
    else ids.push(id);
    try { sessionStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* Private mode: the shortlist simply does not persist. */ }
    return drawTray();
}
document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-add], [data-untray]");
    if (button) toggle(button.dataset.add || button.dataset.untray);
});
window.addEventListener("pageshow", () => drawTray());

/* The cars someone has looked at, the last one first. They stay in the browser and only help to find them again. */
const SEEN = "seen";
const readSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN)) || []; } catch { return []; } };
const lookedAt = $(".car-page .local [data-add]")?.dataset.add;
if (lookedAt) try { localStorage.setItem(SEEN, JSON.stringify([lookedAt, ...readSeen().filter((id) => id !== lookedAt)].slice(0, 8))); } catch { /* Private mode: nothing is kept. */ }

/* Two places for two cars (js/match.js): each one opens the list of cars, and the button goes to the comparison */
document.addEventListener("click", (event) => {
    const spot = event.target.closest("[data-match-slot]");
    if (!spot || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const box = spot.closest("[data-match]");
    const index = Number(spot.dataset.matchSlot);
    const chosen = $$("[data-match-slot]", box).map((node) => node.dataset.matchCar || null);
    openSheet({
        exclude: chosen.filter(Boolean), kind: box.dataset.match || "car",
        pick: async (id) => {
            const [{ place, matchUrl }, cars] = await Promise.all([import("./match.js"), getAll()]);
            chosen[index] = id;
            const pair = chosen.map((entry) => cars.find((car) => car.id === entry) || null);
            const holder = document.createElement("template");
            holder.innerHTML = place(pair[index], index);
            const node = holder.content.firstElementChild;
            spot.replaceWith(node);
            appear(node.querySelector("img"));
            const go = $("[data-match-go]", box);
            go.setAttribute("href", matchUrl(pair).replaceAll("&amp;", "&"));
            (pair.every(Boolean) ? go : $("[data-match-slot]:not([data-match-car])", box)).focus({ preventScroll: true });
        }
    });
});

/* Page helpers */
// The link to the other language keeps the cars or the filters in the address.
const ASKED = "language-asked";
const asked = () => { try { localStorage.setItem(ASKED, "1"); } catch { /* Private mode: the note may show again. */ } };
$$("[data-language]").forEach((link) => link.addEventListener("click", () => { asked(); link.href = link.href.split(/[?#]/)[0] + window.location.search + (/#(rank|cost|specs|rivals|sources|models|results|room|fit|know|faq|living|figures|which|fits|details)$/.exec(window.location.hash)?.[0] || ""); }));

// An English page read in a browser set to Spanish says once that it is also in Spanish. It never changes the page by itself.
function speaksSpanish() {
    const twin = $("[data-language]");
    let seen = true;
    try { seen = localStorage.getItem(ASKED); } catch { /* Without storage it would show on every page, so it stays out. */ }
    // The shortlist needs the same place, and it goes first.
    if (es || seen || !twin || !/^es\b/i.test(navigator.language) || readList().length) return;
    const note = document.createElement("aside");
    note.className = "speaks";
    note.lang = "es";
    note.setAttribute("aria-label", "Idioma");
    note.innerHTML = `<p>También está en español.</p><button class="btn" type="button">Ver en español</button><button class="speaks__close" type="button" aria-label="Cerrar">${icon.close}</button>`;
    const [go, close] = $$("button", note);
    go.addEventListener("click", () => twin.click());
    close.addEventListener("click", () => { asked(); note.hidden = true; });
    document.addEventListener("shortlist", ({ detail }) => { if (detail.length) note.hidden = true; });
    document.body.append(note);
}
speaksSpanish();

$$("[data-year]").forEach((node) => { node.textContent = new Date().getFullYear(); });

// The list of brands: by name, by country and in the order you want.
const makers = $("[data-makers]");
if (makers) {
    const cards = $$(":scope > a", makers);
    const input = $("[data-filter]");
    const lands = $$("[data-land]");
    const order = $("[data-order-by]");
    const by = { name: () => 0, price: (a, b) => a.dataset.price - b.dataset.price, count: (a, b) => b.dataset.count - a.dataset.count };
    const draw = () => flow(() => cards, () => {
        const query = plain(input.value).replace(/ /g, "");
        const land = lands.find((chip) => chip.getAttribute("aria-pressed") === "true").dataset.land;
        let left = 0;
        cards.forEach((card) => {
            card.hidden = !(plain(card.dataset.name).replace(/ /g, "").includes(query) && (!land || card.dataset.of === land));
            left += !card.hidden;
        });
        makers.append(...[...cards].sort((a, b) => by[order.value](a, b) || cards.indexOf(a) - cards.indexOf(b)));
        $("[data-none]").hidden = left > 0;
        $("[data-left]").textContent = left === 1 ? t("1 brand", "1 marca") : t(`${left} brands`, `${left} marcas`);
    });
    input.addEventListener("input", draw);
    order.addEventListener("change", draw);
    lands.forEach((chip) => chip.addEventListener("click", () => { lands.forEach((other) => other.setAttribute("aria-pressed", String(other === chip))); draw(); }));
}

const sortBy = (table, button, down) => {
    const cell = button.closest("th");
    const up = down !== undefined ? !down : cell.getAttribute("aria-sort") ? cell.getAttribute("aria-sort") !== "ascending" : ["price", "sec"].includes(button.dataset.sort);
    $$("[aria-sort]", table).forEach((node) => node.removeAttribute("aria-sort"));
    cell.setAttribute("aria-sort", up ? "ascending" : "descending");
    const column = cell.cellIndex;
    const value = (row) => { const raw = row.cells[column].dataset.value; return raw === "" ? null : Number(raw); };
    // Cars without the figure always go last.
    const rows = $$("tbody tr", table);
    flow(() => rows, () => [...rows].sort((a, b) => {
        const [x, y] = [value(a), value(b)];
        if (x === null || y === null) return (x === null) - (y === null);
        return up ? x - y : y - x;
    }).forEach((row) => table.tBodies[0].append(row)));
};
$$("[data-sortable]").forEach((table) => table.addEventListener("click", (event) => {
    const button = event.target.closest("[data-sort]");
    if (button) sortBy(table, button);
}));
// On a phone each car shows one figure beside its name. The chips over the list choose which one, and put the best first.
$$("[data-picks]").forEach((group) => group.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-pick-figure]");
    if (!chip) return;
    const box = group.nextElementSibling;
    const key = chip.dataset.pickFigure;
    $$("[data-pick-figure]", group).forEach((other) => other.setAttribute("aria-pressed", String(other === chip)));
    box.dataset.figure = key;
    const button = $(`[data-sort="${key}"]`, box);
    if (button) sortBy($("table", box), button, !["price", "sec"].includes(key));
}));

$$("[data-all]").forEach((button) => button.addEventListener("click", () => {
    const box = button.previousElementSibling;
    flow(() => $$("tbody tr", box), () => {
        box.classList.remove("is-short");
        button.remove();
    });
    $("tbody tr:nth-child(13) a", box)?.focus({ preventScroll: true });
}));

// Opening a question pushes the rest of the page down, and closing it brings it back, instead of a jump.
document.addEventListener("click", (event) => {
    const box = event.target.closest(".faq summary")?.parentElement;
    if (!box) return;
    event.preventDefault();
    const rest = [];
    for (let node = box; node && node !== document.body; node = node.parentElement) {
        for (let next = node.nextElementSibling; next; next = next.nextElementSibling) if (!next.matches("script, dialog, .tray, .speaks") && getComputedStyle(next).position !== "sticky") rest.push(next);
    }
    // Two columns side by side do not push each other.
    flow(() => rest, () => { box.open = !box.open; }, { time: 380, far: Infinity });
});

// Links to a part of the same page go there with a smooth scroll. Only while the click lasts: the browser still restores positions at once.
document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || calm.matches || link.matches(".skip")) return;
    const root = document.documentElement;
    root.style.scrollBehavior = "smooth";
    const stop = () => { root.style.scrollBehavior = ""; };
    if ("onscrollend" in window) window.addEventListener("scrollend", stop, { once: true });
    setTimeout(stop, 1200);
});

// Photos that load later come up softly instead of popping in.
if (!calm.matches) document.addEventListener("load", (event) => {
    const image = event.target;
    if (image.tagName === "IMG" && image.loading === "lazy" && !image.closest(".sheet")) image.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: "ease-out" });
}, true);

/* The full screen 3D view. Its code only loads when someone opens it. Without JavaScript the link goes to the model on Sketchfab. */
const openTurn = async (ids) => (await import("./turn.js")).openTurn(ids);
document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-turn]");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    openTurn(link.dataset.turn.split(","));
});
// The address of a car with #3d at the end opens straight in 3D, so it can be shared.
const own = window.location.hash === "#3d" && $("[data-turn]");
if (own) openTurn(own.dataset.turn.split(","));

/* Which part of the page you are reading, for the bar at the top of the long ones and the index of the guides */
const lists = $$("[data-local], [data-toc]");
if (lists.length) {
    let waiting = false;
    let last = "";
    const read = () => {
        waiting = false;
        const line = window.innerHeight * .36;
        const links = $$("a", lists[0]).filter((link) => document.getElementById(link.hash.slice(1)));
        let on = "";
        links.forEach((link) => { if (document.getElementById(link.hash.slice(1)).getBoundingClientRect().top < line) on = link.hash; });
        if (on === last) return;
        last = on;
        lists.forEach((list) => {
            $$("[aria-current]", list).forEach((link) => link.removeAttribute("aria-current"));
            const link = on && $(`a[href="${on}"]`, list);
            if (link) link.setAttribute("aria-current", "true");
            // Only the row of links moves, never the page.
            if (list.matches("[data-local]")) list.scrollTo({ left: link ? link.offsetLeft - list.offsetLeft - 24 : 0, behavior: calm.matches ? "auto" : "smooth" });
        });
    };
    const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(read); } };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    read();
}

// The list that jumps to another car or brand closes like any menu.
const hop = $("[data-hop]");
if (hop) {
    document.addEventListener("click", (event) => { if (hop.open && !event.target.closest("[data-hop]")) hop.open = false; });
    document.addEventListener("keydown", (event) => { if (event.key === "Escape" && hop.open) { hop.open = false; $("summary", hop).focus(); } });
    hop.addEventListener("focusout", (event) => { if (hop.open && event.relatedTarget && !hop.contains(event.relatedTarget)) hop.open = false; });
}

const form = $("[data-contact]");
form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const body = `${data.message}\n\n${data.name}\n${data.email}`;
    window.location.href = `mailto:contact@enginestarters.org?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(body)}`;
    $("[data-contact-status]").textContent = t("Your email app should now show the draft. If nothing opened, write to contact@enginestarters.org.", "Tu programa de correo debería mostrar ya el borrador. Si no se ha abierto nada, escribe a contact@enginestarters.org.");
});

// The charts wait for you to get to them.
watch();

export { $, $$, load, hold, getCars, getAll, openSheet, compareUrl, compareLink, readList, readSeen, toggle };
