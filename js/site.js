// Behaviour shared by every page: menu, search, car picker, shortlist and small page helpers.
import { thumb, carUrl } from "./photo.js";
import { icon } from "./icons.js";
import { show } from "./specs.js";
import { search, plain, STYLE } from "./search.js";
import { es, t, base } from "./lang.js";
import { flow, calm } from "./flow.js";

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
const getPages = () => (pagesPromise ||= load(t("/data/pages.json", "/data/pages-es.json")).catch((error) => { pagesPromise = null; throw error; }));
const compareUrl = (cars) => `${base}/subPages/car-comparison.html?${cars.map((car, index) => `c${index + 1}b=${car.b}&c${index + 1}m=${car.m}`).join("&")}`;

// While a panel is open the page behind stays still, and it does not get wider when the scrollbar goes.
function hold(on) {
    const root = document.documentElement;
    root.style.paddingRight = on ? `${window.innerWidth - root.clientWidth}px` : "";
    root.style.overflow = on ? "hidden" : "";
}

/* Mobile menu */
const nav = $("#nav");
const menuButton = $("[data-menu]");
function setMenu(open) {
    if (open === nav.classList.contains("is-open")) return;
    nav.classList.toggle("is-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.innerHTML = open ? `${icon.close}<span class="tool__label">${t("Close", "Cerrar")}</span>` : `${icon.menu}<span class="tool__label">${t("Menu", "Menú")}</span>`;
    hold(open);
}
menuButton.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
window.matchMedia("(min-width: 1101px)").addEventListener("change", (event) => event.matches && setMenu(false));

/* Search sheet: finds pages and cars, or picks a car for the comparison */
let sheet;
let onPick;
let taken = [];
const closeSheet = () => { sheet.close(); hold(false); };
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
        const car = event.target.closest("[data-car]");
        if (car && onPick) {
            onPick(car.dataset.car);
            closeSheet();
        }
    });
    sheet.addEventListener("close", () => hold(false));
}

const KIND = { Page: "Página", Brand: "Marca", "Body style": "Carrocería", Guide: "Guía", Component: "Componente" };
async function fill(text) {
    const list = $(".sheet__list", sheet);
    const query = plain(text);
    try {
        const [cars, pages] = await Promise.all([getCars(), onPick ? [] : getPages()]);
        const free = cars.filter((car) => !taken.includes(car.id));
        const carHit = (car) => {
            const inner = `<div class="hit__photo">${thumb(car)}</div><span>${onPick && !query ? car.model : car.name}<small>${STYLE[car.shape]}, ${show("price", car)}</small></span>`;
            return onPick ? `<button class="hit" type="button" role="option" data-car="${car.id}">${inner}</button>` : `<a class="hit" role="option" href="${carUrl(car)}">${inner}${icon.arrow}</a>`;
        };
        const pageHit = ([kind, name, href]) => `<a class="hit" role="option" href="${href}"><span>${name}<small>${es ? KIND[kind] : kind}</small></span>${icon.arrow}</a>`;
        let html;
        if (query) {
            const items = [...pages.map((entry) => [entry[0], entry[1], entry[3] || "", pageHit(entry)]), ...free.map((car) => ["Car", car.name, `${car.engine} ${STYLE[car.shape]} ${car.styles.join(" ")} ${car.fuel}`, carHit(car)])];
            html = search(text, items).slice(0, 40).join("");
        } else if (onPick) {
            const groups = {};
            free.forEach((car) => (groups[car.brand] ||= []).push(car));
            html = Object.entries(groups).map(([brand, group]) => `<h3>${brand}</h3>${group.map(carHit).join("")}`).join("");
        } else {
            html = pages.filter((entry) => ["Page", "Body style", "Guide"].includes(entry[0])).map(pageHit).join("");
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

function openSheet({ pick = null, exclude = [] } = {}) {
    if (!sheet) buildSheet();
    onPick = pick;
    taken = exclude;
    const input = $("input", sheet);
    const label = pick ? t("Choose a car", "Elige un coche") : t("Search cars, brands and guides", "Busca coches, marcas y guías");
    sheet.setAttribute("aria-label", label);
    input.setAttribute("aria-label", label);
    input.placeholder = pick ? t("Brand or model", "Marca o modelo") : t("Car, brand or guide", "Coche, marca o guía");
    input.value = "";
    hold(true);
    sheet.showModal();
    input.focus();
    fill("");
}
$$("[data-search]").forEach((button) => button.addEventListener("click", () => { setMenu(false); openSheet(); }));
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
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
        if (button.classList.contains("add")) button.textContent = on ? t("Added", "Añadido") : t("Compare", "Comparar");
    });
    document.dispatchEvent(new CustomEvent("shortlist", { detail: ids }));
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
    const cars = (await getCars()).filter((car) => ids.includes(car.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    if (!tray) {
        tray = document.createElement("aside");
        tray.className = "tray";
        tray.setAttribute("aria-label", t("Your shortlist", "Tu lista corta"));
        document.body.append(tray);
    }
    tray.innerHTML = `<div class="wrap tray__in"><ul>${cars.map((car) => `<li><span><i>${car.brand} </i>${car.model}</span><button type="button" data-untray="${car.id}" aria-label="${t("Remove", "Quitar")} ${car.name}">${icon.close}</button></li>`).join("")}</ul><p class="tray__say" role="status">${message || (cars.length === 1 ? t("Add one more to compare.", "Añade otro para comparar.") : "")}</p>${cars.length > 1 ? `<a class="btn" href="${compareUrl(cars)}">${t(`Compare ${cars.length} cars`, `Comparar ${cars.length} coches`)}${icon.arrow}</a>` : ""}</div>`;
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

/* Page helpers */
// The link to the other language keeps the cars or the filters in the address.
const ASKED = "language-asked";
const asked = () => { try { localStorage.setItem(ASKED, "1"); } catch { /* Private mode: the note may show again. */ } };
$$("[data-language]").forEach((link) => link.addEventListener("click", () => { asked(); link.href = link.href.split(/[?#]/)[0] + window.location.search + (/#(rank|cost|specs|rivals|sources|models|results)$/.exec(window.location.hash)?.[0] || ""); }));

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
    note.innerHTML = `<p>Esta página también está en español.</p><button class="btn" type="button">Ver en español</button><button class="speaks__close" type="button" aria-label="Cerrar">${icon.close}</button>`;
    const [go, close] = $$("button", note);
    go.addEventListener("click", () => twin.click());
    close.addEventListener("click", () => { asked(); note.hidden = true; });
    document.addEventListener("shortlist", ({ detail }) => { if (detail.length) note.hidden = true; });
    document.body.append(note);
}
speaksSpanish();

$$("[data-year]").forEach((node) => { node.textContent = new Date().getFullYear(); });

const filter = $("[data-filter]");
filter?.addEventListener("input", () => {
    const query = plain(filter.value).replace(/ /g, "");
    let left = 0;
    const logos = $$("[data-logos] > a");
    flow(() => logos, () => logos.forEach((logo) => {
        const match = plain(logo.dataset.name).replace(/ /g, "").includes(query);
        logo.hidden = !match;
        left += match;
    }));
    $("[data-none]").hidden = left > 0;
});

$$("[data-sortable]").forEach((table) => table.addEventListener("click", (event) => {
    const button = event.target.closest("[data-sort]");
    if (!button) return;
    const cell = button.closest("th");
    const up = cell.getAttribute("aria-sort") ? cell.getAttribute("aria-sort") !== "ascending" : ["price", "sec"].includes(button.dataset.sort);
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

const toc = $("[data-toc]");
if (toc) {
    const links = $$("a", toc);
    const seen = new IntersectionObserver((entries) => entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
        links.forEach((link) => (link.hash === `#${entry.target.id}` ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current")));
    }), { rootMargin: "-15% 0px -70% 0px" });
    links.forEach((link) => seen.observe(document.getElementById(link.hash.slice(1))));
}

const form = $("[data-contact]");
form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const body = `${data.message}\n\n${data.name}\n${data.email}`;
    window.location.href = `mailto:contact@enginestarters.org?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(body)}`;
    $("[data-contact-status]").textContent = t("Your email app should now show the draft. If nothing opened, write to contact@enginestarters.org.", "Tu programa de correo debería mostrar ya el borrador. Si no se ha abierto nada, escribe a contact@enginestarters.org.");
});

export { $, $$, load, hold, getCars, openSheet, compareUrl, readList, toggle };
