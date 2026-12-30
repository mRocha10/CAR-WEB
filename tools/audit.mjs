// Checks every built page: links, anchors, images, headings, metadata, structured data and the pairs of languages. Run: node tools/audit.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const issues = [];
const pages = [];
(function visit(folder) {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
        if (entry.name.startsWith(".") || ["content", "tools", "prueba", "node_modules"].includes(entry.name)) continue;
        const file = path.join(folder, entry.name);
        if (entry.isDirectory()) visit(file);
        else if (entry.name.endsWith(".html")) pages.push(file);
    }
})(root);

const html = Object.fromEntries(pages.map((file) => [file, fs.readFileSync(file, "utf8")]));
const seen = { en: { title: {}, description: {} }, es: { title: {}, description: {} } };
// Words that only appear in Spanish pages when something was left in English. Names of cars, sources and licences do not count.
const ENGLISH = /\b(the|and|with|from|which|your|you|than|cheaper|miles|feet|gallon|horsepower|warranty|compare|see all|speed automatic)\b/i;
const NAMES = /The Drive|Which\?|Buyers Guide|Your Driving Costs|Land Rover|Photo(?:graph)?s? by|https?:\S+/g;
const linked = new Set();
let redirects = 0;

for (const file of pages) {
    const name = path.relative(root, file).replace(/\\/g, "/");
    const text = html[file];
    const say = (message) => issues.push(`${name}: ${message}`);
    const lang = name.startsWith("es/") ? "es" : "en";
    const moved = text.includes('http-equiv="refresh"');
    redirects += moved;

    for (const [, value] of text.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
        const url = value.replace(/&amp;/g, "&");
        if (/^(https?:|mailto:|data:|\/\/)/.test(url)) continue;
        const [address, hash] = url.split("#");
        const clean = address.split("?")[0];
        const target = !clean ? file : path.join(root, clean.endsWith("/") ? `${clean}index.html` : clean);
        if (!fs.existsSync(target)) say(`broken link ${value}`);
        else if (/\?/.test(address) && !clean.includes(".") && !hash) say(`${value} would be one more page for a search engine: what it chooses goes after a "#"`);
        else if (hash && !hash.includes("=") && html[target] && !html[target].includes(`id="${hash}"`)) say(`missing anchor ${value}`);
        linked.add(target);
    }
    for (const [, list] of text.matchAll(/srcset="([^"]*)"/g)) {
        list.split(",").map((entry) => entry.trim().split(" ")[0]).filter((url) => !fs.existsSync(path.join(root, url))).forEach((url) => say(`missing image ${url}`));
    }
    // The pictures of a car in the room of its brand.
    for (const [, car] of text.matchAll(/data-file="([^"]*)"/g)) ["", "-small", "-near"].filter((size) => !fs.existsSync(path.join(root, `${car}${size}.avif`))).forEach((size) => say(`missing image ${car}${size}.avif`));
    if ((text.match(/<h1[\s>]/g) || []).length !== 1) say("needs exactly one h1");
    for (const [tag] of text.matchAll(/<img\b[^>]*>/g)) if (!/\balt="/.test(tag)) say(`image without alt ${tag.slice(0, 80)}`);
    const ids = [...text.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    if (new Set(ids).size !== ids.length) say("repeated id");
    if (/undefined|NaN|\[object/.test(text.replace(/<script[\s\S]*?<\/script>/g, ""))) say("contains undefined or NaN");
    if (!moved && !text.includes(`<html lang="${lang}"`)) say(`the page does not say it is in ${lang}`);
    if (!moved) {
        // Only the two language links may cross to the other language.
        const crossing = [...text.matchAll(/<a\b[^>]*href="(\/[^"]*)"[^>]*>/g)].filter(([tag, url]) => !tag.includes("data-language") && !/\.(css|js|webp|svg|jpg|png|ico|json|zip)/.test(url) && url.startsWith("/es/") !== (lang === "es"));
        if (crossing.length) say(`${crossing.length} links go to the other language, first ${crossing[0][1]}`);
    }
    if (lang === "es" && name !== "es/creditos/index.html") {
        // The names of the authors stay as they are.
        const words = text.replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<(\w+)[^>]* translate="no">[\s\S]*?<\/\1>/g, "").replace(/\b(miles de|de miles|hay miles)\b/gi, "").replace(/<[^>]*?(?:alt|aria-label|placeholder)="([^"]*)"[^>]*>/g, " $1 | ").replace(/<[^>]+>/g, " | ").replace(NAMES, "");
        const left = words.split("|").find((part) => ENGLISH.test(part));
        if (left) say(`English left: ${left.trim().slice(0, 90)}`);
    }
    if (moved || /(^|\/)404\.html$/.test(name)) continue;

    if (!text.includes('rel="canonical"')) say("no canonical");
    for (const [key, pattern, limit] of [["title", /<title>(.*?)<\/title>/, 65], ["description", /name="description" content="(.*?)"/, 165]]) {
        const value = text.match(pattern)?.[1] || "";
        if (!value) say(`no ${key}`);
        if (value.length > limit) say(`${key} has ${value.length} characters`);
        if (seen[lang][key][value]) say(`same ${key} as ${seen[lang][key][value]}`);
        seen[lang][key][value] = name;
    }
    for (const [, data] of text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
        try { JSON.parse(data); } catch { say("invalid structured data"); }
    }
    const canonical = text.match(/rel="canonical" href="([^"]+)"/)?.[1];
    const versions = Object.fromEntries([...text.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(([, code, url]) => [code, url]));
    if (versions[lang] !== canonical) say("its own language link is not its address");
    if (versions["x-default"] !== versions.en) say("the default version is not the English one");
    const other = versions[lang === "es" ? "en" : "es"];
    const twin = other && path.join(root, new URL(other).pathname.replace(/\/$/, "/index.html"));
    if (!twin || !html[twin]) say("no page in the other language");
    else if (!html[twin].includes(`hreflang="${lang}" href="${canonical}"`)) say("the page in the other language does not link back");
    if (canonical && !fs.readFileSync(path.join(root, "sitemap.xml"), "utf8").includes(`<loc>${canonical}</loc>`)) say("not in the sitemap");
}
pages.filter((file) => !linked.has(file) && !html[file].includes('http-equiv="refresh"') && path.basename(file) !== "404.html").forEach((file) => issues.push(`${path.relative(root, file)}: nothing links here`));

// No ads next to Sketchfab's viewer: its terms forbid commercial use without written permission.
const turning = JSON.parse(fs.readFileSync(path.join(root, "data/models.json"), "utf8"));
for (const file of pages.filter((file) => html[file].includes("/js/ads.js") || html[file].includes("data-ad-slot-key"))) if (html[file].includes("sketchfab.com/") || [...html[file].matchAll(/ data-(?:live|car|slot|turn)="([a-z0-9.,]+)"/gi)].some(([, ids]) => ids.split(",").some((id) => turning[id]?.uid))) issues.push(`${path.relative(root, file)}: ads on a page with the 3D viewer`);

// The cars on their platforms while the viewer loads: two pictures of each model.
// The photos that stand on the platform, in two sizes.
const flat = JSON.parse(fs.readFileSync(path.join(root, "content/reliefs.json"), "utf8"));
for (const id of Object.keys(flat)) for (const size of ["", "-small"]) if (!fs.existsSync(path.join(root, `images/relief/${id.replace(".", "-")}${size}.webp`))) issues.push(`content/reliefs.json: ${id} has no images/relief/${id.replace(".", "-")}${size}.webp`);
for (const name of fs.readdirSync(path.join(root, "images/relief"))) if (!flat[name.replace(/(-small)?\.webp$/, "").replace("-", ".")]) issues.push(`images/relief/${name}: nobody uses it`);
for (const car of Object.keys(JSON.parse(fs.readFileSync(path.join(root, "content/pose.json"), "utf8")))) for (const size of ["", "-small"]) if (!fs.existsSync(path.join(root, `images/pose/${car.replace(".", "-")}${size}.avif`))) issues.push(`content/pose.json: missing picture of ${car}${size}`);
// The lamps of the cars in 3D: each one needs its picture.
for (const car of Object.keys(JSON.parse(fs.readFileSync(path.join(root, "content/lamps.json"), "utf8")))) if (!fs.existsSync(path.join(root, `images/lamps/${car.replace(".", "-")}.webp`))) issues.push(`content/lamps.json: no picture of the lamps of ${car}`);

console.log(`${pages.length - redirects} pages and ${redirects} redirects checked, ${issues.length} issues`);
issues.forEach((issue) => console.log(`- ${issue}`));
process.exitCode = issues.length ? 1 : 0;
