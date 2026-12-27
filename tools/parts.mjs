// Shared pieces of every page: head, header, footer, icons and small helpers.
import fs from "node:fs";
import { createHash } from "node:crypto";
import { icon } from "../js/icons.js";
import { es, t } from "../js/lang.js";

export { icon };
export { slot, inches, size } from "../js/slot.js";
export { carUrl, photoOf, card, cutOf, cut, thumb } from "../js/photo.js";

export const SITE = "https://enginestarters.org";
// Where the pages of this language start.
export const PLACE = es ? "/es" : "";
export const HOME = SITE + PLACE;

// Browsers keep the scripts for some minutes. With the version in the address, a new page never runs with half of the old ones: the map below sends every import to it.
const here = new URL("../", import.meta.url);
const versions = {};
const versioned = (file) => (versions[file] ||= `${file}?v=${createHash("sha256").update(fs.readFileSync(new URL(`.${file}`, here), "utf8").replace(/\r\n/g, "\n")).digest("hex").slice(0, 8)}`);
const scriptMap = JSON.stringify({ imports: Object.fromEntries(fs.readdirSync(new URL("js/", here)).filter((name) => name.endsWith(".js") && !["glide.js", "ads.js"].includes(name)).sort().map((name) => [`/js/${name}`, versioned(`/js/${name}`)])) });
export const MAIL = "contact@enginestarters.org";
export const esc = (text) => String(text).replace(/&(?!#?\w+;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const mark = `<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="15" fill="#131414"/><circle cx="15" cy="15" r="11.6" fill="#0b5e47"/><path d="M15 7.6v6.2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M10.9 10.7a6 6 0 1 0 8.2 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`;

// The five doors of the site. Each one opens a panel in the header (js/menu.js); without JavaScript it is a plain link. The last value says which pages are behind it.
const NAV = [
    ["brands", "/subPages/brands.html", t("Brands", "Marcas"), /^\/subPages\/(brands|cars\/)/],
    ["types", "/subPages/car-types.html", t("Body styles", "Carrocerías"), /^\/subPages\/(car-types|types\/)/],
    ["compare", "/subPages/car-comparison.html", t("Compare", "Comparar"), /^\/subPages\/(car-comparison|compare\/)/],
    ["turn", "/subPages/cars-in-3d.html", t("Cars in 3D", "Coches en 3D"), /^\/subPages\/cars-in-3d/],
    ["guides", "/subPages/blog.html", t("Guides", "Guías"), /^\/subPages\/(blog|components)/]
];
const FINDER = "/subPages/find-your-car.html";
const isHere = (path, href, behind) => (path === href ? ' aria-current="page"' : behind.test(path) ? ' aria-current="true"' : "");

// The same page in the other language. page() fills in the address once the rest of the links are ready.
const other = (path, style) => `<a class="${style}" href="@other" data-language lang="${t("es", "en")}" hreflang="${t("es", "en")}"${style.includes("tool") ? ` aria-label="${t("Español (ES)", "English (EN)")}"` : ""}>${style.includes("tool") ? t("ES", "EN") : t("Español", "English")}</a>`;

const header = (path) => `<a class="skip" href="#main">${t("Skip to main content", "Ir al contenido")}</a>
<header class="head"><div class="wrap head__in">
<a class="brand" href="/">${mark}Engine Starters</a>
<nav class="nav" id="nav" aria-label="${t("Main", "Principal")}"><ul>${NAV.map(([key, href, label, behind]) => `<li data-menu-item="${key}"><a href="${href}"${isHere(path, href, behind)}>${label}</a><button class="nav__open" type="button" aria-expanded="false" aria-label="${t(`Open the menu: ${label}`, `Abrir el menú: ${label}`)}">${icon.down}</button></li>`).join("")}</ul></nav>
<div class="head__tools"><button class="tool tool--search" type="button" data-search>${icon.search}<span class="tool__label">${t("Search", "Buscar")}</span><kbd aria-hidden="true">/</kbd></button>${other(path, "tool tool--lang")}<a class="btn" href="${FINDER}"${path === FINDER ? ' aria-current="page"' : ""}>${t("Find your car", "Busca tu coche")}</a><button class="tool menu-btn" type="button" data-menu aria-haspopup="dialog">${icon.menu}<span class="tool__label">${t("Menu", "Menú")}</span></button></div>
</div><div class="head__floor" aria-hidden="true"></div></header>`;

// On phones and upright tablets the same doors are at the foot of the screen, within reach of the thumb.
const dock = (path, dark) => {
    const link = (key, picture, label) => { const [, href, name, behind] = NAV.find((entry) => entry[0] === key); return `<a href="${href}" data-dock="${key}"${isHere(path, href, behind)}>${picture}<span>${label || name}</span></a>`; };
    return `<nav class="dock${dark ? " is-dark" : ""}" aria-label="${t("Shortcuts", "Accesos rápidos")}">${link("brands", icon.garage)}${link("turn", icon.cube, t("In 3D", "En 3D"))}<button type="button" data-search>${icon.search}<span>${t("Search", "Buscar")}</span></button>${link("compare", icon.versus)}<button type="button" data-menu aria-haspopup="dialog">${icon.menu}<span>${t("Menu", "Menú")}</span></button></nav>`;
};

const footer = (path) => `<footer class="foot dark"><div class="wrap">
<div class="foot__grid">
<div><a class="brand" href="/">${mark}Engine Starters</a><p>${t("A buyer's guide to cars: side-by-side comparisons, real photos and plain ownership advice.", "Una guía para elegir coche: comparaciones cara a cara, fotos reales y consejos claros.")}</p></div>
<div><h2>${t("Find a car", "Elige coche")}</h2><ul><li><a href="${FINDER}">${t("Find your car", "Busca tu coche")}</a></li>${NAV.slice(0, 4).map(([, href, label]) => `<li><a href="${href}">${label}</a></li>`).join("")}</ul></div>
<div><h2>${t("Learn", "Aprende")}</h2><ul><li><a href="/subPages/blog.html">${t("Guides", "Guías")}</a></li><li><a href="/subPages/components.html">${t("Components", "Componentes")}</a></li><li><a href="/subPages/about.html">${t("About", "Quiénes somos")}</a></li><li>${other(path, "foot__lang")}</li></ul></div>
<div><h2>${t("Trust", "Confianza")}</h2><ul><li><a href="/subPages/editorial-policy.html">${t("Editorial policy", "Política editorial")}</a></li><li><a href="/subPages/photo-credits.html">${t("Photo credits", "Autores de las fotos")}</a></li><li><a href="/subPages/privacy-policy.html">${t("Privacy", "Privacidad")}</a></li><li><a href="/subPages/terms-and-conditions.html">${t("Terms", "Condiciones")}</a></li><li><a href="/subPages/contact.html">${t("Contact", "Contacto")}</a></li></ul></div>
</div>
<div class="foot__base"><p>&copy; <span data-year>2026</span> Engine Starters</p><p>${t("Prices and figures are a guide. Confirm them with the manufacturer before you buy.", "Precios y cifras orientativos. Confírmalos con la marca antes de comprar.")}</p></div>
</div></footer>`;

export function crumbs(trail) {
    return `<nav class="wrap" aria-label="${t("Breadcrumb", "Ruta")}"><ol class="crumbs">${trail.map(([label, href]) => `<li>${href ? `<a href="${href}">${esc(label)}</a>` : `<span aria-current="page">${esc(label)}</span>`}</li>`).join("")}</ol></nav>`;
}

const crumbData = (trail, path) => ({
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, href], index) => ({ "@type": "ListItem", position: index + 1, name, item: HOME + (href || path) }))
});
export const faqData = (faq) => ({ "@type": "FAQPage", mainEntity: faq.map((entry) => ({ "@type": "Question", name: entry.q, acceptedAnswer: { "@type": "Answer", text: entry.a } })) });

export function page({ path, title, description, main, trail, data = [], image = t("/images/share.jpg", "/images/share-es.jpg"), ads = false, scripts = [], noindex = false, dark = false, cls = "", head = "" }) {
    const bodyClass = [dark && "on-dark", main.includes('<nav class="local"') && "has-local", cls].filter(Boolean).join(" ");
    const graph = [...(trail ? [crumbData(trail, path)] : []), ...data];
    const address = path === "/index.html" ? "/" : path;
    const url = HOME + address;
    const html = `<!DOCTYPE html>
<html lang="${t("en", "es")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${noindex ? "noindex" : "index, follow, max-image-preview:large"}">
${noindex ? "" : `<link rel="canonical" href="${url}">\n<link rel="alternate" hreflang="en" href="${SITE}${address}">\n<link rel="alternate" hreflang="es" href="${SITE}/es${address}">\n<link rel="alternate" hreflang="x-default" href="${SITE}${address}">\n`}<meta name="theme-color" content="${dark ? "#08090a" : "#f3f3f1"}">
<link rel="icon" href="/images/logo/mark.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/images/logo/touch.png">
<link rel="preload" href="/fonts/mona-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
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
${graph.length ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}</script>\n` : ""}<script type="module" src="${versioned("/js/site.js")}"></script>
<script type="speculationrules">{"prefetch":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}]}</script>
${head}${(main.includes(" data-live=") ? [...scripts, "/js/live.js"] : scripts).map((src) => `<script type="module" src="${versioned(src)}"></script>\n`).join("")}${ads ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1971438271362376" crossorigin="anonymous"></script>\n<script defer src="${versioned("/js/ads.js")}"></script>\n` : ""}</head>
<body${bodyClass ? ` class="${bodyClass}"` : ""}>
${header(path)}
<main id="main">
${main}
</main>
${footer(path)}
${dock(path, dark)}
</body>
</html>
`;
    // Every address in the templates is the English one. The Spanish pages live under /es/.
    return (es ? html.replace(/ href="\/(?=subPages\/|[#"])/g, ' href="/es/').replace(/(\d) \$/g, "$1\u00a0$$") : html).replaceAll('href="@other"', `href="${es ? "" : "/es"}${address}"`);
}

// A page that opens in the showroom: one photo from edge to edge, the name over it and a few words at its foot.
// live: the car of the photo, { id, name }, when it has a 3D model. js/live.js brings it in; called says its name in the credit, on the pages that are not about it.
export const scene = ({ trail = "", kicker = "", name, photo, alt = "", foot = "", wrap = false, shade = false, live = null, called = false }) => `<section class="walk walk--one${shade ? " walk--shade" : ""}">
<div class="walk__top">${trail}</div>
<div class="bay"${live ? ` data-live="${live.id}"${called ? ` data-called="${esc(live.name)}"` : ""}` : ""}><picture class="bay__photo"><source media="(max-width: 599px)" srcset="${photo.tall}" width="900" height="1080"><img src="${photo.wide}" width="1920" height="1104" alt="${alt}" fetchpriority="high" decoding="async"></picture>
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
export const ad = (key) => `<aside class="ad" data-ad-slot-key="${key}" aria-label="${t("Advertisement", "Publicidad")}"><p class="ad__label">${t("Advertisement", "Publicidad")}</p><div data-ad-frame></div></aside>`;

export function photo(name, alt, { eager = false, sizes = "(max-width: 760px) 92vw, 600px" } = {}) {
    return `<div class="photo"><img src="/images/photos/${name}-1216.webp" srcset="/images/photos/${name}-640.webp 640w, /images/photos/${name}-1216.webp 1216w" sizes="${sizes}" width="1216" height="857" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></div>`;
}

export const faq = (entries) => `<div class="faq">${entries.map((entry) => `<details><summary>${esc(entry.q)}${icon.plus}</summary><p>${esc(entry.a)}</p></details>`).join("")}</div>`;
