// The page of one car: its photo and figures, where it stands among cars of its kind, what it costs a month, its rivals and the sources.
import { metric, show, economy, economyLabel } from "../js/specs.js";
import { rivals } from "../js/rivals.js";
import { dollars, sizeText, cargoText } from "../js/verdict.js";
import { DEFAULTS, fields, monthly, money } from "../js/cost.js";
import { esc, icon, button, card, photoOf, crumbs, scene } from "./parts.mjs";
import { cars, brands, credits, pictured, source, compareUrl, carUrl } from "./data.mjs";
import { fill } from "./fill.mjs";

/* Where it stands */
const OPEN = ["sports", "muscle", "convertible"];
const KIND = { hatchback: "hatchbacks", sedan: "sedans", crossover: "crossovers", suv: "SUVs", pickup: "pickups" };
// The cars it is measured against. Kinds with very few models borrow their closest neighbors.
export function peers(car) {
    const kind = Object.keys(KIND).find((style) => car.styles.includes(style));
    if (kind) return { name: KIND[kind], href: `/subPages/types/${kind}.html`, list: cars.filter((other) => other.styles.includes(kind)) };
    if (car.styles.includes("minivan")) return { name: "cars with three rows", href: "/subPages/types/minivan.html", list: cars.filter((other) => other.cargo3 !== null) };
    return { name: "sports, muscle and open cars", href: `/subPages/types/${OPEN.find((style) => car.styles.includes(style))}.html`, list: cars.filter((other) => OPEN.some((style) => other.styles.includes(style))) };
}
const ordinal = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"}`;
const place = (n, word) => (n === 1 ? `the ${word}` : `the ${ordinal(n)} ${word}`);
const RANKS = [["price", "Price", "cheapest", "price", true], ["mpg", "Fuel economy", "most frugal", "fuel economy"], ["range", "Electric range", "longest range", "range"], ["cargo", "Cargo space", "roomiest", "cargo space"], ["sec", "0-60 mph", "quickest", "pace"], ["hp", "Power", "most powerful", "power", true]];

function standing(car) {
    const group = peers(car);
    return RANKS.flatMap(([key, label, word, topic, log]) => {
        if (car[key] === null) return [];
        // Electric ranges only compare inside the same test, so they are measured against every electric car in it.
        const pool = key === "range" ? cars.filter((other) => other.test === car.test && other.range !== null) : group.list;
        const known = pool.filter((other) => other[key] !== null);
        if (known.length < 4) return [];
        const low = metric(key).better === "low";
        const sorted = [...known].sort((a, b) => (low ? a[key] - b[key] : b[key] - a[key]));
        const rank = 1 + known.filter((other) => (low ? other[key] < car[key] : other[key] > car[key])).length;
        const f = log ? Math.log : (value) => value;
        const [best, worst] = [sorted[0], sorted.at(-1)];
        const at = (value) => (best[key] === worst[key] ? 0.5 : (f(value) - f(worst[key])) / (f(best[key]) - f(worst[key])));
        return [{ key, label, word, topic, rank, of: known.length, share: (rank - 1) / (known.length - 1), best, worst, x: at(car[key]), dots: [...new Set(known.map((other) => Math.round(at(other[key]) * 1000)))], pool: key === "range" ? `electric cars in the ${car.test} test` : group.name }];
    });
}
const strips = (car, list) => `<ul class="strips">${list.map((row) => `<li class="strip${row.rank === 1 ? " is-best" : ""}"><h3>${row.label}</h3><p class="strip__say"><b>${show(row.key, car)}</b> ${row.rank === 1 ? `The ${row.word}` : `${ordinal(row.rank)} ${row.word}`} of ${row.of}</p>
<div class="strip__plot"><svg viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true"><path d="${row.dots.map((x) => `M${x} 5h0`).join("")}"/></svg><i style="--x:${row.x.toFixed(4)}"></i></div>
<p class="strip__ends"><span>${row.worst === car ? "" : `${esc(row.worst.name)}, ${show(row.key, row.worst)}`}</span><span>${row.best === car || row.rank === 1 ? "" : `${esc(row.best.name)}, ${show(row.key, row.best)}`}</span></p></li>`).join("")}</ul>`;

const and = (list) => (list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list.at(-1)}` : list[0]);
// What the ranks say in two or three sentences.
function verdict(car, list) {
    const group = peers(car);
    const own = list.filter((row) => row.key !== "range").sort((a, b) => a.share - b.share);
    const strong = own.filter((row) => row.share <= 0.34).slice(0, 2);
    const weak = [...own].reverse().find((row) => row.share >= 0.66);
    const say = [];
    if (strong.length) say.push(`Of the ${group.list.length} ${group.name} we list, it is ${and(strong.map((row) => place(row.rank, row.word)))}.`);
    else say.push(`It sits in the middle of the ${group.list.length} ${group.name} we list, with no figure that stands out.`);
    if (weak) say.push(`Its weak point is ${weak.topic}: ${weak.rank === weak.of ? "the last" : ordinal(weak.rank)} of ${weak.of}.`);
    const range = list.find((row) => row.key === "range");
    if (range) say.push(`It goes ${show("range", car)} on the ${car.test} test, ${range.rank === 1 ? "the longest" : ordinal(range.rank)} of the ${range.of} electric cars measured that way.`);
    return say.join(" ");
}

/* What it costs a month */
function cost(car) {
    const now = monthly(car);
    const keys = ["down", "apr", "term", "miles", car.ev ? "power" : "gas"];
    const burns = car.ev ? "Electricity" : car.fuel === "diesel" ? "Fuel" : "Gas";
    const basis = car.ev ? (car.kwh ? `Electricity uses the EPA figure of ${car.kwh} kWh every 100 miles, charged at home.` : `Electricity uses the battery size and the ${car.test} range, charged at home. Real use is usually a little higher.`) : `${burns} uses the average of the city and highway figures.`;
    return `<section class="section surface" id="cost"><div class="wrap"><div class="section__head section__head--split"><h2>What it costs a month</h2><p class="lead">Put in your own numbers. For a used one, type the asking price instead of ours.</p></div>
<div class="cost" data-cost='${JSON.stringify({ price: car.price, mpg: car.mpg, mpge: car.mpge, range: car.range, kwh: car.kwh, tank: car.tank })}'><div class="cost__out"><p class="cost__total"><b data-total>${money(now.total)}</b> a month</p><div class="cost__bar" aria-hidden="true"><i data-bar style="--v:${(now.loan / now.total).toFixed(4)}"></i></div><dl><div><dt>Loan</dt><dd data-loan>${money(now.loan)}</dd></div>${now.energy === null ? "" : `<div><dt>${burns}</dt><dd data-energy>${money(now.energy)}</dd></div>`}</dl></div>
<form class="cost__form"><div class="field"><label for="cost-price">Price of the car, $</label><input id="cost-price" name="price" type="number" inputmode="numeric" min="500" max="9999999" step="1" value="${car.price}"></div>${fields(DEFAULTS, keys)}</form></div>
<p class="note cost__note">An estimate, not a loan offer. It leaves out insurance, service, tires, taxes and what the car loses in value. ${basis} The starting numbers are averages for the United States: <a href="https://www.experian.com/blogs/ask-experian/average-car-loan-interest-rates-by-credit-score/">new-car loan rate</a>, <a href="https://www.fhwa.dot.gov/policyinformation/pubs/our_nations_highways_2026/drivers.cfm">miles per driver</a> and <a href="https://www.eia.gov/outlooks/steo/">energy prices</a>, December 2026.</p></div></section>`;
}

/* Rivals */
function against(car, other) {
    const say = [];
    const gap = other.price - car.price;
    if (Math.abs(gap) >= 100) say.push(`${dollars(Math.abs(gap))} ${gap > 0 ? "more" : "less"}`);
    if (car.sec !== null && other.sec !== null && Math.abs(other.sec - car.sec) >= 0.3) say.push(`${Math.abs(other.sec - car.sec).toFixed(1)} s ${other.sec > car.sec ? "slower" : "quicker"} to 60 mph`);
    if (car.cargo !== null && other.cargo !== null && Math.abs(other.cargo - car.cargo) >= 2) say.push(`${Math.round(Math.abs(other.cargo - car.cargo))} cu ft ${other.cargo > car.cargo ? "more" : "less"} cargo`);
    return say.length ? `${say.join(", ")}.` : "Almost the same figures.";
}
const rivalCards = (car, list) => `<div class="duels">${list.map((other) => `<a class="duel" href="${compareUrl([car, other])}"><div class="photo photo--one">${card(other, { alt: pictured(other), sizes: "(max-width: 760px) 92vw, 410px" })}</div><b>${esc(other.name)}</b><span>${against(car, other)}</span><em class="more">Compare the two${icon.arrow}</em></a>`).join("")}</div>`;

/* Where the figures come from */
const SITE_NAME = { "public.opendatasoft.com": "EPA fuel economy data", "en.wikipedia.org": "Wikipedia", "cars.com": "Cars.com", "kbb.com": "Kelley Blue Book", "edmunds.com": "Edmunds", "zeroto60times.com": "Zero to 60 Times", "autoexpress.co.uk": "Auto Express", "truecar.com": "TrueCar", "cargurus.com": "CarGurus", "ev-database.org": "EV Database", "topgear.com": "Top Gear", "carbuzz.com": "CarBuzz", "parkers.co.uk": "Parkers", "insideevs.com": "InsideEVs", "motormatchup.com": "Motor Matchup", "download.newsroom.porsche.com": "Porsche Newsroom", "press.bmwgroup.com": "BMW Group press", "volvocars.com": "Volvo Cars", "tesla.com": "Tesla", "lamborghini.com": "Lamborghini", "subaru.com": "Subaru", "byd.com": "BYD", "media.mitsubishicars.com": "Mitsubishi media", "carmax.com": "CarMax", "thedrive.com": "The Drive", "iseecars.com": "iSeeCars", "caredge.com": "CarEdge", "autoblog.com": "Autoblog", "truedelta.com": "TrueDelta", "jdpower.com": "J.D. Power", "slashgear.com": "SlashGear", "skoda.co.uk": "Skoda UK", "autos.yahoo.com": "Yahoo Autos", "uk.news.yahoo.com": "Yahoo News UK", "motor1.com": "Motor1", "carbuyer.co.uk": "Carbuyer", "honestjohn.co.uk": "Honest John", "whatcar.com": "What Car?", "aol.com": "AOL Autos", "carscoops.com": "Carscoops", "motortrend.com": "MotorTrend", "carvana.com": "Carvana", "news.dupontregistry.com": "duPont Registry", "gmauthority.com": "GM Authority", "autocarindia.com": "Autocar India", "jalopnik.com": "Jalopnik", "drivearabia.com": "DriveArabia", "carsguide.com.au": "CarsGuide", "hondainfocenter.com": "Honda Info Center", "media.lotuscars.com": "Lotus media", "news.mazdausa.com": "Mazda USA news", "media.mbusa.com": "Mercedes-Benz USA media", "mbusa.com": "Mercedes-Benz USA", "usa.nissannews.com": "Nissan USA news", "nissanusa.com": "Nissan USA", "electrek.co": "Electrek", "businesswire.com": "Business Wire", "gwm.com.my": "GWM Malaysia", "evkx.net": "EVKX", "auto-data.net": "Auto-Data" };
const siteOf = (url) => { const host = new URL(url).hostname.replace(/^www\./, ""); return SITE_NAME[host] || host; };
function sources(car) {
    const { sources: list, converted, sprint } = car.notes;
    const seen = {};
    const links = list.map((url) => { const name = siteOf(url); seen[name] = (seen[name] || 0) + 1; return `<li><a href="${esc(url)}" rel="nofollow">${esc(name)}${seen[name] > 1 ? `, page ${seen[name]}` : ""}</a></li>`; });
    const notes = [
        car.version ? `The figures are for one version: ${car.version}.` : "The source does not name the exact version, so treat these figures as typical for the model.",
        converted ? `${car.abroad ? "It is not sold in the United States. " : ""}We converted its list price, ${converted}, ${converted.startsWith("£") ? "without British sales tax" : converted.startsWith("₽") ? "without Russian sales tax" : "as listed in China"}. It is a rough guide.` : car.abroad ? "This brand has no dealers in the United States, so the dollar price is an approximate conversion." : null,
        sprint ? "The acceleration time was measured to 62 mph (100 km/h), which takes slightly longer than 60." : null,
        credits[car.id].shows ? `The photo shows the ${credits[car.id].shows}.` : "The year or trim in the photo may differ from the one measured."
    ].filter(Boolean);
    return `<div class="split" id="sources"><h2>Where the figures come from</h2><div class="sources"><ul class="sources__links">${links.join("")}</ul>${notes.map((text) => `<p>${esc(text)}</p>`).join("")}<p>Photo by ${source(car)}, cropped and relit with the plate hidden.</p><p>Found a mistake? <a href="/subPages/contact.html">Tell us</a> and we will check it.</p></div></div>`;
}

const specs = (car) => [
    ["Version", car.version], ["Starting price", show("price", car)], ["Engine", car.engine], ["Power", show("hp", car)], ["Torque", show("torque", car)], ["Transmission", car.gearbox], [car.notes.sprint ? "0-62 mph" : "0-60 mph", show("sec", car)], ["Top speed", show("top", car)],
    [economyLabel(car), car.mpg !== null && /\d+ city \/ \d+ highway/.test(car.economy) ? car.economy.replace(/(\d+) city \/ (\d+) highway/, "$1 mpg city, $2 mpg highway") : economy(car)], [car.ev ? "Battery" : "Tank", car.tank?.replace(" battery", "")], ["Cargo", cargoText(car)], ["Size", sizeText(car)], ["Weight", show("lbs", car)], ["Driver assistance", car.assist], ["Warranty when new", car.warranty]
].filter(([, value]) => value && value !== "n/a" && value !== "N/A" && value !== "Not listed");

export function carPage(car) {
    const brand = brands.find((entry) => entry.slug === car.slug);
    const from = carUrl(car);
    const ranks = standing(car);
    const near = rivals(car, cars);
    const family = cars.filter((other) => other.b === car.b && other !== car);
    const group = peers(car);
    const trail = [["Home", "/"], ["Brands", "/subPages/brands.html"], [car.brand, `/subPages/brands/${car.slug}.html`], [car.model, ""]];
    // What the brand page already says about this model.
    const sold = cars.filter((other) => other.b === car.b && !brand.text.aside?.includes(other.model));
    const mention = new RegExp(`(^|[^\\w-])${car.model.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`);
    const know = brand.text.know.filter(([head, body]) => head !== "A short history" && mention.test(`${head} ${body.replace(/\{[^}]*\}/g, "")}`)).slice(0, 2).map(([head, body]) => [fill(head, brand, sold), fill(body, brand, sold)]);
    const facts = [["Price", show("price", car)], [economyLabel(car), economy(car).replace(/ \((\w+)\)$/, " <small>$1</small>")], ["0-60 mph", show("sec", car)], ["Power", show("hp", car)]].filter(([, value]) => value !== "n/a");
    const short = `${car.name}: Price, ${car.ev ? "Range" : "MPG"}, Size and Rivals`;
    return {
        path: from, trail, dark: true, scripts: ["/js/car.js"], image: photoOf(car, "wide"), cls: "car-page",
        title: [`${short} | Engine Starters`, short, `${car.name}: Price, Size and Rivals`].find((text) => text.length <= 62) || car.name,
        description: `${car.version && car.version.length < 40 ? `${car.version}: ` : ""}${show("price", car)}, ${show("hp", car)}${car.sec === null ? "" : `, 0-60 in ${show("sec", car)}`}, ${economy(car)}. See how the ${car.name} ranks, its monthly cost and its rivals.`.slice(0, 165),
        main: `${scene({ trail: crumbs([trail[0], trail[1], trail[2], [car.model]]), kicker: car.brand, name: car.model, photo: { wide: photoOf(car, "wide"), tall: photoOf(car, "tall") }, alt: pictured(car), foot: `<dl>${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>${button(`/subPages/car-comparison.html?c1b=${car.b}&amp;c1m=${car.m}`, "Compare this car")}` })}
<nav class="local" aria-label="On this page"><div class="wrap local__in"><b>${esc(car.model)}</b><div class="local__links" data-local><a href="#rank">Ranking</a><a href="#cost">Monthly cost</a><a href="#specs">All figures</a><a href="#rivals">Rivals</a><a href="#sources">Sources</a></div><button class="add" type="button" data-add="${car.id}" aria-pressed="false" aria-label="Add ${esc(car.name)} to comparison">Compare</button></div></nav>
<section class="section" id="rank"><div class="wrap"><p class="say">${esc(verdict(car, ranks))}</p>
<div class="rank__head"><h2>Against the other ${group.name}</h2><p class="muted">Each dot is a car. Further right is better.</p></div>
${strips(car, ranks)}</div></section>
${cost(car)}
<section class="section" id="specs"><div class="wrap"><div class="split"><h2>All the figures</h2><dl class="spec">${specs(car).map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl></div></div></section>
${know.length ? `<section class="section surface"><div class="wrap"><div class="split"><h2>Good to know</h2><div class="know">${know.map(([head, body]) => `<div><h3>${esc(head)}</h3><p>${esc(body)}</p></div>`).join("")}<p><a class="more" href="/subPages/brands/${car.slug}.html">More about ${esc(car.brand)}${icon.arrow}</a></p></div></div></div></section>` : ""}
<section class="section dark" id="rivals"><div class="wrap"><div class="section__head section__head--split"><h2>Look at these too</h2><p class="lead">The three closest in body, price and size. What each one gives and takes against the ${esc(car.model)}:</p></div>${rivalCards(car, near)}</div></section>
<section class="section"><div class="wrap">${sources(car)}</div></section>
<section class="section surface"><div class="wrap"><div class="section__head"><h2>More from ${esc(car.brand)}</h2></div><div class="styles">${family.map((other) => `<a class="style" href="${carUrl(other)}"><div class="photo">${card(other, { alt: pictured(other), sizes: "(max-width: 760px) 46vw, 310px" })}</div><b>${esc(other.model)}</b><span>From ${show("price", other)}</span></a>`).join("")}</div></div></section>`
    };
}
