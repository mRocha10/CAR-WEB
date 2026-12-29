// The menu. On a wide screen each door of the header opens a panel under it; on the rest a sheet comes up from the foot with the same contents, one level at a time.
// site.js brings it in when someone reaches for the menu. Without it every door is a plain link.
import { $, $$, load, hold, getAll, readSeen } from "./site.js";
import { thumb, cutOf, carUrl } from "./photo.js";
import { show } from "./specs.js";
import { plain } from "./search.js";
import { icon } from "./icons.js";
import { matcher } from "./match.js";
import { t } from "./lang.js";
import { at } from "./paths.js";
import { calm } from "./flow.js";

let promise;
const getMenu = () => (promise ||= load(t("/data/menu.json", "/data/menu-es.json")).catch((error) => { promise = null; throw error; }));
const shot = (id, size = "card") => `/images/cars/${id.replace(".", "-")}-${size}.webp`;
const picture = (src, w = 360, h = 240) => `<img src="${src}" width="${w}" height="${h}" alt="" loading="lazy" decoding="async">`;
// A car without its background. big: for the pictures wider than 480 pixels.
const car = (id, pose, big = false) => `<img class="cut" src="${cutOf({ id }, pose, !big)}" width="${big ? 960 : 480}" height="${big ? 540 : 270}" alt="" loading="lazy" decoding="async">`;
const logo = (slug) => `<img class="plate" src="/images/logos/${slug}.webp" alt="" loading="lazy" decoding="async">`;
const amount = (n) => `${n} ${n === 1 ? t("car", "coche") : t("cars", "coches")}`;
const more = (href, label) => `<a class="more" href="${href}">${label}${icon.arrow}</a>`;
const isHere = (href) => (href.split("#")[0] === window.location.pathname ? ' aria-current="page"' : "");

const aboutBrand = (brand) => `${amount(brand.count)}, ${t("from", "desde")} ${brand.from}`;
const in3d = (brand) => (brand.room ? t("All of them in 3D, together in one room", "Todos en 3D y juntos en una sala") : brand.turned === brand.count ? t("In 3D", "En 3D") : brand.turned ? t(`${brand.turned} of them in 3D`, `${brand.turned} de ellos en 3D`) : t("With real photos", "Con fotos reales"));
// The addresses in the menu data are already in the language of the page. The ones written here go through at().
const brandUrl = (slug) => at(`/cars/${slug}/`);
const typeUrl = (slug) => at(`/cars/types/${slug}/`);
const TURN = (menu) => [
    [`${at("/cars/3d/")}#cars`, shot(menu.star, "card"), t(`${menu.turned} cars to turn around`, `${menu.turned} coches para girarlos`), t("Drag one, change its color, switch its lights.", "Arrástralo, cámbiale el color, enciende sus luces.")],
    [`${at("/cars/3d/")}#rooms`, `/images/room/${menu.hall}.webp`, t("A whole brand in one room", "Una marca entera en una sala"), t(`${menu.rooms} brands, every car under its own light.`, `${menu.rooms} marcas, cada coche bajo su luz.`)],
    [`${at("/cars/3d/")}#scale`, shot(menu.scale, "card"), t("Two at the same scale", "Dos a la misma escala"), t("Turn one and the other follows.", "Gira uno y el otro le sigue.")]
];

/* ---------- The panels of the header ---------- */

const link = (href, name) => `<a href="${href}"${isHere(href)}>${name}</a>`;
const words = (title, list) => `<div class="mega__words"><h2>${title}</h2><p>${list.join("")}</p></div>`;
const tile = ({ url, name, image, count }) => `<li><a href="${url}"${isHere(url)}><span class="photo">${picture(image, 360, 240)}</span><b>${name}</b><small>${count}</small></a></li>`;
const card = ({ url, image, name, line, cut }) => `<li><a href="${url}"${isHere(url)}><span class="photo">${cut ? `<img class="cut" src="${image}" width="480" height="270" alt="" loading="lazy" decoding="async">` : picture(image, 640, 427)}</span><b>${name}</b><small>${line}</small></a></li>`;
const pairList = (menu) => `<ul class="mega__pairs">${menu.pairs.map((pair) => `<li><a href="${pair.url}"${isHere(pair.url)}><span class="photo photo--two">${pair.images.map((src) => `<img class="${src.includes("/studio/") ? "cut" : "shot"}" src="${src}" width="480" height="270" alt="" loading="lazy" decoding="async">`).join("")}</span><b>${pair.name}</b></a></li>`).join("")}</ul>`;
const shapes = (menu) => menu.types.map((type) => `<li><a href="${typeUrl(type.slug)}"${isHere(typeUrl(type.slug))}><span class="photo">${car(type.face, "s")}</span><b>${type.name}</b><small>${amount(type.count)}</small></a></li>`).join("");

const PANELS = {
    cars(menu) {
        const face = menu.brands.find((brand) => isHere(brandUrl(brand.slug))) || menu.brands.find((brand) => brand.slug === menu.hall);
        return `<div class="mega__in mega__in--brands"><div><ul class="mega__index">${menu.brands.map((brand) => `<li><a href="${brandUrl(brand.slug)}" data-face="${brand.slug}"${isHere(brandUrl(brand.slug))}>${brand.name}</a></li>`).join("")}</ul>${words(t("Body styles", "Carrocerías"), menu.types.map((type) => link(typeUrl(type.slug), type.name)))}</div><div><a class="mega__face" data-mega-face href="${brandUrl(face.slug)}">${faceOf(face)}</a><p class="mega__more">${more(at("/cars/"), t("All about cars", "Todo sobre coches"))}${more(at("/cars/find/"), t("Find your car by budget", "Busca tu coche por presupuesto"))}${more(at("/cars/3d/"), t(`${menu.turned} cars in 3D`, `${menu.turned} coches en 3D`))}</p></div></div>`;
    },
    bikes: (menu) => `<div class="mega__in mega__in--kinds"><ul class="mega__tiles">${menu.bikes.types.map(tile).join("")}</ul><div>${words(t("Brands", "Marcas"), menu.bikes.brands.map((brand) => link(brand.url, brand.name)))}<p class="mega__more">${more(at("/motorcycles/"), t(`All ${menu.bikes.count} motorcycles`, `Las ${menu.bikes.count} motos`))}${more(at("/motorcycles/classics/"), t("A century of motorcycles", "Un siglo de motos"))}${more(at("/motorcycles/licenses/"), t("Which license you need", "Qué carnet necesitas"))}</p></div></div>`,
    scooters: (menu) => `<div class="mega__in"><ul class="mega__cards mega__cards--four">${menu.scooters.map(card).join("")}</ul></div>`,
    used: (menu) => `<div class="mega__in"><ul class="mega__cards mega__cards--four">${menu.used.map(card).join("")}</ul></div>`,
    compare: (menu) => `<div class="mega__in mega__in--compare"><div><h2>${t("Any two, whatever they are", "Los dos que quieras, sean lo que sean")}</h2>${matcher()}</div><div><h2>${t("Or start from one of these", "O empieza por una de estas")}</h2>${pairList(menu)}</div></div>`,
    guides: (menu) => `<div class="mega__in mega__in--guides"><div><h2>${t("Buy and look after", "Comprar y cuidar")}</h2><ul class="mega__guides">${menu.guides.map((guide) => reading(guide)).join("")}</ul></div><div><h2>${t("Learn the words", "Aprende el idioma")}</h2><ul class="mega__guides">${menu.parts.map((part) => reading(part)).join("")}</ul><p class="mega__more">${more(at("/glossary/"), t("Glossary, from A to Z", "Glosario, de la A a la Z"))}</p></div></div>`
};
const reading = (entry) => `<li><a href="${entry.url}"${isHere(entry.url)}><span class="photo">${picture(`/images/photos/${entry.image}-640.webp`, 640, 451)}</span><span><b>${entry.name}</b>${entry.line ? `<small>${entry.line}</small>` : ""}</span></a></li>`;
const faceOf = (brand) => `<span class="photo">${car(brand.face, "l", true)}</span><span class="mega__name">${logo(brand.slug)}<span><b>${brand.name}</b><small>${aboutBrand(brand)}<br>${in3d(brand)}</small></span></span>`;

const head = $(".head");
const floor = $(".head__floor");
const items = $$("[data-menu-item]");
const wide = window.matchMedia("(min-width: 1000px)");
let current = null;
let timer = 0;
let veil;

function shut({ focus = false } = {}) {
    clearTimeout(timer);
    if (!current) return;
    const button = $(".nav__open", current);
    current.classList.remove("is-open");
    button.setAttribute("aria-expanded", "false");
    head.classList.remove("is-open");
    floor.style.removeProperty("--down");
    veil.classList.remove("is-on");
    if (focus) button.focus();
    current = null;
}

async function reveal(item) {
    clearTimeout(timer);
    if (item === current || !wide.matches) return;
    let panel = $(".mega", item);
    if (!panel) {
        const key = item.dataset.menuItem;
        const menu = await getMenu().catch(() => null);
        if (!menu) return; // The link still goes to the page.
        panel = $(".mega", item) || document.createElement("div");
        panel.className = "mega";
        panel.innerHTML = `<div class="wrap">${PANELS[key](menu)}</div>`;
        item.append(panel);
        panel.getBoundingClientRect(); // so that the first opening moves too
    }
    if (!veil) {
        veil = document.createElement("div");
        veil.className = "veil";
        veil.addEventListener("click", () => shut());
        document.body.append(veil);
        veil.getBoundingClientRect();
    }
    if (current) {
        current.classList.remove("is-open");
        $(".nav__open", current).setAttribute("aria-expanded", "false");
    }
    current = item;
    item.classList.add("is-open");
    $(".nav__open", item).setAttribute("aria-expanded", "true");
    head.classList.add("is-open");
    // The floor of the panel is one sheet that slides down from behind the header, and moves to the next height when you change door.
    floor.style.setProperty("--down", `${panel.offsetHeight}px`);
    veil.classList.add("is-on");
}

function panels() {
    items.forEach((item) => {
        const link = $("a", item);
        const button = $(".nav__open", item);
        item.addEventListener("pointerenter", (event) => { if (event.pointerType !== "touch") { clearTimeout(timer); timer = setTimeout(() => reveal(item), current ? 90 : 130); } });
        // The first touch opens the panel, which has its own link to the page. The second one follows the link.
        link.addEventListener("click", (event) => { if (event.pointerType === "touch" && wide.matches && current !== item) { event.preventDefault(); reveal(item); } });
        button.addEventListener("click", () => (current === item ? shut() : reveal(item)));
    });
    head.addEventListener("pointerleave", (event) => { if (event.pointerType !== "touch") { clearTimeout(timer); timer = setTimeout(() => shut(), 240); } });
    head.addEventListener("pointerover", (event) => {
        // Coming back in time from outside keeps it open; the rest of the bar closes it.
        if (event.pointerType === "touch" || !current) return;
        if (event.target.closest(".mega")) clearTimeout(timer);
        else if (!event.target.closest("[data-menu-item]")) { clearTimeout(timer); timer = setTimeout(() => shut(), 240); }
    });
    document.addEventListener("keydown", (event) => { if (event.key === "Escape" && current && !$("dialog[open]")) shut({ focus: current.contains(document.activeElement) }); });
    head.addEventListener("focusout", (event) => { if (current && event.relatedTarget && !head.contains(event.relatedTarget) && !event.relatedTarget.closest("dialog")) shut(); });
    head.addEventListener("focusin", (event) => { if (current && !current.contains(event.target)) shut(); });
    window.addEventListener("resize", () => { if (current && !wide.matches) shut(); else if (current) floor.style.setProperty("--down", `${$(".mega", current).offsetHeight}px`); });
    let from = 0;
    window.addEventListener("scroll", () => { if (!current) { from = window.scrollY; return; } if (Math.abs(window.scrollY - from) > 160) shut(); }, { passive: true });
    window.addEventListener("pagehide", () => shut());

    // The photo beside the brands follows the one you point at.
    const turn = async (event) => {
        const entry = event.target.closest("[data-face]");
        if (!entry) return;
        const menu = await getMenu();
        const face = $("[data-mega-face]");
        const brand = menu.brands.find(({ slug }) => slug === entry.dataset.face);
        if (face.dataset.shows === brand.slug) return;
        face.dataset.shows = brand.slug;
        const image = new Image();
        image.src = cutOf({ id: brand.face });
        try { await image.decode(); } catch { /* The name and the figures change all the same. */ }
        if (face.dataset.shows !== brand.slug) return;
        face.href = entry.href;
        face.innerHTML = faceOf(brand);
        if (!calm.matches) $("img", face).animate([{ opacity: 0, transform: "scale(1.04)" }, { opacity: 1, transform: "none" }], { duration: 480, easing: "cubic-bezier(.23, 1, .32, 1)" });
    };
    $("#nav").addEventListener("pointerover", (event) => { if (event.pointerType !== "touch") turn(event); });
    $("#nav").addEventListener("focusin", turn);
}
if (items.length) panels();
// The one that called for this file.
const enter = (item) => { if (item) reveal(item); };

/* ---------- The sheet of phones and tablets ---------- */

const row = (view, image, name, detail) => `<button class="door" type="button" data-view="${view}"><span class="photo">${image}</span><span><b>${name}</b><small>${detail}</small></span>${icon.arrow}</button>`;
// A door that goes straight to a page.
const way = (href, image, name, detail) => `<a class="door" href="${href}"><span class="photo">${image}</span><span><b>${name}</b><small>${detail}</small></span>${icon.arrow}</a>`;
const line = (href, name, extra = "") => `<a href="${href}"${isHere(href)}${extra}>${name}</a>`;
const VIEWS = {
    root: [t("Menu", "Menú"), (menu) => `<a class="btn door__find" href="${at("/choose/")}">${t("What suits you?", "¿Qué te conviene?")}${icon.arrow}</a>
<div class="doors">${row("cars", car(menu.star), t("Cars", "Coches"), t(`${menu.brands.length} brands, ${menu.cars} cars`, `${menu.brands.length} marcas, ${menu.cars} coches`))}${row("bikes", picture(menu.bikes.face), t("Motorcycles", "Motos"), t(`${menu.bikes.count}, by type and by license`, `${menu.bikes.count}, por tipo y por carnet`))}${row("scooters", picture(menu.scooters[0].image), t("E-scooters", "Patinetes"), t("Models, range and the law", "Modelos, autonomía y normativa"))}${row("used", picture(menu.used[0].image), t("Used", "Segunda mano"), t("Checklist, recalls and tax in Spain", "Lista de revisión, llamadas e impuesto"))}${row("compare", car(menu.compared, "r"), t("Compare", "Comparar"), t("Two or three, side by side", "Dos o tres, cara a cara"))}${row("guides", picture("/images/photos/camshafts-640.webp"), t("Guides", "Guías"), t("Buy well, look after it", "Comprar bien y cuidarlo"))}</div>
<div data-seen></div>
<p class="drawer__links">${line(at("/"), t("Home", "Inicio"))}${line(at("/glossary/"), t("Glossary", "Glosario"))}${line(at("/about/"), t("About", "Quiénes somos"))}${line(at("/contact/"), t("Contact", "Contacto"))}${line(at("/editorial-policy/"), t("Editorial policy", "Política editorial"))}${line(at("/privacy/"), t("Privacy", "Privacidad"))}<a href="${$(".head [data-language]").getAttribute("href")}" lang="${t("es", "en")}" data-drawer-language>${t("Español", "English")}</a></p>`],
    cars: [t("Cars", "Coches"), (menu) => `<div class="doors">${row("brands", car(menu.brands.find((brand) => brand.slug === menu.hall).face), t("Brands", "Marcas"), t(`${menu.brands.length} garages, ${menu.cars} cars`, `${menu.brands.length} garajes, ${menu.cars} coches`))}${row("types", car("landrover.defender", "s"), t("Body styles", "Carrocerías"), t("From compact to pickup", "Del utilitario a la pickup"))}${way(at("/cars/find/"), car(menu.scale), t("Find your car", "Busca tu coche"), t("By budget and what matters", "Por presupuesto y por lo que importa"))}${row("turn", car(menu.star), t("Cars in 3D", "Coches en 3D"), t(`${menu.turned} to turn around`, `${menu.turned} para girarlos`))}</div>`],
    brands: [t("Brands", "Marcas"), (menu) => `<div class="drawer__tools"><input type="search" placeholder="${t("Filter by name", "Filtrar por nombre")}" aria-label="${t("Filter by name", "Filtrar por nombre")}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" data-drawer-filter><div class="chips" role="group" aria-label="${t("Country", "País")}"><button class="chip" type="button" data-land="" aria-pressed="true">${t("All", "Todas")}</button>${menu.lands.map(([key, name]) => `<button class="chip" type="button" data-land="${key}" aria-pressed="false">${name}</button>`).join("")}</div></div><ul class="lines">${menu.brands.map((brand) => `<li data-name="${plain(brand.name)}" data-of="${brand.land}"><a href="${brandUrl(brand.slug)}"${isHere(brandUrl(brand.slug))}>${logo(brand.slug)}<span><b>${brand.name}</b><small>${aboutBrand(brand)}</small></span></a></li>`).join("")}</ul><p class="sheet__none" data-drawer-none hidden>${t("No brand matches that.", "Ninguna marca coincide.")}</p>`],
    types: [t("Body styles", "Carrocerías"), (menu) => `<ul class="mega__tiles shapes">${shapes(menu)}</ul>`],
    turn: [t("Cars in 3D", "Coches en 3D"), (menu) => `<ul class="mega__cards">${TURN(menu).map(([href, src, name, about]) => `<li><a href="${href}"><span class="photo">${picture(src, 960, 640)}</span><b>${name}</b><small>${about}</small></a></li>`).join("")}</ul>`],
    bikes: [t("Motorcycles", "Motos"), (menu) => `<ul class="mega__tiles">${menu.bikes.types.map(tile).join("")}</ul><h3>${t("Brands", "Marcas")}</h3><p class="mega__words">${menu.bikes.brands.map((brand) => link(brand.url, brand.name)).join("")}</p><p class="mega__more">${more(at("/motorcycles/classics/"), t("A century of motorcycles", "Un siglo de motos"))}${more(at("/motorcycles/licenses/"), t("Which license you need", "Qué carnet necesitas"))}</p>`],
    scooters: [t("E-scooters", "Patinetes"), (menu) => `<ul class="mega__cards">${menu.scooters.map(card).join("")}</ul>`],
    used: [t("Used", "Segunda mano"), (menu) => `<ul class="mega__cards">${menu.used.map(card).join("")}</ul>`],
    compare: [t("Compare", "Comparar"), (menu) => `${matcher()}<h3>${t("Or start from one of these", "O empieza por una de estas")}</h3>${pairList(menu)}`],
    guides: [t("Guides", "Guías"), (menu) => `<ul class="mega__guides">${menu.guides.map(reading).join("")}</ul><h3>${t("Learn the words", "Aprende el idioma")}</h3><ul class="mega__guides">${menu.parts.map(reading).join("")}</ul><p class="mega__more">${more(at("/glossary/"), t("Glossary, from A to Z", "Glosario, de la A a la Z"))}</p>`]
};
// The views that are inside another one. Back goes to it.
const INSIDE = { brands: "cars", types: "cars", turn: "cars" };

let drawer;
let view = "";
function build() {
    drawer = document.createElement("dialog");
    drawer.className = "drawer";
    drawer.setAttribute("aria-label", t("Menu", "Menú"));
    drawer.innerHTML = `<div class="drawer__top" data-grab><button class="drawer__back" type="button" data-back hidden>${icon.arrow}<span class="sr">${t("Back to the menu", "Volver al menú")}</span></button><h2 tabindex="-1"></h2><a class="more" data-drawer-all hidden></a><button class="sheet__close" type="button" data-shut-drawer aria-label="${t("Close", "Cerrar")}">${icon.close}</button></div><div class="drawer__views"></div>`;
    document.body.append(drawer);
    drawer.addEventListener("click", (event) => {
        if (event.target === drawer || event.target.closest("[data-shut-drawer]")) drawer.close();
        const door = event.target.closest("[data-view]");
        if (door) go(door.dataset.view, 1);
        if (event.target.closest("[data-back]")) go(INSIDE[view] || "root", -1);
        if (event.target.closest("[data-drawer-language]")) { event.preventDefault(); $(".head [data-language]").click(); }
        const land = event.target.closest("[data-land]");
        if (land) { $$("[data-land]", drawer).forEach((chip) => chip.setAttribute("aria-pressed", String(chip === land))); sift(); }
        // A link to a part of this same page: the sheet has to get out of the way.
        const link = event.target.closest("a[href]");
        if (link && link.pathname === window.location.pathname && link.hash) drawer.close();
    });
    drawer.addEventListener("input", sift);
    drawer.addEventListener("close", () => hold(false));
    drag($("[data-grab]", drawer));
}
function sift() {
    const land = $('[data-land][aria-pressed="true"]', drawer)?.dataset.land || "";
    const query = plain($("[data-drawer-filter]", drawer).value).replace(/ /g, "");
    let left = 0;
    $$(".drawer__view:not([inert]) [data-of]", drawer).forEach((entry) => {
        entry.hidden = !((!land || entry.dataset.of === land) && entry.dataset.name.replace(/ /g, "").includes(query));
        left += !entry.hidden;
    });
    $("[data-drawer-none]", drawer).hidden = left > 0;
}

const SEE = t("See them all", "Ver todo");
const ALL = { cars: ["/cars/", SEE], brands: ["/cars/brands/", SEE], types: ["/cars/types/", SEE], turn: ["/cars/3d/", SEE], bikes: ["/motorcycles/", SEE], scooters: ["/e-scooters/", SEE], used: ["/used/", SEE], compare: ["/compare/", t("Open it", "Abrir")], guides: ["/guides/", SEE] };
async function go(next, side = 0) {
    const box = $(".drawer__views", drawer);
    const menu = await getMenu().catch(() => null);
    if (!menu) { box.innerHTML = `<p class="sheet__none">${t("The menu did not load. Check your connection and try again.", "El menú no se ha cargado. Comprueba la conexión y prueba otra vez.")}</p>`; return; }
    if (next === view && side) return;
    view = next;
    const old = $(".drawer__view", box);
    const page = document.createElement("div");
    page.className = `drawer__view drawer__view--${next}`;
    page.innerHTML = VIEWS[next][1](menu);
    $("h2", drawer).textContent = VIEWS[next][0];
    $("[data-back]", drawer).hidden = next === "root";
    const all = $("[data-drawer-all]", drawer);
    all.hidden = next === "root";
    if (ALL[next]) { all.href = at(ALL[next][0]); all.textContent = ALL[next][1]; }
    if (next === "root") seen($("[data-seen]", page));
    if (!old || !side || calm.matches) box.replaceChildren(page);
    else {
        // One level pushes the other, like the pages of a phone.
        const ease = { duration: 380, easing: "cubic-bezier(.32, .72, 0, 1)" };
        old.inert = true;
        box.append(page);
        old.animate([{ transform: "none", opacity: 1 }, { transform: `translateX(${side > 0 ? -28 : 100}%)`, opacity: side > 0 ? 0 : 1 }], { ...ease, fill: "forwards" }).finished.finally(() => old.remove());
        page.animate([{ transform: `translateX(${side > 0 ? 100 : -28}%)`, opacity: side > 0 ? 1 : 0 }, { transform: "none", opacity: 1 }], ease);
        if (side < 0) box.prepend(page);
    }
    if (side) $("h2", drawer).focus({ preventScroll: true });
}
async function seen(box) {
    const ids = readSeen();
    if (!ids.length) return;
    try {
        const cars = await getAll();
        const list = ids.map((id) => cars.find((car) => car.id === id)).filter(Boolean);
        box.innerHTML = `<h3>${t("Seen lately", "Vistos hace poco")}</h3><div class="seen">${list.map((car) => `<a href="${carUrl(car)}"><span class="photo">${thumb(car)}</span><b>${car.name}</b><small>${show("price", car)}</small></a>`).join("")}</div>`;
    } catch { /* The menu works without them. */ }
}

// The sheet follows the finger from its top, and closes if it goes far or fast enough.
function drag(grip) {
    let from = null;
    let last = [0, 0];
    grip.addEventListener("pointerdown", (event) => { if (event.pointerType === "mouse" || event.target.closest("button, a")) return; from = event.clientY; last = [event.clientY, event.timeStamp]; grip.setPointerCapture(event.pointerId); drawer.classList.add("is-held"); });
    let speed = 0;
    grip.addEventListener("pointermove", (event) => {
        if (from === null) return;
        speed = (event.clientY - last[0]) / Math.max(1, event.timeStamp - last[1]);
        last = [event.clientY, event.timeStamp];
        drawer.style.transform = `translateY(${Math.max(0, event.clientY - from)}px)`;
    });
    const drop = (event) => {
        if (from === null) return;
        const far = event.clientY - from;
        from = null;
        drawer.classList.remove("is-held");
        drawer.style.transform = "";
        if (event.type === "pointerup" && (far > 140 || (far > 24 && speed > .5))) drawer.close();
    };
    grip.addEventListener("pointerup", drop);
    grip.addEventListener("pointercancel", drop);
}

function openDrawer(next = "root") {
    if (!drawer) build();
    view = "";
    $(".drawer__views", drawer).replaceChildren();
    go(next);
    hold(true);
    drawer.showModal();
}

export { openDrawer, enter, getMenu };
