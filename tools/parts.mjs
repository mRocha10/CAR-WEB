// Shared pieces of every page: head, header, footer, icons and small helpers.
import { icon } from "../js/icons.js";

export { icon };
export { slot, inches } from "../js/slot.js";
export { carUrl, photoOf, card, thumb } from "../js/photo.js";

export const SITE = "https://enginestarters.org";
export const MAIL = "contact@enginestarters.org";
export const esc = (text) => String(text).replace(/&(?!#?\w+;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const mark = `<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="15" fill="#101416"/><circle cx="15" cy="15" r="11.4" fill="#ffcc00"/><path d="M15 7.6v6.2" stroke="#101416" stroke-width="2.6" stroke-linecap="round"/><path d="M10.9 10.7a6 6 0 1 0 8.2 0" fill="none" stroke="#101416" stroke-width="2.6" stroke-linecap="round"/></svg>`;

const NAV = [
    ["/subPages/find-your-car.html", "Find a car"],
    ["/subPages/car-comparison.html", "Compare"],
    ["/subPages/car-types.html", "Body styles"],
    ["/subPages/brands.html", "Brands"],
    ["/subPages/blog.html", "Guides"],
    ["/subPages/components.html", "Components"]
];

const header = (path) => `<a class="skip" href="#main">Skip to main content</a>
<header class="head"><div class="wrap head__in">
<a class="brand" href="/">${mark}Engine Starters</a>
<nav class="nav" id="nav" aria-label="Main">${NAV.map(([href, label]) => {
        const section = href.replace(".html", "").replace("car-types", "types");
        const here = path === href || path.startsWith(`${section}/`);
        return `<a href="${href}"${here ? ` aria-current="${path === href ? "page" : "true"}"` : ""}>${label}</a>`;
    }).join("")}</nav>
<div class="head__tools"><button class="tool" type="button" data-search>${icon.search}<span class="tool__label">Search</span></button><a class="btn btn--ink" href="/subPages/car-comparison.html">Compare cars</a><button class="tool menu-btn" type="button" data-menu aria-expanded="false" aria-controls="nav">${icon.menu}<span class="tool__label">Menu</span></button></div>
</div></header>`;

const footer = `<footer class="foot dark"><div class="wrap">
<div class="foot__grid">
<div><a class="brand" href="/">${mark}Engine Starters</a><p>A buyer's guide to cars: side-by-side comparisons, real photos and plain ownership advice.</p></div>
<div><h2>Find a car</h2><ul><li><a href="/subPages/find-your-car.html">Find your car</a></li><li><a href="/subPages/car-comparison.html">Compare cars</a></li><li><a href="/subPages/car-types.html">Body styles</a></li><li><a href="/subPages/brands.html">Brands</a></li></ul></div>
<div><h2>Learn</h2><ul><li><a href="/subPages/blog.html">Guides</a></li><li><a href="/subPages/components.html">Components</a></li><li><a href="/subPages/about.html">About</a></li></ul></div>
<div><h2>Trust</h2><ul><li><a href="/subPages/editorial-policy.html">Editorial policy</a></li><li><a href="/subPages/photo-credits.html">Photo credits</a></li><li><a href="/subPages/privacy-policy.html">Privacy</a></li><li><a href="/subPages/terms-and-conditions.html">Terms</a></li><li><a href="/subPages/contact.html">Contact</a></li></ul></div>
</div>
<div class="foot__base"><p>&copy; <span data-year>2026</span> Engine Starters</p><p>Prices and figures are a guide. Confirm them with the manufacturer before you buy.</p></div>
</div></footer>`;

export function crumbs(trail) {
    return `<nav class="wrap" aria-label="Breadcrumb"><ol class="crumbs">${trail.map(([label, href]) => `<li>${href ? `<a href="${href}">${esc(label)}</a>` : `<span aria-current="page">${esc(label)}</span>`}</li>`).join("")}</ol></nav>`;
}

const crumbData = (trail, path) => ({
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, href], index) => ({ "@type": "ListItem", position: index + 1, name, item: SITE + (href || path) }))
});
export const faqData = (faq) => ({ "@type": "FAQPage", mainEntity: faq.map((entry) => ({ "@type": "Question", name: entry.q, acceptedAnswer: { "@type": "Answer", text: entry.a } })) });

export function page({ path, title, description, main, trail, data = [], image = "/images/share.jpg", ads = false, scripts = [], noindex = false, dark = false, cls = "" }) {
    const graph = [...(trail ? [crumbData(trail, path)] : []), ...data];
    const url = SITE + (path === "/index.html" ? "/" : path);
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${noindex ? "noindex" : "index, follow, max-image-preview:large"}">
${noindex ? "" : `<link rel="canonical" href="${url}">\n`}<meta name="theme-color" content="${dark ? "#08090a" : "#eef0f1"}">
<link rel="icon" href="/images/logo/mark.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/images/logo/touch.png">
<link rel="preload" href="/fonts/mona-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css">
<meta property="og:site_name" content="Engine Starters">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}${image}">
<meta name="twitter:card" content="summary_large_image">
${graph.length ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}</script>\n` : ""}<script type="module" src="/js/site.js"></script>
${scripts.map((src) => `<script type="module" src="${src}"></script>\n`).join("")}${ads ? '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1971438271362376" crossorigin="anonymous"></script>\n<script defer src="/js/ads.js"></script>\n' : ""}</head>
<body${dark || cls ? ` class="${[dark && "on-dark", cls].filter(Boolean).join(" ")}"` : ""}>
${header(path)}
<main id="main">
${main}
</main>
${footer}
</body>
</html>
`;
}

// A page that opens in the showroom: one photo from edge to edge, the name over it and a few words at its foot.
export const scene = ({ trail = "", kicker = "", name, photo, alt = "", foot = "", wrap = false, shade = false }) => `<section class="walk walk--one${shade ? " walk--shade" : ""}">
<div class="walk__top">${trail}</div>
<div class="bay"><picture class="bay__photo"><source media="(max-width: 599px)" srcset="${photo.tall}" width="900" height="1080"><img src="${photo.wide}" width="1920" height="1104" alt="${alt}" fetchpriority="high" decoding="async"></picture>
<div class="wrap bay__in"><h1${wrap ? ' class="is-long"' : ` style="--n:${name.length}"`}>${kicker ? `<span>${esc(kicker)}</span> ` : ""}${esc(name)}</h1><div class="bay__foot">${foot}</div></div></div>
</section>`;

export const more = (href, label) => `<a class="more" href="${href}">${label}${icon.arrow}</a>`;
export const button = (href, label, style = "") => `<a class="btn${style}" href="${href}">${label}${icon.arrow}</a>`;
export const ad = (key) => `<aside class="ad" data-ad-slot-key="${key}" aria-label="Advertisement"><p class="ad__label">Advertisement</p><div data-ad-frame></div></aside>`;

export function photo(name, alt, { eager = false, sizes = "(max-width: 760px) 92vw, 600px" } = {}) {
    return `<div class="photo"><img src="/images/photos/${name}-1216.webp" srcset="/images/photos/${name}-640.webp 640w, /images/photos/${name}-1216.webp 1216w" sizes="${sizes}" width="1216" height="857" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></div>`;
}

export const faq = (entries) => `<div class="faq">${entries.map((entry) => `<details><summary>${esc(entry.q)}${icon.plus}</summary><p>${esc(entry.a)}</p></details>`).join("")}</div>`;
