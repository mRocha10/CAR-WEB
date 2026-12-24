// Checks every built page: links, anchors, images, headings, metadata and structured data. Run: node tools/audit.mjs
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
const seen = { title: {}, description: {} };
const linked = new Set();
let redirects = 0;

for (const file of pages) {
    const name = path.relative(root, file).replace(/\\/g, "/");
    const text = html[file];
    const say = (message) => issues.push(`${name}: ${message}`);
    const moved = text.includes('http-equiv="refresh"');
    redirects += moved;

    for (const [, value] of text.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
        const url = value.replace(/&amp;/g, "&");
        if (/^(https?:|mailto:|data:|\/\/)/.test(url)) continue;
        const [address, hash] = url.split("#");
        const clean = address.split("?")[0];
        const target = !clean ? file : path.join(root, clean.endsWith("/") ? `${clean}index.html` : clean);
        if (!fs.existsSync(target)) say(`broken link ${value}`);
        else if (hash && html[target] && !html[target].includes(`id="${hash}"`)) say(`missing anchor ${value}`);
        linked.add(target);
    }
    for (const [, list] of text.matchAll(/srcset="([^"]*)"/g)) {
        list.split(",").map((entry) => entry.trim().split(" ")[0]).filter((url) => !fs.existsSync(path.join(root, url))).forEach((url) => say(`missing image ${url}`));
    }
    if ((text.match(/<h1[\s>]/g) || []).length !== 1) say("needs exactly one h1");
    for (const [tag] of text.matchAll(/<img\b[^>]*>/g)) if (!/\balt="/.test(tag)) say(`image without alt ${tag.slice(0, 80)}`);
    const ids = [...text.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    if (new Set(ids).size !== ids.length) say("repeated id");
    if (/undefined|NaN|\[object/.test(text.replace(/<script[\s\S]*?<\/script>/g, ""))) say("contains undefined or NaN");
    if (moved || name === "404.html") continue;

    if (!text.includes('rel="canonical"')) say("no canonical");
    for (const [key, pattern, limit] of [["title", /<title>(.*?)<\/title>/, 65], ["description", /name="description" content="(.*?)"/, 165]]) {
        const value = text.match(pattern)?.[1] || "";
        if (!value) say(`no ${key}`);
        if (value.length > limit) say(`${key} has ${value.length} characters`);
        if (seen[key][value]) say(`same ${key} as ${seen[key][value]}`);
        seen[key][value] = name;
    }
    for (const [, data] of text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
        try { JSON.parse(data); } catch { say("invalid structured data"); }
    }
    const canonical = text.match(/rel="canonical" href="([^"]+)"/)?.[1];
    if (canonical && !fs.readFileSync(path.join(root, "sitemap.xml"), "utf8").includes(`<loc>${canonical}</loc>`)) say("not in the sitemap");
}
pages.filter((file) => !linked.has(file) && !html[file].includes('http-equiv="refresh"') && path.basename(file) !== "404.html").forEach((file) => issues.push(`${path.relative(root, file)}: nothing links here`));

console.log(`${pages.length - redirects} pages and ${redirects} redirects checked, ${issues.length} issues`);
issues.forEach((issue) => console.log(`- ${issue}`));
process.exitCode = issues.length ? 1 : 0;
