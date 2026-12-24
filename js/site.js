// Behaviour shared by every page: menu, search, car picker, shortlist and small page helpers.
import { carSvg } from "./profile.js";
import { icon } from "./icons.js";
import { show } from "./specs.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* Data, fetched once and only when something needs it */
const load = (file) => fetch(file).then((response) => {
    if (!response.ok) throw new Error(`${file}: ${response.status}`);
    return response.json();
});
let carsPromise;
let pagesPromise;
const getCars = () => (carsPromise ||= load("/data/cars.json").catch((error) => { carsPromise = null; throw error; }));
const getPages = () => (pagesPromise ||= load("/data/pages.json").catch((error) => { pagesPromise = null; throw error; }));
const compareUrl = (cars) => `/subPages/car-comparison.html?${cars.map((car, index) => `c${index + 1}b=${car.b}&c${index + 1}m=${car.m}`).join("&")}`;

/* Mobile menu */
const nav = $("#nav");
const menuButton = $("[data-menu]");
function setMenu(open) {
    nav.classList.toggle("is-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.innerHTML = open ? `${icon.close}<span class="tool__label">Close</span>` : `${icon.menu}<span class="tool__label">Menu</span>`;
    document.documentElement.style.overflow = open ? "hidden" : "";
}
menuButton.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
window.matchMedia("(min-width: 1101px)").addEventListener("change", (event) => event.matches && setMenu(false));

/* Search sheet: finds pages and cars, or picks a car for the comparison */
const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const STYLE = { hatch: "Hatchback", sedan: "Sedan", suv: "SUV", offroad: "Off-road SUV", pickup: "Pickup", minivan: "Minivan", sports: "Sports car", coupe: "Coupe", convertible: "Convertible" };

function score(query, title, extra = "") {
    const name = plain(title);
    const tight = name.replace(/ /g, "");
    const all = `${name} ${tight} ${plain(extra)}`;
    if (!query.split(" ").every((word) => all.includes(word)) && !tight.includes(query.replace(/ /g, ""))) return 0;
    if (name === query || tight === query.replace(/ /g, "")) return 5;
    if (name.startsWith(query)) return 4;
    if (name.split(" ").some((word) => word.startsWith(query.split(" ")[0]))) return 3;
    return 1;
}

let sheet;
let onPick;
let taken = [];
function buildSheet() {
    sheet = document.createElement("dialog");
    sheet.className = "sheet";
    sheet.innerHTML = `<div class="sheet__top">${icon.search}<input type="text" role="combobox" aria-expanded="true" aria-controls="sheet-list" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button class="sheet__close" type="button" aria-label="Close">${icon.close}</button></div><div class="sheet__list" id="sheet-list" role="listbox"></div>`;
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
    $(".sheet__close", sheet).addEventListener("click", () => sheet.close());
    sheet.addEventListener("click", (event) => {
        if (event.target === sheet) sheet.close();
        const car = event.target.closest("[data-car]");
        if (car && onPick) {
            onPick(car.dataset.car);
            sheet.close();
        }
    });
    sheet.addEventListener("close", () => { document.documentElement.style.overflow = ""; });
}

async function fill(text) {
    const list = $(".sheet__list", sheet);
    const query = plain(text);
    try {
        const [cars, pages] = await Promise.all([getCars(), onPick ? [] : getPages()]);
        const rank = (items, name, extra) => items.map((item) => [score(query, name(item), extra(item)), item]).filter(([value]) => value).sort((a, b) => b[0] - a[0]).map(([, item]) => item);
        const free = cars.filter((car) => !taken.includes(car.id));
        const foundCars = query ? rank(free, (car) => car.name, (car) => `${car.model} ${car.engine} ${STYLE[car.shape]}`).slice(0, 40) : onPick ? free : [];
        const foundPages = onPick ? [] : query ? rank(pages, (entry) => entry[1], (entry) => entry[0]).slice(0, 8) : pages.filter((entry) => entry[0] === "Body style" || entry[0] === "Guide");
        const carHit = (car) => {
            const inner = `<div class="hit__draw" style="--len:${car.L || 0}">${car.L ? carSvg(car.shape, car.L, car.H, { colour: "ink" }) : ""}</div><span>${onPick && !query ? car.model : car.name}<small>${STYLE[car.shape]}, ${show("price", car)}</small></span>`;
            return onPick ? `<button class="hit" type="button" role="option" data-car="${car.id}">${inner}</button>` : `<a class="hit" role="option" href="${compareUrl([car])}">${inner}${icon.arrow}</a>`;
        };
        const pageHit = ([kind, name, href]) => `<a class="hit" role="option" href="${href}"><span>${name}<small>${kind}</small></span>${icon.arrow}</a>`;
        let html = foundPages.map(pageHit).join("");
        if (onPick && !query) {
            const groups = Object.groupBy ? Object.groupBy(foundCars, (car) => car.brand) : foundCars.reduce((all, car) => ({ ...all, [car.brand]: [...(all[car.brand] || []), car] }), {});
            html = Object.entries(groups).map(([brand, group]) => `<h3>${brand}</h3>${group.map(carHit).join("")}`).join("");
        } else {
            html += foundCars.map(carHit).join("");
        }
        // The visitor may have typed more while the data was loading.
        if (query !== plain($("input", sheet).value)) return;
        list.innerHTML = html || `<p class="sheet__none">Nothing matches "${text.replace(/[<>&"]/g, "")}". Try a brand or a shorter model name.</p>`;
        $$(".hit", list).forEach((hit, index) => { hit.id = `hit-${index}`; hit.tabIndex = -1; hit.setAttribute("aria-selected", String(index === 0 && Boolean(query))); });
        list.scrollTop = 0;
    } catch {
        list.innerHTML = '<p class="sheet__none">The list did not load. Check your connection and try again.</p>';
    }
}

function openSheet({ pick = null, exclude = [] } = {}) {
    if (!sheet) buildSheet();
    onPick = pick;
    taken = exclude;
    const input = $("input", sheet);
    const label = pick ? "Choose a car" : "Search cars, brands and guides";
    sheet.setAttribute("aria-label", label);
    input.setAttribute("aria-label", label);
    input.placeholder = pick ? "Brand or model" : "Car, brand or guide";
    input.value = "";
    document.documentElement.style.overflow = "hidden";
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
        if (button.classList.contains("add")) button.textContent = on ? "Added" : "Compare";
    });
    document.dispatchEvent(new CustomEvent("shortlist", { detail: ids }));
    if (onComparePage) return;
    document.body.classList.toggle("has-tray", ids.length > 0);
    if (!ids.length) {
        tray?.remove();
        tray = null;
        return;
    }
    const cars = (await getCars()).filter((car) => ids.includes(car.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    if (!tray) {
        tray = document.createElement("aside");
        tray.className = "tray";
        tray.setAttribute("aria-label", "Your shortlist");
        document.body.append(tray);
    }
    tray.innerHTML = `<div class="wrap tray__in"><ul>${cars.map((car) => `<li><span><i>${car.brand} </i>${car.model}</span><button type="button" data-untray="${car.id}" aria-label="Remove ${car.name}">${icon.close}</button></li>`).join("")}</ul><p class="tray__say" role="status">${message || (cars.length === 1 ? "Add one more to compare." : "")}</p>${cars.length > 1 ? `<a class="btn" href="${compareUrl(cars)}">Compare ${cars.length} cars${icon.arrow}</a>` : ""}</div>`;
}
function toggle(id) {
    const ids = readList();
    const at = ids.indexOf(id);
    if (at >= 0) ids.splice(at, 1);
    else if (ids.length >= MAX) return drawTray("Three is the limit. Remove one first.");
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
$$("[data-year]").forEach((node) => { node.textContent = new Date().getFullYear(); });

const filter = $("[data-filter]");
filter?.addEventListener("input", () => {
    const query = plain(filter.value).replace(/ /g, "");
    let left = 0;
    $$("[data-logos] .logo").forEach((logo) => {
        const match = plain(logo.dataset.name).replace(/ /g, "").includes(query);
        logo.hidden = !match;
        left += match;
    });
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
    $$("tbody tr", table).sort((a, b) => {
        const [x, y] = [value(a), value(b)];
        if (x === null || y === null) return (x === null) - (y === null);
        return up ? x - y : y - x;
    }).forEach((row) => table.tBodies[0].append(row));
}));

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
    $("[data-contact-status]").textContent = "Your email app should now show the draft. If nothing opened, write to contact@enginestarters.org.";
});

export { $, $$, getCars, openSheet, compareUrl, readList, toggle };
