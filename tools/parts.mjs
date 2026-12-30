// Shared pieces of every page: head, header, footer, icons and small helpers.
import fs from "node:fs";
import { createHash } from "node:crypto";
import { icon } from "../js/icons.js";
import { es, t } from "../js/lang.js";
import { photoOf as photoFile } from "../js/photo.js";
import { place, inSpanish } from "../js/paths.js";

export { icon, place };
export { slot, inches, size } from "../js/slot.js";
export { carUrl, photoOf, card, cutOf, cut, thumb, faces, whole } from "../js/photo.js";

export const SITE = "https://enginestarters.org";
// The whole address of a page, in the language of this build.
export const full = (path) => SITE + place(path);

// Browsers keep the scripts for some minutes. With the version in the address, a new page never runs with half of the old ones: the map below sends every import to it.
const here = new URL("../", import.meta.url);
const versions = {};
const versioned = (file) => (versions[file] ||= `${file}?v=${createHash("sha256").update(fs.readFileSync(new URL(`.${file}`, here), "utf8").replace(/\r\n/g, "\n")).digest("hex").slice(0, 8)}`);
// The scripts import each other, and the browser finds out one step at a time. With this it asks for all of them at once.
const imports = {};
const importsOf = (file) => (imports[file] ||= [...fs.readFileSync(new URL(`.${file}`, here), "utf8").matchAll(/^import [^;]*?from "\.\/([\w-]+\.js)";/gm)].map(([, name]) => `/js/${name}`));
function every(files, found = new Set()) { files.forEach((file) => { if (!found.has(file)) { found.add(file); every(importsOf(file), found); } }); return found; }
const scriptMap = JSON.stringify({ imports: Object.fromEntries(fs.readdirSync(new URL("js/", here)).filter((name) => name.endsWith(".js") && !["glide.js", "ads.js"].includes(name)).sort().map((name) => [`/js/${name}`, versioned(`/js/${name}`)])) });
export const MAIL = "contact@enginestarters.org";
export const esc = (text) => String(text).replace(/&(?!#?\w+;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const mark = `<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="15" fill="#131414"/><circle cx="15" cy="15" r="11.6" fill="#0b5e47"/><path d="M15 7.6v6.2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M10.9 10.7a6 6 0 1 0 8.2 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`;

// The doors of the site: one for each kind of vehicle, and the comparison and the guides, which are about all of them. Each one opens a panel in the header (js/menu.js); without JavaScript it is a plain link. The last value says which pages are behind it.
const NAV = [
    ["cars", "/cars/", t("Cars", "Coches"), /^\/cars\//],
    ["bikes", "/motorcycles/", t("Motorcycles", "Motos"), /^\/motorcycles\//],
    ["scooters", "/e-scooters/", t("E-scooters", "Patinetes"), /^\/e-scooters\//],
    ["used", "/used/", t("Used", "Segunda mano"), /^\/used\//],
    ["compare", "/compare/", t("Compare", "Comparar"), /^\/compare\//],
    ["guides", "/guides/", t("Guides", "Guías"), /^\/(guides|parts|glossary)\//]
];
// The one question behind the whole site: js/choose.js answers it with a car, a motorcycle or a scooter.
const CHOOSE = "/choose/";
const isHere = (path, href, behind) => (path === href ? ' aria-current="page"' : behind.test(path) ? ' aria-current="true"' : "");

// The same page in the other language. page() fills in the address once the rest of the links are ready.
const other = (path, style) => `<a class="${style}" href="@other" data-language lang="${t("es", "en")}" hreflang="${t("es", "en")}"${style.includes("tool") ? ` aria-label="${t("Español (ES)", "English (EN)")}"` : ""}>${style.includes("tool") ? t("ES", "EN") : t("Español", "English")}</a>`;

const header = (path) => `<a class="skip" href="#main">${t("Skip to main content", "Ir al contenido")}</a>
<header class="head"><div class="wrap head__in">
<a class="brand" href="/">${mark}Engine Starters</a>
<nav class="nav" id="nav" aria-label="${t("Main", "Principal")}"><ul>${NAV.map(([key, href, label, behind]) => `<li data-menu-item="${key}"><a href="${href}"${isHere(path, href, behind)}>${label}</a><button class="nav__open" type="button" aria-expanded="false" aria-label="${t(`Open the menu: ${label}`, `Abrir el menú: ${label}`)}">${icon.down}</button></li>`).join("")}</ul></nav>
<div class="head__tools"><button class="tool tool--search" type="button" data-search>${icon.search}<span class="tool__label">${t("Search", "Buscar")}</span><kbd aria-hidden="true">/</kbd></button>${other(path, "tool tool--lang")}<a class="btn" href="${CHOOSE}"${path === CHOOSE ? ' aria-current="page"' : ""}>${t("What suits you?", "¿Qué te conviene?")}</a><button class="tool menu-btn" type="button" data-menu aria-haspopup="dialog">${icon.menu}<span class="tool__label">${t("Menu", "Menú")}</span></button></div>
</div><div class="head__floor" aria-hidden="true"></div></header>`;

// On phones and upright tablets the same doors are at the foot of the screen, within reach of the thumb.
const dock = (path, dark) => {
    const link = (key, picture, label) => { const [, href, name, behind] = NAV.find((entry) => entry[0] === key); return `<a href="${href}" data-dock="${key}"${isHere(path, href, behind)}>${picture}<span>${label || name}</span></a>`; };
    return `<nav class="dock${dark ? " is-dark" : ""}" aria-label="${t("Shortcuts", "Accesos rápidos")}">${link("cars", icon.car)}${link("bikes", icon.bike)}<button type="button" data-search>${icon.search}<span>${t("Search", "Buscar")}</span></button>${link("compare", icon.versus)}<button type="button" data-menu aria-haspopup="dialog">${icon.menu}<span>${t("Menu", "Menú")}</span></button></nav>`;
};

const links = (list) => `<ul>${list.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join("")}</ul>`;
const footer = (path) => `<footer class="foot dark"><div class="wrap">
<div class="foot__grid">
<div class="foot__say"><a class="brand" href="/">${mark}Engine Starters</a><p>${t("The encyclopedia of what moves you: cars, motorcycles and e-scooters, new and used, with figures you can check.", "La enciclopedia de lo que te mueve: coches, motos y patinetes, nuevos y usados, con cifras que puedes comprobar.")}</p><p>${other(path, "foot__lang")}</p></div>
<div><h2>${t("Cars", "Coches")}</h2>${links([["/cars/", t("All about cars", "Todo sobre coches")], ["/cars/brands/", t("Brands", "Marcas")], ["/cars/types/", t("Body styles", "Carrocerías")], ["/cars/3d/", t("Cars in 3D", "Coches en 3D")], ["/cars/find/", t("Find your car", "Busca tu coche")]])}</div>
<div><h2>${t("On two wheels", "Sobre dos ruedas")}</h2>${links([["/motorcycles/", t("Motorcycles", "Motos")], ["/motorcycles/types/", t("Types of motorcycle", "Tipos de moto")], ["/motorcycles/classics/", t("Classic motorcycles", "Motos clásicas")], ["/motorcycles/licenses/", t("Motorcycle licenses", "Carnets de moto")], ["/e-scooters/", t("E-scooters", "Patinetes")], ["/e-scooters/law/", t("E-scooter law", "Normativa del patinete")]])}</div>
<div><h2>${t("Decide", "Decidir")}</h2>${links([["/choose/", t("What suits you?", "¿Qué te conviene?")], ["/compare/", t("Compare", "Comparar")], ["/used/", t("Used vehicles", "Segunda mano")], ["/used/checklist/", t("Inspection checklist", "Lista de revisión")], ["/used/recalls/", t("Recalls", "Llamadas a revisión")], ["/used/spain-tax/", t("Tax in Spain", "Hacienda e ITP")]])}</div>
<div><h2>${t("Learn", "Aprende")}</h2>${links([["/guides/", t("Guides", "Guías")], ["/parts/", t("Car components", "Las partes del coche")], ["/glossary/", t("Glossary", "Glosario")]])}</div>
<div><h2>${t("Trust", "Confianza")}</h2>${links([["/about/", t("About", "Quiénes somos")], ["/editorial-policy/", t("Editorial policy", "Política editorial")], ["/photo-credits/", t("Photo credits", "Autores de las fotos")], ["/privacy/", t("Privacy", "Privacidad")], ["/terms/", t("Terms", "Condiciones")], ["/contact/", t("Contact", "Contacto")]])}</div>
</div>
<div class="foot__base"><p>&copy; <span data-year>2026</span> Engine Starters</p><p>${t("Prices and figures are a guide. Confirm them with the manufacturer before you buy.", "Precios y cifras orientativos. Confírmalos con la marca antes de comprar.")}</p></div>
</div></footer>`;

export function crumbs(trail) {
    return `<nav class="wrap" aria-label="${t("Breadcrumb", "Ruta")}"><ol class="crumbs">${trail.map(([label, href]) => `<li>${href ? `<a href="${href}">${esc(label)}</a>` : `<span aria-current="page">${esc(label)}</span>`}</li>`).join("")}</ol></nav>`;
}

const crumbData = (trail, path) => ({
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, href], index) => ({ "@type": "ListItem", position: index + 1, name, item: full(href || path) }))
});
export const faqData = (faq) => ({ "@type": "FAQPage", mainEntity: faq.map((entry) => ({ "@type": "Question", name: entry.q, acceptedAnswer: { "@type": "Answer", text: entry.a } })) });

// What is known about the 3D models of the vehicles on a page goes written at its foot, so nothing else has to come before the first one. build.mjs fills the list in. A page that only links to them (all the cars in 3D) asks for it when someone opens one.
export const sent = {};
const standing = (main) => [...new Set([...main.matchAll(/ data-(live|car|slot|turn)="([a-z0-9.,]+)"/gi)].flatMap((found) => found[2].split(",")))].filter((id) => sent[id]);
// Whether Sketchfab's viewer can open on a page. Its terms forbid commercial use without written permission, so those pages never carry ads, not even the ones Google places by itself.
const viewer = (main) => main.includes("sketchfab.com/") || standing(main).some((id) => sent[id].uid);
const known = (main) => {
    const ids = standing(main);
    return ids.length && ids.length <= 60 ? `<script type="application/json" data-models>${JSON.stringify(Object.fromEntries(ids.map((id) => [id, sent[id]]))).replaceAll("<", "\\u003c")}</script>\n` : "";
};

// How many people visit, with Cloudflare Web Analytics: no cookies. The code is public, it goes in every page. Without one nothing is counted, and local previews never are. It is asked for last, once the page has loaded.
const COUNTER = "f8fffadd34f9413aa41bd5ca5a0ef5b5";
const counter = COUNTER ? `<script>if(!/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname))addEventListener("load",()=>setTimeout(()=>{const s=document.createElement("script");s.type="module";s.src="https://static.cloudflareinsights.com/beacon.min.js";s.dataset.cfBeacon='${JSON.stringify({ token: COUNTER })}';document.head.append(s)}))</script>\n` : "";

export function page({ path, title, description, main, trail, data = [], image = t("/images/share.jpg", "/images/share-es.jpg"), ads = false, scripts = [], noindex = false, dark = false, cls = "", head = "" }) {
    const bodyClass = [dark && "on-dark", main.includes('<nav class="local"') && "has-local", cls].filter(Boolean).join(" ");
    const graph = [...(trail ? [crumbData(trail, path)] : []), ...data];
    const url = full(path);
    const run = ["/js/site.js", ...scripts, ...(main.includes(" data-live=") ? ["/js/live.js"] : [])];
    const needs = every(run);
    // The page is painted first: its words, its look and its first photo. Its programs are asked for right after, all at once.
    const later = `<script>{const add=(tag,own)=>document.head.append(Object.assign(document.createElement(tag),own));let done;const go=()=>{if(done)return;done=1;${JSON.stringify([...needs].filter((file) => !run.includes(file)).map(versioned))}.forEach((href)=>add("link",{rel:"modulepreload",href}));${JSON.stringify(run.map(versioned))}.forEach((src)=>add("script",{type:"module",async:false,src}))};requestAnimationFrame(()=>setTimeout(go));setTimeout(go,document.hidden?0:1500)}</script>\n`;
    const html = `<!DOCTYPE html>
<html lang="${t("en", "es")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${noindex ? "noindex" : "index, follow, max-image-preview:large"}">
${noindex ? "" : `<link rel="canonical" href="${url}">\n<link rel="alternate" hreflang="en" href="${SITE}${path}">\n<link rel="alternate" hreflang="es" href="${SITE}${inSpanish(path)}">\n<link rel="alternate" hreflang="x-default" href="${SITE}${path}">\n`}<meta name="theme-color" content="${dark ? "#08090a" : "#f3f3f1"}">
<link rel="icon" href="/images/logo/mark.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/images/logo/touch.png">
<script src="${versioned("/js/glide.js")}"></script>
<link rel="stylesheet" href="${versioned("/css/site.css")}">
<script type="importmap">${scriptMap}</script>
<meta property="og:site_name" content="Engine Starters">
<meta property="og:type" content="website">
<meta property="og:locale" content="${t("en_US", "es_ES")}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}${image}">
<meta name="twitter:card" content="summary_large_image">
${graph.length ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}</script>\n` : ""}<script type="speculationrules">{"prefetch":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}]}</script>
${head}${ads ? `<meta name="google-adsense-account" content="ca-pub-1971438271362376">\n${viewer(main) ? "" : `<script defer src="${versioned("/js/ads.js")}"></script>\n`}` : ""}</head>
<body${bodyClass ? ` class="${bodyClass}"` : ""}>
${header(path)}
<main id="main">
${main}
</main>
${footer(path)}
${dock(path, dark)}
${known(main)}${later}${counter}</body>
</html>
`;
    // Every address in the templates is the English one (js/paths.js).
    // What a link chooses on a page goes after a "#", or each choice would be one more page for a search engine to visit (js/glide.js puts it back).
    return (es ? html.replace(/ href="(\/(?!images\/|css\/|js\/|fonts\/|data\/)[^"]*)"/g, (_, href) => ` href="${place(href)}"`).replace(/(\d) \$/g, "$1\u00a0$$") : html).replaceAll('href="@other"', `href="${es ? path : inSpanish(path)}"`).replace(/ href="(\/[^"?#.]*)\?([^"#]*)"/g, ' href="$1#$2"');
}

// A motorcycle on its own, with no street behind it, where its platform will be: what is there while it loads. In the showroom a photo by daylight would be a flash of white.
// On a phone the small one is enough: the platform comes right after.
export const cutout = (src, alt, { lazy = false, band = false } = {}) => `<picture class="${band ? "band__photo band__photo--cut" : "bay__photo bay__photo--cut"}"><source media="(max-width: 599px)" srcset="${src.replace(".webp", "-480.webp")}" width="480" height="270"><img src="${src}" width="960" height="540" alt="${alt}"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async" draggable="false"></picture>`;

// A page that opens in the showroom: one photo from edge to edge, the name over it and a few words at its foot.
// live: the car of the photo, { id, name }, when it has a 3D model. js/live.js brings it in; called says its name in the credit, on the pages that are not about it.
export const scene = ({ trail = "", kicker = "", name, photo, alt = "", foot = "", wrap = false, shade = false, live = null, called = false }) => `<section class="walk walk--one${shade ? " walk--shade" : ""}">
<div class="walk__top">${trail}</div>
<div class="bay"${live ? ` data-live="${live.id}"${live.relief ? " data-relief" : ""}${called ? ` data-called="${esc(live.name)}"` : ""}` : ""}>${photo.cut ? cutout(photo.cut, alt) : `<picture class="bay__photo"><source media="(max-width: 599px)" srcset="${photo.tall}" width="900" height="1080"><img src="${photo.wide}" width="1920" height="1104" alt="${alt}" fetchpriority="high" decoding="async"></picture>`}
<div class="wrap bay__in"><h1${wrap ? ' class="is-long"' : `${name.length > 13 && name.includes(" ") ? ' class="is-two"' : ""} style="--n:${name.length}"`}>${kicker ? `<span>${esc(kicker)}</span> ` : ""}${esc(name)}</h1><div class="bay__foot">${foot}</div>${live ? '<p class="live__by" data-said></p>' : ""}</div></div>
</section>`;

// A page to read opens in the light: its title and a few words beside one photo, as in a magazine.
export const cover = ({ trail, name, lead, image, alt }) => `${trail}<section class="cover"><div class="wrap"><div class="cover__in"><div class="cover__say"><h1>${esc(name)}</h1><p class="lead">${esc(lead)}</p></div><div class="cover__photo"><img src="/images/photos/${image}-1216.webp" srcset="/images/photos/${image}-640.webp 640w, /images/photos/${image}-1216.webp 1216w, /images/photos/${image}-1560.webp 1560w" sizes="(max-width: 900px) 94vw, 54vw" width="1216" height="857" alt="${esc(alt)}" fetchpriority="high" decoding="async"></div></div></div></section>`;

// The bar that stays at the top of a long page: its parts, and a list to jump to another car, brand or body style. js/site.js marks the part you are reading.
// hop: what the list says and its entries, [name, href, detail, image]. action: the button on the right.
export const local = ({ name, links, hop, action = "" }) => `<nav class="local" aria-label="${t("On this page", "En esta página")}"><div class="wrap local__in">${hop ? `<details class="hop" data-hop><summary><b>${esc(name)}</b>${icon.down}<span class="sr">${hop.label}</span></summary><div class="hop__box${hop.wide ? " hop__box--wide" : ""}"><p>${hop.label}</p><ul>${hop.list.map(([label, href, detail, image]) => `<li><a${href ? ` href="${href}"` : ' aria-current="page"'}>${image || ""}<span>${esc(label)}</span>${detail ? `<small>${detail}</small>` : ""}</a></li>`).join("")}</ul></div></details>` : `<b data-local-name>${esc(name)}</b>`}<div class="local__links" data-local>${links.map(([id, label]) => `<a href="#${id}">${label}</a>`).join("")}</div>${action}</div></nav>`;

export const more = (href, label) => `<a class="more" href="${href}">${label}${icon.arrow}</a>`;
export const button = (href, label, style = "") => `<a class="btn${style}" href="${href}">${label}${icon.arrow}</a>`;
// Opens the 3D view (js/turn.js). Without JavaScript it goes to the first one on Sketchfab.
export const turner = (ids, uid, label, style = " btn--line") => `<a class="btn${style}" href="https://sketchfab.com/3d-models/${uid}" data-turn="${ids.join(",")}">${icon.cube}${label}</a>`;
// The same view for a photo on the platform (js/relief.js). Without JavaScript it goes to the photo.
export const enlarger = (entry, label, style = " btn--line") => `<a class="btn${style}" href="${photoFile(entry, "wide")}" data-turn="${entry.id}">${icon.expand}${label}</a>`;
export const ad = (key) => `<aside class="ad" data-ad-slot-key="${key}" aria-label="${t("Advertisement", "Publicidad")}"><p class="ad__label">${t("Advertisement", "Publicidad")}</p><div data-ad-frame></div></aside>`;

export function photo(name, alt, { eager = false, sizes = "(max-width: 760px) 92vw, 600px" } = {}) {
    return `<div class="photo"><img src="/images/photos/${name}-1216.webp" srcset="/images/photos/${name}-640.webp 640w, /images/photos/${name}-1216.webp 1216w" sizes="${sizes}" width="1216" height="857" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></div>`;
}

export const faq = (entries) => `<div class="faq">${entries.map((entry) => `<details><summary>${esc(entry.q)}${icon.plus}</summary><p>${esc(entry.a)}</p></details>`).join("")}</div>`;
