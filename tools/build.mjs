// Builds every page of the site from content/ and data/. Run: node tools/build.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readSpecs, metric, show, economy, economyLabel, headline } from "../js/specs.js";
import { SHAPE, FROM_IMAGE, styles } from "./shapes.mjs";
import { page, crumbs, faqData, faq, more, button, ad, photo, photoOf, card, thumb, slot, icon, esc, inches, SITE, MAIL } from "./parts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const json = (file) => JSON.parse(read(file));
const written = [];
function write(file, text) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
}
function publish(options) {
    write(options.path.slice(1), page(options));
    if (!options.noindex) written.push(options.path);
}

/* ---------- Data ---------- */

const raw = json("data/car-data.json");
const content = { brands: json("content/brands.json"), types: json("content/types.json"), components: json("content/components.json") };
const credits = json("content/photos.json");
const slugKey = (slug) => slug.replace(/-/g, "");
const brands = Object.entries(content.brands).map(([slug, text]) => ({ slug, key: slugKey(slug), name: text.name, text }));

const cars = brands.flatMap((brand) => {
    const entry = raw[brand.key];
    if (!entry) throw new Error(`No data for ${brand.slug}`);
    return entry.models.map(({ id, name }) => {
        const spec = entry.specs[id];
        const car = {
            id: `${brand.key}.${id}`, b: brand.key, m: id, slug: brand.slug, brand: brand.name, model: name, name: name.startsWith(brand.name) ? name : `${brand.name} ${name}`,
            engine: spec.engine, gearbox: spec.transmission, assist: spec.driverAssist, warranty: spec.warranty, version: spec.version, tank: /([\d.]+) kWh/.test(spec.fuelTank) ? spec.fuelTank.replace(/.*?([\d.]+) kWh.*/, "$1 kWh battery") : /gal/i.test(spec.fuelTank) ? spec.fuelTank : null, economy: spec.mpg,
            ev: (/electric/i.test(spec.engine) && !/hybrid|V6/i.test(spec.engine)) || /range|mpge/i.test(spec.mpg), shape: SHAPE[id] || FROM_IMAGE[spec.image.split("/").pop()], ...readSpecs(spec)
        };
        if (car.range !== null && !car.test) throw new Error(`${car.id}: the range does not say its test (EPA, WLTP or CLTC)`);
        car.styles = styles(car);
        return car;
    });
});
const byId = Object.fromEntries(cars.map((car) => [car.id, car]));

// Every car has a photo in four sizes and someone to credit for it. The build stops if either is missing.
const LICENCE = {
    Unsplash: "https://unsplash.com/license", CC0: "https://creativecommons.org/publicdomain/zero/1.0/", "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
    "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0/", "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
    "CC BY-SA 3.0 de": "https://creativecommons.org/licenses/by-sa/3.0/de/", "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/"
};
for (const car of cars) {
    const credit = credits[car.id];
    if (!credit?.by || !credit.page || !LICENCE[credit.licence]) throw new Error(`${car.id}: photo without a complete credit in content/photos.json`);
    ["wide", "tall", "card", "thumb"].forEach((size) => { if (!fs.existsSync(path.join(root, photoOf(car, size)))) throw new Error(`${car.id}: no ${photoOf(car, size)}`); });
}
// What the photo shows, for readers who cannot see it.
const pictured = (car) => esc(credits[car.id].shows || car.name);
write("data/cars.json", JSON.stringify(cars.map(({ slug, styles: list, ...car }) => ({ ...car, slug, styles: list }))));

const compareUrl = (list) => `/subPages/car-comparison.html?${list.map((car, i) => `c${i + 1}b=${car.b}&amp;c${i + 1}m=${car.m}`).join("&amp;")}`;
const pick = (key, list) => {
    const known = list.filter((car) => car[key] !== null);
    if (known.length < 2) return null;
    return known.reduce((best, car) => ((metric(key).better === "low" ? car[key] < best[key] : car[key] > best[key]) ? car : best));
};

/* ---------- Pieces that need the data ---------- */

function modelTable(list, { withBrand = false, sortable = false } = {}) {
    const columns = [["price", "Price"], ["hp", "Power"], ["sec", "0-60 mph"], ["economy", "Economy"], ["cargo", "Cargo"]];
    const head = columns.map(([key, label]) => `<th scope="col"${sortable && key === "price" ? ' aria-sort="ascending"' : ""}>${sortable && key !== "economy" ? `<button type="button" data-sort="${key}">${label}</button>` : label}</th>`).join("");
    return `<div class="table-box"><table class="table models"${sortable ? " data-sortable" : ""}><thead><tr><th scope="col">Model</th>${head}<th scope="col"><span class="sr">Shortlist</span></th></tr></thead><tbody>${list.map((car) => {
        const name = withBrand ? car.name : car.model;
        return `<tr><th scope="row"><div class="cell-car"><div class="cell-car__photo">${thumb(car)}</div><div>${esc(name)}<small>${esc(car.engine)}</small></div></div></th>${columns.map(([key, label]) => `<td data-label="${key === "economy" ? economyLabel(car) : label}"${key !== "economy" ? ` data-value="${car[key] ?? ""}"` : ""}>${key === "economy" ? economy(car) : show(key, car)}</td>`).join("")}<td><button class="add" type="button" data-add="${car.id}" aria-pressed="false" aria-label="Add ${esc(car.name)} to comparison">Compare</button></td></tr>`;
    }).join("")}</tbody></table></div>`;
}
const GUIDE_NOTE = `<p class="note" style="margin-top:1.25rem">Figures are a guide and include past models. They change with year, market and trim, so confirm them with the manufacturer. Cargo is with the rear seats up and any third row folded. Electric ranges name their test. The year or trim in a photo may differ from the one measured.</p>`;

const resolve = (href, from) => {
    if (/^(https?:|mailto:|#)/.test(href)) return href;
    const target = path.posix.resolve(path.posix.dirname(from), href);
    return target === "/index.html" ? "/" : target;
};
const items = (list, from) => `<ul>${list.map((item) => `<li>${item.href ? `<a href="${resolve(item.href, from)}">${esc(item.label)}</a>. ${esc(item.note)}` : item.label ? `<strong>${esc(item.label)}.</strong> ${esc(item.text)}` : esc(item.text)}</li>`).join("")}</ul>`;
const rows = (blocks, from) => `<div class="rows">${blocks.map((block) => `<div class="row"><h3>${esc(block.h)}</h3><div>${block.p.map((text) => `<p>${esc(text)}</p>`).join("")}${block.items.length ? items(block.items, from) : ""}</div></div>`).join("")}</div>`;
const folds = (blocks, from) => `<div class="faq">${blocks.map((block) => `<details><summary>${esc(block.h)}${icon.plus}</summary><div class="fold">${block.p.map((text) => `<p>${esc(text)}</p>`).join("")}${block.items.length ? items(block.items, from) : ""}</div></details>`).join("")}</div>`;
const steps = (list) => `<ul class="steps">${list.map((item) => `<li><h3>${esc(item.label)}</h3><p>${esc(item.text)}</p></li>`).join("")}</ul>`;
// A link is named after the page it opens, never after an instruction such as "Review SUV priorities".
function related(list, from) {
    const named = list.map((item) => {
        const href = resolve(item.href, from).split("?")[0];
        const slug = href.split("/").pop().replace(".html", "");
        const label = href.includes("/brands/") ? `${brands.find((brand) => brand.slug === slug).name} models`
            : href.includes("/types/") ? TYPES.find((type) => type.slug === slug).name
            : href.includes("/blog/") ? GUIDE_NAME[slug]
            : href.includes("/components/") ? `${PARTS.find((part) => part[0] === slug)[1]}: what to check`
            : href.endsWith("/car-comparison.html") ? "Compare cars side by side" : item.label;
        return { ...item, href, label };
    });
    return named.filter((item, index) => item.href !== from && named.findIndex((other) => other.href === item.href) === index).slice(0, 6);
}
const linkCards = (list, from) => `<div class="links">${list.map((item) => `<a href="${resolve(item.href, from)}"><div><b>${esc(item.label)}</b>${item.note ? `<span>${esc(item.note)}</span>` : ""}</div>${icon.arrow}</a>`).join("")}</div>`;
const verdicts = (yes, yesTitle, no, noTitle) => `<div class="verdicts"><div class="verdict"><h3>${esc(yesTitle)}</h3><ul class="ticks">${yes.map((item) => `<li>${icon.yes}<span>${esc(item.text)}</span></li>`).join("")}</ul></div><div class="verdict verdict--no"><h3>${esc(noTitle)}</h3><ul class="ticks">${no.map((item) => `<li>${icon.no}<span>${esc(item.text)}</span></li>`).join("")}</ul></div></div>`;
const find = (text, pattern) => text.blocks.find((block) => pattern.test(block.h));
const section = (title, body, { cls = "", lead = "", id = "" } = {}) => `<section class="section ${cls}"${id ? ` id="${id}"` : ""}><div class="wrap">${title ? `<div class="section__head${lead ? " section__head--split" : ""}"><h2>${title}</h2>${lead ? `<p class="lead">${esc(lead)}</p>` : ""}</div>` : ""}${body}</div></section>`;
const questions = (entries, title = "Common questions", cls = "") => section("", `<div class="split"><h2>${title}</h2>${faq(entries)}</div>`, { cls });
const CLOSE = `<section class="close"><div class="wrap close__in"><h2>Two cars in mind? Put them side by side.</h2>${button("/subPages/car-comparison.html", "Compare cars", " btn--ink")}</div></section>`;
const title = (...options) => options.find((text) => text.length <= 62) || options[options.length - 1];
const trimmed = (text, limit = 158) => (text.length <= limit ? text : `${text.slice(0, limit).replace(/[\s,.;:]+\S*$/, "")}.`);

/* ---------- Home ---------- */

const TYPES = [
    ["compact", "Compact cars", "mini.cooper"], ["hatchback", "Hatchbacks", "volkswagen.golf"], ["sedan", "Sedans", "alfaromeo.giulia"], ["crossover", "Crossovers", "mazda.cx5"],
    ["suv", "SUVs", "landrover.defender"], ["pickup", "Pickups", "ford.f150"], ["minivan", "Minivans", "xpeng.x9"], ["luxury", "Luxury cars", "rollsroyce.phantom"],
    ["sports", "Sports cars", "audi.r8"], ["muscle", "Muscle cars", "dodge.challenger"], ["convertible", "Convertibles", "mazda.mx5"], ["electric", "Electric cars", "jaguar.ipace"]
].map(([slug, name, face]) => {
    const list = cars.filter((car) => car.styles.includes(slug));
    if (!list.some((car) => car.id === face)) throw new Error(`${slug}: ${face} is not one of its models`);
    return { slug, name, face: byId[face], list };
});

const styleGrid = `<div class="styles">${TYPES.map((type) => `<a class="style" href="/subPages/types/${type.slug}.html"><div class="photo">${card(type.face, { alt: pictured(type.face), sizes: "(max-width: 760px) 46vw, 310px" })}</div><b>${type.name}</b><span>${type.list.length} ${type.list.length === 1 ? "model" : "models"} to compare</span></a>`).join("")}</div>`;
const logoGrid = `<div class="logos">${brands.map((brand) => `<a class="logo" href="/subPages/brands/${brand.slug}.html"><img src="/images/logos/${brand.slug}.webp" alt="" loading="lazy" decoding="async"><span>${esc(brand.name)}</span></a>`).join("")}</div>`;
// The brand's cars in the order you walk past them: the ones named in "walk" first, then the rest.
const walkOrder = (brand) => {
    const list = cars.filter((car) => car.b === brand.key);
    const first = (brand.text.walk || []).map((name) => modelOf(name, brand));
    return [...first, ...list.filter((car) => !first.includes(car))];
};
const makerGrid = () => `<div class="makers" data-logos>${brands.map((brand) => {
    const list = walkOrder(brand);
    return `<a class="maker" href="/subPages/brands/${brand.slug}.html" data-name="${esc(brand.name.toLowerCase())}"><div class="photo">${card(list[0], { alt: pictured(list[0]), sizes: "(max-width: 760px) 92vw, 410px" })}</div><img class="maker__logo" src="/images/logos/${brand.slug}.webp" alt="" loading="lazy" decoding="async"><b>${esc(brand.name)}</b><span>From ${show("price", pick("price", list))}</span></a>`;
}).join("")}</div>`;

const guides = fs.readdirSync(path.join(root, "content/guides")).filter((file) => file.endsWith(".json")).map((file) => ({ slug: file.replace(".json", ""), ...json(`content/guides/${file}`) }));
const PARTS = [["engine", "Engine", "engine-bay", "How it feels, what it burns and which failures cost the most."], ["exterior", "Exterior and chassis", "chassis-brakes", "Body, suspension and brakes: what wears, what rusts and what a repair hides."], ["interior", "Interior", "car-interior", "Seats, controls and materials: the parts you use on every trip."]];
const GUIDE_NAME = {
    "brake-pads-ceramic-vs-semi-metallic": "Brake pads compared",
    "engine-oil-grades-explained-5w30-vs-0w20": "Engine oil grades",
    "timing-belt-vs-timing-chain-maintenance-guide": "Timing belt or timing chain",
    "used-car-prepurchase-inspection-checklist": "Used-car inspection checklist"
};
const GUIDE_LINE = {
    "brake-pads-ceramic-vs-semi-metallic": "Noise, dust, lifespan and the way you drive decide which pad makes sense.",
    "engine-oil-grades-explained-5w30-vs-0w20": "What the numbers mean, and why the manufacturer's approval comes first.",
    "timing-belt-vs-timing-chain-maintenance-guide": "One has a schedule, the other has a history. Both can end an engine.",
    "used-car-prepurchase-inspection-checklist": "Ten minutes of checks in the right order before you pay for a used car."
};
const keep = (text) => esc(text).replace(/\d+W-\d+|Pre-Purchase/g, '<span class="keep">$&</span>');
const guideCard = (guide, tag = "h3") => `<a class="guide" href="/subPages/blog/${guide.slug}.html">${photo(guide.image.replace(".jpg", ""), guide.alt)}<div><${tag}>${keep(guide.h1)}</${tag}><p>${esc(GUIDE_LINE[guide.slug] || guide.lead)}</p></div></a>`;

const heroCars = [byId["ford.mustang"], byId["chevrolet.camaro"]];
const hero = headline(heroCars);
const heroSlots = heroCars.map((car, index) => slot(car, Math.max(...heroCars.map((c) => c.L)), hero.facts[index], { sizes: "(max-width: 760px) 92vw, 46vw" }));
const COUNT = ["none", "one", "two", "three", "four"];
const heroSays = hero.index === null ? "These two come out level." : `The ${heroCars[hero.index].name} leads on ${hero.wins[hero.index] === hero.total ? `all ${COUNT[hero.total]}` : `${COUNT[hero.wins[hero.index]]} of the ${COUNT[hero.total]}`}.`;
const homeFaq = [
    { q: "Should I start with a body style or a brand?", a: "Start with body style if your needs are practical: seats, luggage, parking, towing. Start with a brand if you already know the size and shape you want." },
    { q: "Which figure matters most when comparing cars?", a: "No single figure wins on its own. Price, fuel economy, cargo space and warranty usually tell you the most, because they combine what a car costs with how easy it is to live with." },
    { q: "Does this work for used cars?", a: "Yes. Use the body style and brand pages to narrow the field, then the component pages and the used-car checklist to judge wear, service history and likely costs." }
];

publish({
    path: "/index.html", ads: true, dark: true, scripts: ["/js/home.js"],
    title: "Compare Cars Side by Side Before You Buy | Engine Starters",
    description: `Compare ${cars.length} car models from ${brands.length} brands side by side on price, power, economy and size, with real photos. Free, with no sign-up.`,
    data: [{ "@type": "WebSite", name: "Engine Starters", url: `${SITE}/` }, { "@type": "Organization", name: "Engine Starters", url: `${SITE}/`, logo: `${SITE}/images/logo/touch.png`, email: MAIL }, faqData(homeFaq)],
    main: `<section class="garage"><div class="wrap hero">
<div class="hero__top"><h1>Compare cars before you buy one.</h1><div class="hero__side"><p class="lead">${cars.length} models from ${brands.length} brands, side by side on price, pace, economy and space. Change either car below.</p><div class="tries"><button class="chip" type="button" data-try="ford.f150,chevrolet.silverado">F-150 or Silverado</button><button class="chip" type="button" data-try="toyota.rav4,honda.crv">RAV4 or CR-V</button><button class="chip" type="button" data-try="tesla.model_3,bmw.i4">Model 3 or i4</button></div></div></div>
<div class="stage" data-stage="home">${heroSlots.join("\n")}</div>
<div class="hero__foot"><a class="btn" data-stage-link href="${compareUrl(heroCars)}">See the full comparison${icon.arrow}</a><p class="note" data-stage-note>Yellow marks the better figure. ${heroSays}</p></div>
</div></section>

${section("Start with the shape.", styleGrid, { lead: "Twelve body styles, each with the models that fit it. The shape decides more than the badge." })}

<section class="section dark" id="market"><div class="wrap">
<div class="section__head section__head--split"><h2>All ${cars.length} models on one chart.</h2><p class="lead">Each dot is a car. Choose what to measure, tap a dot, and see what your money gets you nearby.</p></div>
<div data-map>
<div class="map__controls"><div class="chips" role="group" aria-label="Measure"><button class="chip" type="button" data-view="hp" aria-pressed="true">Power for the price</button><button class="chip" type="button" data-view="sec" aria-pressed="false">Pace for the price</button><button class="chip" type="button" data-view="cargo" aria-pressed="false">Space for the price</button><button class="chip" type="button" data-view="mpg" aria-pressed="false">Economy for the price</button></div>
<div class="chips" role="group" aria-label="Show"><button class="chip" type="button" data-style="" aria-pressed="true">All cars</button>${["hatchback", "sedan", "crossover", "suv", "pickup", "sports", "electric"].map((slug) => `<button class="chip" type="button" data-style="${slug}" aria-pressed="false">${TYPES.find((type) => type.slug === slug).name}</button>`).join("")}</div></div>
<div class="map"><div class="map__plot" data-plot tabindex="0" role="application" aria-label="Chart of every model. Use the left and right arrow keys to move between cars."></div><div class="map__card" data-card aria-live="polite"></div></div>
<p class="map__note" data-map-note></p>
</div></div></section>

${section(`${brands.length} brands, five models each.`, logoGrid, { lead: "Walk past the five cars of each brand, then see what the badge does well and where to be careful." })}

${ad("home_primary")}

<section class="section surface"><div class="wrap"><div class="section__head section__head--split"><h2>Know what you are looking at.</h2><p class="lead">Four short guides for the checks that save the most money.</p></div><div class="guides guides--lead">${guideCard(guides.find((guide) => guide.slug.startsWith("used-car")))}<div class="guides__list">${guides.filter((guide) => !guide.slug.startsWith("used-car")).map((guide) => guideCard(guide)).join("")}</div></div><p style="margin-top:2.5rem">${more("/subPages/components.html", "Engine, exterior and interior explained")}</p></div></section>

${questions(homeFaq)}
${CLOSE}`
});

/* ---------- Listings ---------- */

publish({
    path: "/subPages/brands.html", ads: true, title: `${brands.length} Car Brands Compared, Model by Model | Engine Starters`,
    description: `Browse ${brands.length} car brands. See photos, prices, power and economy of every model, plus who the brand suits and what to check first.`,
    trail: [["Home", "/"], ["Brands", ""]],
    main: `${crumbs([["Home", "/"], ["Brands"]])}
<section class="wrap open"><div class="open__in"><h1>Car brands</h1><p class="lead">Pick a brand to walk past its cars, see what they cost, and find which rivals to check before you decide.</p></div></section>
<section class="section section--flush"><div class="wrap"><div class="finder"><div class="field"><label for="brand-filter">Filter by name</label><input id="brand-filter" type="search" autocomplete="off" data-filter></div></div>${makerGrid()}<p class="note" data-none hidden style="margin-top:1.25rem">No brand matches that name.</p></div></section>
${ad("brands_directory")}
${section("The badge is a starting point.", steps([
        { label: "Choose the shape first", text: "A brand can be excellent at SUVs and ordinary at sedans. Settle the body style before the badge." },
        { label: "Look at one model, not the logo", text: "Quality, space and running costs vary more inside a brand than between two good brands." },
        { label: "Check a rival you had not considered", text: "Every brand page links the closest alternatives, so the choice is tested before you visit a dealer." }
    ]), { cls: "surface" })}
${CLOSE}`
});

publish({
    path: "/subPages/car-types.html", ads: true, title: "12 Car Body Styles Compared | Engine Starters",
    description: "Hatchback, sedan, crossover, SUV or pickup? See 12 body styles, what each one is good at, what it gives up and the models to compare.",
    trail: [["Home", "/"], ["Body styles", ""]],
    main: `${crumbs([["Home", "/"], ["Body styles"]])}
<section class="wrap open"><div class="open__in"><h1>Body styles</h1><p class="lead">The shape decides seats, luggage, parking and fuel more than the badge does. Pick one to see its models.</p></div></section>
<section class="section section--flush"><div class="wrap">${styleGrid}</div></section>
${ad("car_types_directory")}
${section("Three questions that settle it.", steps([
        { label: "Who sits in the back?", text: "Two child seats, three teenagers or an empty bench lead to different cars. Try the rear seats before the driving seat." },
        { label: "What goes in the boot?", text: "Shape matters as much as volume. A square opening swallows a buggy that a longer boot refuses." },
        { label: "Where does it park?", text: "Measure the garage and the street. Length and turning circle are felt every day; top speed is not." }
    ]), { cls: "surface" })}
${CLOSE}`
});

/* ---------- Brand pages ---------- */

// The figures inside the brand texts come from the data, so they cannot drift apart.
//   {XF price}                    a figure of a model of this brand
//   {lexus/ES price}              the same for another brand
//   {Stelvio vs Giulia lbs}       the difference between two models
//   {XF low price}, {XF high hp}  the model's name; the build stops if it is not the lowest or highest of its brand
const SAY = {
    price: (v) => `$${v.toLocaleString("en-US")}`, hp: (v) => `${v.toLocaleString("en-US")} hp`, torque: (v) => `${v.toLocaleString("en-US")} lb-ft`,
    sec: (v) => `${v.toFixed(1)} seconds`, mpg: (v) => `${Math.round(v)} mpg`, range: (v) => `${v} miles`,
    cargo: (v) => `${v} cu ft`, cargo3: (v) => `${v} cu ft`, lbs: (v) => `${v.toLocaleString("en-US")} lb`, L: (v) => inches(v), H: (v) => inches(v)
};
const TOKEN = new RegExp(`\\{([^{}]+?) (?:(low|high) )?(${Object.keys(SAY).join("|")})\\}`, "g");
function modelOf(name, brand) {
    const [slug, model] = name.includes("/") ? name.split("/") : [brand.slug, name];
    const car = cars.find((entry) => entry.slug === slug && entry.model === model);
    if (!car) throw new Error(`${brand.slug}: no model called "${name}"`);
    return car;
}
function fill(value, brand, list) {
    const text = value.replace(TOKEN, (token, name, edge, key) => {
        const [first, second] = name.split(" vs ").map((entry) => modelOf(entry, brand));
        const figures = [first, second].filter(Boolean).map((car) => car[key]);
        if (figures.some((figure) => figure === null)) throw new Error(`${brand.slug}: no figure for ${token}`);
        if (edge) {
            const all = list.map((car) => car[key]).filter((figure) => figure !== null);
            if (first[key] !== Math[edge === "low" ? "min" : "max"](...all)) throw new Error(`${brand.slug}: ${token} is not true`);
            return first.model;
        }
        return SAY[key](second ? Math.round(Math.abs(figures[0] - figures[1]) * 10) / 10 : figures[0]);
    });
    if (/[{}]/.test(text)) throw new Error(`${brand.slug}: unread token in "${text}"`);
    return text;
}

// The page opens with a walk past the brand's cars: one photo per car, side by side, and an index at the foot.
const source = (car) => {
    const { by, licence, page: href } = credits[car.id];
    return `<a href="${esc(href)}">${esc(by)}</a> (<a href="${LICENCE[licence]}">${licence}</a>)`;
};
function walk(brand, list, trail) {
    const bay = (car, index) => {
        const facts = [["Price", show("price", car)], [economyLabel(car), economy(car).replace(/ \((\w+)\)$/, " <small>$1</small>")], ["0-60 mph", show("sec", car)], ["Power", show("hp", car)]];
        return `<li class="bay" id="${car.m}"><picture class="bay__photo"><source media="(max-width: 599px)" srcset="${photoOf(car, "tall")}" width="900" height="1080"><img src="${photoOf(car, "wide")}" width="1920" height="1104" alt="${pictured(car)}"${index ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async" draggable="false"></picture>
<div class="wrap bay__in"><h2 style="--n:${car.model.length}">${esc(car.model)}</h2><div class="bay__foot"><dl>${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>${button(compareUrl([car]), car.model.length > 10 ? `Compare this car<span class="sr">: ${esc(car.model)}</span>` : `Compare the ${esc(car.model)}`)}</div></div></li>`;
    };
    return `<section class="walk" aria-label="${esc(brand.name)} showroom">
<div class="walk__top">${trail}<div class="wrap"><h1>${esc(brand.name)}</h1></div></div>
<ul class="walk__track" data-walk tabindex="0" aria-label="${esc(brand.name)} models. Use the left and right arrow keys to move between cars.">${list.map(bay).join("\n")}</ul>
<nav class="walk__index" data-walk-index aria-label="${esc(brand.name)} models"><div class="wrap">${list.map((car, index) => `<a href="#${car.m}"${index ? "" : ' aria-current="true"'}><b>${esc(car.model)}</b><span>${show("price", car)}</span></a>`).join("")}</div></nav>
</section>`;
}

for (const brand of brands) {
    const { text } = brand;
    const from = `/subPages/brands/${brand.slug}.html`;
    const list = cars.filter((car) => car.b === brand.key);
    // Models whose figures were announced and never sold stay out of the headline figures.
    const sold = list.filter((car) => !text.aside?.includes(car.model));
    const say = (value) => fill(value, brand, sold);
    const priced = [...list].sort((a, b) => a.price - b.price);
    const cheapest = pick("price", sold);
    const quick = pick("sec", sold);
    const room = pick("cargo", sold);
    const frugal = pick("mpg", sold);
    // Ranges from different tests are not comparable, so the longest one is picked among the cars of the most common test.
    const tested = Object.values(Object.groupBy(sold.filter((car) => car.range !== null), (car) => car.test)).sort((a, b) => b.length - a.length)[0];
    const far = pick("range", tested || []);
    const glance = [
        ["Lowest starting price", `${cheapest.model}, ${show("price", cheapest)}`],
        ["Quickest to 60 mph", `${quick.model}, ${show("sec", quick)}`],
        far ? [`Longest electric range (${far.test})`, `${far.model}, ${show("range", far)}`] : frugal ? ["Best fuel economy", `${frugal.model}, ${show("mpg", frugal)}`] : ["Most powerful", `${pick("hp", sold).model}, ${show("hp", pick("hp", sold))}`],
        ["Most cargo space", `${room.model}, ${show("cargo", room)}`]
    ];
    const bullets = (lines) => lines.map((line) => ({ text: say(line) }));
    const know = text.know.map(([heading, body]) => ({ h: say(heading), p: [say(body)], items: [] }));
    const asked = text.faq.map(([q, a]) => ({ q: say(q), a: say(a) }));
    const links = related(text.links.map(([place, note]) => ({ href: `/subPages/${place}.html`, note: say(note) })), from);
    const [own, rival] = text.versus.map((name) => modelOf(name, brand));
    const trail = [["Home", "/"], ["Brands", "/subPages/brands.html"], [brand.name, ""]];
    const crumbTrail = crumbs([trail[0], trail[1], [brand.name]]);
    const lead = esc(say(text.lead)).replace(/\b(Model|Series|Class) (?=[A-Z0-9]\b)/g, "$1&nbsp;");
    const action = button(compareUrl([own, rival]), `Compare ${esc(own.model)} and ${esc(rival.name)}`);
    const parade = walkOrder(brand);
    const other = list.filter((car) => credits[car.id].shows).map((car) => `The ${esc(car.model)} photo shows the ${esc(credits[car.id].shows)}.`).join(" ");

    publish({
        path: from, ads: true, trail, dark: true, data: [faqData(asked)], scripts: ["/js/showroom.js"], image: photoOf(parade[0], "wide"),
        title: title(`${brand.name} Models Compared: Price, Power, MPG | Engine Starters`, `${brand.name} Models Compared | Engine Starters`),
        description: trimmed(`${brand.name} models side by side: ${list.map((car) => car.model).join(", ")}. Prices from ${show("price", cheapest)}, power, economy and size, plus who should buy one.`),
        main: `${walk(brand, parade, crumbTrail)}
<section class="section walk__say"><div class="wrap"><p class="say">${lead}</p>${action}</div></section>
<section class="section"><div class="wrap"><div class="section__head"><h2>The ${esc(brand.name)} models we compare</h2></div>
<dl class="glance">${glance.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>
${modelTable(priced)}${GUIDE_NOTE}
<p class="note walk__credit">Photos: ${parade.map((car) => `${esc(car.model)} by ${source(car)}`).join(", ")}. Cropped and relit, with plates hidden. ${other} <a href="/subPages/photo-credits.html#${brand.slug}">All photo credits</a></p></div></section>
${section(`Is ${/^[AEIOU]/.test(brand.name) && !/^(SEAT)/.test(brand.name) ? "an" : "a"} ${esc(brand.name)} right for you?`, verdicts(bullets(text.yes), "Yes, if", bullets(text.no), "Look again, if"), { cls: "surface" })}
${section(`What to know about ${esc(brand.name)}`, rows(know, from))}
${questions(asked, `Questions about ${esc(brand.name)}`, "surface")}
${section("What to check next", linkCards(links, from))}
${CLOSE}`
    });
}

/* ---------- Body style pages ---------- */

for (const type of TYPES) {
    const text = content.types[type.slug];
    const from = `/subPages/types/${type.slug}.html`;
    const trail = [["Home", "/"], ["Body styles", "/subPages/car-types.html"], [type.name, ""]];
    const priced = [...type.list].sort((a, b) => a.price - b.price);
    const suits = find(text, /^Who this body style suits/);
    const limits = find(text, /^Common trade-offs/);
    const last = text.blocks.findIndex((block) => /^Where this category wins/.test(block.h));
    const deeper = text.blocks.slice(last + 1).filter((block) => !/^(Overview|Lifestyle Integration|Where to compare next)$/.test(block.h))
        .map((block) => ({ ...block, h: block.h.replace("Distinctive Features", "How they are built").replace("Pickup Categories", "Sizes") }));
    const near = [...(find(text, /^Closest alternatives/)?.items || []), ...(find(text, /^Where to narrow/)?.items || [])].filter((item) => item.href);
    const lead = text.lead;

    publish({
        path: from, ads: true, trail, data: [faqData(text.faq)],
        title: title(`${type.name}: ${type.list.length} Models Compared | Engine Starters`, `${type.name} Compared | Engine Starters`),
        description: trimmed(`${type.name} compared on price, power, economy and size. Who they suit, what they cost to live with, and ${type.list.length > 1 ? `${type.list.length} models` : "the models"} to check side by side.`),
        main: `${crumbs([trail[0], trail[1], [type.name]])}
<section class="wrap open open--split"><div class="open__in"><div class="open__text"><h1>${type.name}</h1><p class="lead">${esc(lead)}</p>${priced.length > 1 ? button("#models", `See ${priced.length} models`) : button("/subPages/car-comparison.html", "Compare cars")}</div><div class="photo">${card(type.face, { eager: true, alt: pictured(type.face), sizes: "(max-width: 760px) 92vw, 520px" })}</div></div></section>
${section("Who they suit", verdicts(suits.items, "A good fit for", limits.items, "Watch out for"), { cls: "surface" })}
${section(`${type.name} to compare`, `${modelTable(priced, { withBrand: true, sortable: priced.length > 4 })}${GUIDE_NOTE}`, { id: "models", lead: priced.length > 4 ? "Sort by the figure that matters to you, then add up to three cars to compare." : "" })}
${section("Living with one", rows(text.live, from), { cls: "surface" })}
${section("", `<div class="split"><h2>Common questions</h2><div>${faq(text.faq)}${deeper.length ? folds(deeper, from) : ""}</div></div>`)}
${section("Nearby alternatives", linkCards(related(near, from), from), { cls: "surface" })}
${CLOSE}`
    });
}

/* ---------- Components ---------- */

publish({
    path: "/subPages/components.html", ads: true, title: "Car Components Explained for Buyers | Engine Starters",
    description: "Engine, exterior and interior explained for people buying a car: what each system changes, what to inspect and which problems cost the most.",
    trail: [["Home", "/"], ["Components", ""]],
    main: `${crumbs([["Home", "/"], ["Components"]])}
<section class="wrap open"><div class="open__in"><h1>Car components</h1><p class="lead">You do not need to be a mechanic. You need to know what to look at, what to ask and when to walk away.</p></div></section>
<section class="section section--flush"><div class="wrap"><div class="guides guides--three">${PARTS.map(([slug, name, image, line]) => `<a class="guide" href="/subPages/components/${slug}.html">${photo(image, content.components[slug].alt)}<div><h2>${name}</h2><p>${line}</p></div></a>`).join("")}</div></div></section>
${ad("components_directory")}
<section class="section surface"><div class="wrap"><div class="section__head"><h2>Guides that go further</h2></div><div class="guides">${guides.map((guide) => guideCard(guide)).join("")}</div></div></section>
${CLOSE}`
});
for (const [slug, name, image] of PARTS) {
    const text = content.components[slug];
    const from = `/subPages/components/${slug}.html`;
    const trail = [["Home", "/"], ["Components", "/subPages/components.html"], [name, ""]];
    publish({
        path: from, ads: true, trail, data: [faqData(text.faq)], title: `${name.replace(" and chassis", "")}: What to Check Before You Buy | Engine Starters`,
        description: text.description,
        main: `${crumbs([trail[0], trail[1], [name]])}
<section class="wrap open open--split"><div class="open__in"><div class="open__text"><h1>${name}</h1><p class="lead">${esc(text.lead)}</p></div>${photo(image, text.alt, { eager: true })}</div></section>
${section("Before you buy", verdicts(text.ask, "Ask the seller", text.warn, "Stop if you see"), { cls: "surface" })}
${section("Check it in this order", steps(text.order))}
${section("What to know", rows(text.rows, from), { cls: "surface" })}
${questions(text.faq)}
${section("What to check next", linkCards(text.links, from), { cls: "surface" })}
${CLOSE}`
    });
}

/* ---------- Guides ---------- */

publish({
    path: "/subPages/blog.html", ads: true, title: "Car Maintenance and Buying Guides | Engine Starters",
    description: "Practical car guides: used-car inspection, brake pads, engine oil grades and timing belts, each with a short answer first.",
    trail: [["Home", "/"], ["Guides", ""]],
    main: `${crumbs([["Home", "/"], ["Guides"]])}
<section class="wrap open"><div class="open__in"><h1>Car guides</h1><p class="lead">Each one opens with the short answer. Read on only if you need the reasons.</p></div></section>
<section class="section section--flush"><div class="wrap"><div class="guides">${guides.map((guide) => guideCard(guide, "h2")).join("")}</div></div></section>
${ad("blog_directory")}
${CLOSE}`
});
const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
for (const guide of guides) {
    const from = `/subPages/blog/${guide.slug}.html`;
    const trail = [["Home", "/"], ["Guides", "/subPages/blog.html"], [guide.h1, ""]];
    const contents = [];
    const prose = guide.prose
        .replace(/<h2>(.*?)<\/h2>/g, (_, text) => { const id = slugify(text); contents.push([id, text]); return `<h2 id="${id}">${text}</h2>`; })
        .replace(/<figcaption>[\s\S]*?<\/figcaption>/g, "")
        .replace(/<img [^>]*?>/g, (tag) => {
            const name = tag.match(/src="[^"]*\/([^"/]+)\.jpg"/)[1];
            const alt = tag.match(/alt="([^"]*)"/)[1];
            return `<img src="/images/photos/${name}-1216.webp" srcset="/images/photos/${name}-640.webp 640w, /images/photos/${name}-1216.webp 1216w" sizes="(max-width: 760px) 92vw, 690px" width="1216" height="857" alt="${alt}" loading="lazy" decoding="async">`;
        })
        .replace(/href="([^"]+)"/g, (_, href) => `href="${resolve(href, from)}"`);
    const [box, read_] = guide.side;
    publish({
        path: from, trail, image: `/images/photos/${guide.image.replace(".jpg", "")}-1216.webp`,
        title: guide.title.length <= 62 ? guide.title : title(`${guide.h1} | Engine Starters`, guide.h1), description: trimmed(guide.description),
        data: [{ "@type": "Article", headline: guide.h1, description: guide.description, image: `${SITE}/images/photos/${guide.image.replace(".jpg", "")}-1216.webp`, mainEntityOfPage: SITE + from, author: { "@type": "Organization", name: "Engine Starters", url: `${SITE}/subPages/about.html` }, publisher: { "@type": "Organization", name: "Engine Starters", logo: { "@type": "ImageObject", url: `${SITE}/images/logo/touch.png` } } }, ...(guide.faq.length ? [faqData(guide.faq)] : [])],
        main: `${crumbs([trail[0], trail[1], [guide.h1]])}
<section class="wrap open open--split"><div class="open__in"><div class="open__text"><h1 style="font-size:clamp(2.1rem,4.4vw,3.9rem)">${keep(guide.h1)}</h1><p class="lead">${esc(guide.lead)}</p></div>${photo(guide.image.replace(".jpg", ""), guide.alt, { eager: true })}</div></section>
<section class="section section--flush"><div class="wrap read"><article class="prose">
<div class="answer"><h2>${esc(guide.quick.h)}</h2>${guide.quick.p.map((text) => `<p>${esc(text)}</p>`).join("")}<dl>${guide.quick.items.map((item) => `<div><dt>${esc(item.label)}</dt><dd>${esc(item.text)}</dd></div>`).join("")}</dl></div>
${prose}
<h2>${esc(guide.rule.h)}</h2>${guide.rule.p.map((text) => `<p>${esc(text)}</p>`).join("")}
</article><aside class="aside"><nav class="toc" aria-label="In this guide" data-toc><h2>In this guide</h2>${contents.map(([id, text]) => `<a href="#${id}">${text}</a>`).join("")}</nav>${box ? `<div><h2>${esc(box.h)}</h2>${box.items.map((item) => `<p style="margin-bottom:.75rem"><strong>${esc(item.label)}</strong> <span class="muted">${esc(item.text || "")}</span></p>`).join("")}</div>` : ""}</aside></div></section>
${guide.faq.length ? questions(guide.faq, "Common questions", "surface") : ""}
${read_ ? section("What to read next", linkCards(related(read_.items, from), from), { cls: guide.faq.length ? "" : "surface" }) : ""}
${CLOSE}`
    });
}

/* ---------- Comparison ---------- */

const compareFaq = [
    { q: "Can I share a comparison?", a: "Yes. The page address changes with the cars you choose, so you can bookmark it or send it to someone." },
    { q: "Why is fuel economy sometimes not ranked?", a: "Miles per gallon, MPG-equivalent and electric range measure different things. A petrol car and an electric car are shown on their own scales instead of being forced into one winner. Electric ranges are ranked only when they come from the same test, because the European one (WLTP) reads higher than the American one (EPA)." },
    { q: "Are these photos of the real cars?", a: "Yes. They are real photos by photographers who share their work under free licences, and each one is credited. We cropped them, darkened the background and hid the number plates. The year or trim in a photo may differ from the one whose figures we list." },
    { q: "Are these prices current?", a: "Treat them as a guide. Prices and equipment change with year, market and trim, and the list includes some past models. Confirm with the manufacturer or dealer before you decide." }
];
const samples = [["honda.civic", "toyota.corolla"], ["toyota.rav4", "honda.crv"], ["ford.f150", "chevrolet.silverado"], ["tesla.model_3", "bmw.i4"], ["mazda.mx5", "ford.mustang"], ["volkswagen.golf", "mazda.mazda3"]].map((pair) => pair.map((id) => { if (!byId[id]) throw new Error(`No car ${id}`); return byId[id]; }));
publish({
    path: "/subPages/car-comparison.html", ads: true, dark: true, scripts: ["/js/compare.js"], title: "Compare Cars Side by Side | Free Comparison Tool",
    description: `Compare up to three cars on price, power, 0-60, economy, cargo and size, with real photos. ${cars.length} models, free, with a link you can share.`,
    trail: [["Home", "/"], ["Compare", ""]], data: [faqData(compareFaq)],
    main: `<section class="garage">${crumbs([["Home", "/"], ["Compare"]])}
<div class="wrap open"><div class="open__in"><h1>Compare cars</h1><p class="lead">Choose two or three. The better figure is marked in yellow, and only when the two can be ranked.</p></div></div>
<div class="wrap"><div class="stage" data-stage="compare" style="--cars:2"></div><div class="compare-tools" data-tools></div><noscript><p class="note">The comparison tool needs JavaScript. You can still read every model's figures on the <a href="/subPages/brands.html">brand pages</a>.</p></noscript></div></section>
<div data-results aria-live="polite"></div>
${ad("compare_results")}
${section("Comparisons to start from", `<div class="duels">${samples.map((pair) => `<a class="duel" href="${compareUrl(pair)}"><div class="photo">${pair.map(thumb).join("")}</div><b>${esc(pair[0].name)} or ${esc(pair[1].name)}</b><span>${show("price", pair[0])} against ${show("price", pair[1])}</span></a>`).join("")}</div>`, { cls: "surface" })}
${questions(compareFaq, "How this works")}`
});

/* ---------- About, contact, legal, 404 ---------- */

publish({
    path: "/subPages/about.html", ads: true, title: "About Engine Starters: Clear Car Comparisons",
    description: "Engine Starters helps people choose a car with side-by-side comparisons, real photos, brand and body style pages, and plain ownership guides.",
    trail: [["Home", "/"], ["About", ""]],
    main: `${crumbs([["Home", "/"], ["About"]])}
<section class="wrap open open--split"><div class="open__in"><div class="open__text"><h1>We make car choices easier to see.</h1><p class="lead">Engine Starters is for buyers who want the useful differences between two cars without opening ten tabs.</p>${button("/subPages/car-comparison.html", "Compare cars")}</div><div class="photo">${card(byId["lotus.emira"], { eager: true, alt: pictured(byId["lotus.emira"]), sizes: "(max-width: 760px) 92vw, 520px" })}</div></div></section>
${section("How we work", steps([
        { label: "Explain before advising", text: "You should know what a body style, a brand's strength or a mechanical system really means before you spend money on it." },
        { label: "Show the trade-off", text: "Every car gives something up. We put price, economy, space and pace next to each other so the cost of each choice is visible." },
        { label: "Say what we do not know", text: "Figures change with year, market and trim. We tell you when to check with the manufacturer instead of guessing." }
    ]), { cls: "surface" })}
${section("What is here", linkCards([
        { href: "car-types.html", label: "Body styles", note: "Twelve shapes, with what each one is good at and what it gives up." }, { href: "brands.html", label: "Brands", note: `${brands.length} brands with their models, strengths and usual weak points.` }, { href: "car-comparison.html", label: "Comparison tool", note: `${cars.length} models on price, power, economy, cargo and size.` },
        { href: "blog.html", label: "Guides", note: "Used-car checks, brakes, oil and timing systems." }, { href: "components.html", label: "Components", note: "Engine, exterior and interior, explained for buyers." }, { href: "editorial-policy.html", label: "Editorial policy", note: "How we handle accuracy, photos, corrections and advertising." }
    ], "/subPages/about.html"))}
${CLOSE}`
});
publish({
    path: "/subPages/contact.html", title: "Contact Engine Starters", description: "Send Engine Starters a correction, a question or a partnership enquiry by email.",
    trail: [["Home", "/"], ["Contact", ""]],
    main: `${crumbs([["Home", "/"], ["Contact"]])}
<section class="wrap open"><div class="open__in"><h1>Contact</h1><p class="lead">Found a wrong figure, missing a car or want to work with us? Write to <a href="mailto:${MAIL}">${MAIL}</a> or use the form.</p></div></section>
<section class="section section--flush"><div class="wrap read"><form class="form" data-contact><div class="field"><label for="c-name">Name</label><input id="c-name" name="name" type="text" required autocomplete="name"></div><div class="field"><label for="c-email">Email</label><input id="c-email" name="email" type="email" required autocomplete="email"></div><div class="field field--wide"><label for="c-subject">Subject</label><input id="c-subject" name="subject" type="text" required></div><div class="field field--wide"><label for="c-message">Message</label><textarea id="c-message" name="message" required></textarea></div><div class="field--wide"><button class="btn" type="submit">Open email draft${icon.arrow}</button><p class="note" style="margin-top:1rem" data-contact-status role="status">This opens a draft in your own email app. Nothing is sent until you send it there.</p></div></form>
<aside class="aside"><div><h2>Reporting a mistake?</h2><p class="muted">Include the page address, what is wrong and, if you have one, a source for the right figure.</p></div></aside></div></section>`
});
const LEGAL = [["editorial-policy", "Editorial policy", "How Engine Starters handles accuracy, corrections, photos and advertising independence."], ["privacy-policy", "Privacy policy", "What Engine Starters loads, what advertising providers may collect, and how the contact form and comparison links work."], ["terms-and-conditions", "Terms and conditions", "The terms for using Engine Starters: general information, not professional advice, and figures that need confirming."]];
for (const [slug, name, description] of LEGAL) {
    publish({
        path: `/subPages/${slug}.html`, title: `${name} | Engine Starters`, description, trail: [["Home", "/"], [name, ""]],
        main: `${crumbs([["Home", "/"], [name]])}
<section class="wrap open"><div class="open__in"><h1 style="font-size:clamp(2.1rem,4.4vw,3.9rem)">${name}</h1></div></section>
<section class="section section--flush"><div class="wrap"><div class="prose" style="max-width:43rem">${read(`content/legal/${slug}.html`).replace(/<h1>.*?<\/h1>\s*/, "").replace(/href="([a-z-]+\.html)"/g, 'href="/subPages/$1"')}</div></div></section>`
    });
}
publish({
    path: "/404.html", noindex: true, title: "Page not found | Engine Starters", description: "This page does not exist. Search for a car, brand or guide, or start a comparison.",
    main: `<section class="wrap open" style="padding-top:clamp(3rem,8vw,6rem)"><div class="open__in"><h1>This road ends here.</h1><p class="lead">The page has moved or never existed. Search for a car or pick a route below.</p><p><button class="btn" type="button" data-search>${icon.search}Search the site</button></p></div></section>
<section class="section section--flush"><div class="wrap"><div class="lost photo"><img src="${photoOf(byId["mazda.mx5"], "wide")}" width="1920" height="1104" alt="${pictured(byId["mazda.mx5"])}" decoding="async"></div>${linkCards([{ href: "/subPages/car-comparison.html", label: "Compare cars", note: "Two or three models side by side." }, { href: "/subPages/brands.html", label: "Brands", note: `${brands.length} brands and their models.` }, { href: "/subPages/car-types.html", label: "Body styles", note: "Twelve shapes and the models that fit them." }], "/404.html")}</div></section>`
});

/* ---------- Photo credits ---------- */

const authors = new Set(cars.map((car) => credits[car.id].by)).size;
publish({
    path: "/subPages/photo-credits.html", title: "Photo Credits: Who Took Each Car Photo | Engine Starters",
    description: `The ${cars.length} car photos on Engine Starters, with the photographer, the licence and the original of each one.`,
    trail: [["Home", "/"], ["Photo credits", ""]],
    main: `${crumbs([["Home", "/"], ["Photo credits"]])}
<section class="wrap open"><div class="open__in"><h1>Photo credits</h1><p class="lead">The cars on this site are real. ${authors} photographers took these ${cars.length} photos and share them for free. Thank you to all of them.</p></div></section>
<section class="section section--flush"><div class="wrap">
<div class="prose" style="max-width:46rem"><h2>What we changed</h2><p>We cropped every photo, darkened and blurred what is behind the car, adjusted the light and hid number plates. In a few we also removed a sign or a passer-by behind the car. The cars themselves are as they were photographed.</p><p>Photos under a CC BY-SA licence keep it: you can reuse our version on the same terms, with credit to the photographer. The photographers have no part in this site and do not endorse what it says.</p></div>
${brands.map((brand) => `<section class="credits" id="${brand.slug}"><h2>${esc(brand.name)}</h2><ul>${cars.filter((car) => car.b === brand.key).map((car) => `<li>${thumb(car)}<div><b>${esc(car.model)}</b>${credits[car.id].shows ? `<span>Shows the ${esc(credits[car.id].shows)}</span>` : ""}<span>Photo by ${esc(credits[car.id].by)}</span><span><a href="${esc(credits[car.id].page)}">Original${credits[car.id].licence === "Unsplash" ? " on Unsplash" : " on Wikimedia Commons"}</a>, <a href="${LICENCE[credits[car.id].licence]}">${credits[car.id].licence === "Unsplash" ? "Unsplash License" : credits[car.id].licence}</a></span></div></li>`).join("")}</ul></section>`).join("\n")}
</div></section>`
});

/* ---------- Moved pages, search index, sitemap ---------- */

for (const [from, to, label] of json("content/redirects.json")) {
    write(from, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page moved | Engine Starters</title>
<link rel="canonical" href="${SITE}${to}">
<meta http-equiv="refresh" content="0; url=${to}">
</head>
<body>
<h1>This page has moved</h1>
<p>Continue to <a href="${to}">${esc(label)}</a>.</p>
</body>
</html>
`);
}
write("data/pages.json", JSON.stringify([
    ...brands.map((brand) => ["Brand", brand.name, `/subPages/brands/${brand.slug}.html`]), ...TYPES.map((type) => ["Body style", type.name, `/subPages/types/${type.slug}.html`]),
    ...guides.map((guide) => ["Guide", guide.h1, `/subPages/blog/${guide.slug}.html`]), ...PARTS.map(([slug, name]) => ["Component", name, `/subPages/components/${slug}.html`]),
    ["Page", "About", "/subPages/about.html"], ["Page", "Contact", "/subPages/contact.html"], ["Page", "Editorial policy", "/subPages/editorial-policy.html"], ["Page", "Photo credits", "/subPages/photo-credits.html"]
]));
const today = new Date().toISOString().slice(0, 10);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${written.map((file) => `  <url><loc>${SITE}${file === "/index.html" ? "/" : file}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`);
console.log(`${written.length} pages, ${cars.length} cars, ${brands.length} brands`);
