// How the search box finds things: other names people use, small typing mistakes and a sensible order.
import { t } from "./lang.js";

const plain = (text) => String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const tight = (text) => plain(text).replace(/ /g, "");
const STYLE = { hatch: "Hatchback", wagon: t("Wagon", "Familiar"), sedan: t("Sedan", "Sedán"), suv: "SUV", offroad: t("Off-road SUV", "Todoterreno"), pickup: "Pickup", minivan: t("Minivan", "Monovolumen"), sports: t("Sports car", "Deportivo"), coupe: t("Coupe", "Cupé"), convertible: t("Convertible", "Descapotable") };
// What kind of motorcycle or e-scooter it is. The order is the one of the site.
const RIDE_STYLE = { naked: "Naked", sport: t("Sport bike", "Deportiva"), adventure: t("Adventure", "Trail"), touring: t("Touring", "Turismo"), cruiser: t("Cruiser", "Custom"), classic: "Retro", scooter: "Scooter", moped: t("Moped", "Ciclomotor"), race: t("Racing bike", "De carreras"), "off-road": t("Off-road", "Campo"), electric: t("Electric motorcycle", "Eléctrica"), kick: t("E-scooter", "Patinete eléctrico") };
// A modern motorcycle with an old look is a retro; the old ones are the classics.
const styleOf = (car) => (car.years && car.shape === "classic" ? t("Classic", "Clásica") : car.kind ? RIDE_STYLE[car.shape] : STYLE[car.shape]);

const ALIAS = {
    vw: "volkswagen", chevy: "chevrolet", merc: "mercedes", benz: "mercedes", mb: "mercedes", beemer: "bmw", bimmer: "bmw", caddy: "cadillac", landy: "land rover", rolls: "rolls royce",
    jag: "jaguar", lambo: "lamborghini", alfa: "alfa romeo", aston: "aston martin", mitsu: "mitsubishi", subie: "subaru", vette: "corvette", stang: "mustang", miata: "mx 5", mg: "saic", gwm: "great wall",
    truck: "pickup", van: "minivan", ev: "electric", evs: "electric", cabrio: "convertible", roadster: "convertible", saloon: "sedan", estate: "wagon", "4x4": "off road", suvs: "suv", hibrid: "hybrid", petrol: "gas", class: "clase",
    guzzi: "moto guzzi", hd: "harley davidson", harley: "harley davidson", enfield: "royal enfield", tenere: "tenere", gs: "gs", africa: "africa twin", busa: "hayabusa", motorbike: "motorcycle", escooter: "e scooter", vmp: "patinete",
    // What Spanish speakers type, on either version of the site.
    electrico: "electric", electricos: "electric", hibrido: "hybrid", hibridos: "hybrid", gasolina: "gas", diesel: "diesel", todoterreno: "off road", "4x4s": "off road", berlina: "sedan", berlinas: "sedan", familiar: "wagon", ranchera: "wagon",
    descapotable: "convertible", descapotables: "convertible", cabriolet: "convertible", deportivo: "sports", deportivos: "sports", monovolumen: "minivan", furgoneta: "minivan", camioneta: "pickup", todocamino: "suv", compacto: "hatchback", utilitario: "compact", urbano: "compact", lujo: "luxury", coupe: "coupe", clase: "class", moto: "motorcycle", motos: "motorcycle", motocicleta: "motorcycle", patinete: "e scooter", patinetes: "e scooter", ciclomotor: "moped", ciclomotores: "moped", antigua: "clasica", antiguas: "clasicas", old: "classic motorcycles", vintage: "classic motorcycles", antique: "classic motorcycles", compara: "comparar", comparativa: "comparar", comparacion: "comparar", scooters: "scooter", custom: "cruiser", trail: "adventure", campo: "off road", carenada: "sport", deportiva: "sport", clasica: "classic"
};

// How many letters have to change, move, appear or go to turn one word into the other. Stops counting past the limit.
function typos(a, b, limit) {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    let before = [];
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
        const next = [i];
        for (let j = 1; j <= b.length; j += 1) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + cost);
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
        }
        [before, row] = [row, next];
    }
    return row[b.length];
}

// How well one word of the search matches the words of a name. 0 means it does not.
function word(query, words, loose) {
    if (words.includes(query)) return 5;
    if (words.some((entry) => entry.startsWith(query))) return 4;
    if (query.length > 2 && words.some((entry) => entry.includes(query))) return 2;
    const limit = query.length > 6 ? 2 : query.length > 3 ? 1 : 0;
    if (loose && limit && words.some((entry) => entry.length > 3 && (typos(query, entry, limit) <= limit || (entry.length > query.length && typos(query, entry.slice(0, query.length), 1) <= 1)))) return 1;
    return 0;
}

function score(text, name, extra, loose) {
    const query = plain(text);
    const title = plain(name);
    const [joined, joinedTitle] = [query.replace(/ /g, ""), tight(name)];
    if (joined === joinedTitle) return 100;
    // Two words in a row also count as one: "goldwing", "golwing".
    const pieces = title.split(" ");
    const words = [...pieces, ...pieces.slice(1).map((next, i) => pieces[i] + next), joinedTitle];
    const more = plain(extra).split(" ");
    let total = 0;
    for (const part of query.split(" ")) {
        // Another name for the same thing counts as much as the name itself: "vw" is Volkswagen.
        const options = [part, ...(ALIAS[part] ? [ALIAS[part]] : [])];
        const best = Math.max(...options.map((option) => {
            const parts = option.split(" ");
            const inName = parts.map((piece) => word(piece, words, loose));
            if (inName.every(Boolean)) return 10 * Math.min(...inName);
            const anywhere = parts.map((piece) => word(piece, [...words, ...more], loose && piece.length > 4));
            return anywhere.every(Boolean) ? 2 * Math.min(...anywhere) : 0;
        }));
        // "golfgti" and "cx5" have no space where the name has one.
        if (!best) return joined.length > 2 && joinedTitle.includes(joined) ? 30 : 0;
        total += best;
    }
    return total / query.split(" ").length + (joinedTitle.startsWith(joined) ? 20 : 0);
}

const ORDER = { "Body style": 6, "Motorcycle type": 6, Brand: 6, "Motorcycle brand": 5, Car: 4, Motorcycle: 4, "E-scooter": 4, Page: 1, Guide: 0, Term: 0, Component: 0, Comparison: -6 };
// items: [kind, name, extra words, whatever the caller wants back]
function search(text, items) {
    if (!plain(text)) return [];
    for (const loose of [false, true]) {
        const found = items.map(([kind, name, extra, value]) => [score(text, name, extra, loose), ORDER[kind] || 0, value]).filter(([points]) => points > 0);
        if (found.length) return found.sort((a, b) => b[0] + b[1] - a[0] - a[1]).map(([, , value]) => value);
    }
    return [];
}

// Nothing has all the words: the ones that share the most of them. "golf gti" brings the Golf.
function near(text, items) {
    const parts = plain(text).split(" ");
    if (parts.length < 2) return [];
    const points = (name) => {
        const title = plain(name).split(" ");
        const each = (part) => (part.length > 2 ? word(part, title, false) * part.length : title.includes(part) ? 3 : 0);
        return parts.reduce((sum, part) => sum + Math.max(each(part), ALIAS[part] ? Math.min(...ALIAS[part].split(" ").map(each)) : 0), 0);
    };
    return items.filter(([kind]) => kind !== "Comparison").map(([kind, name, , value]) => [points(name), ORDER[kind] || 0, value]).filter(([sum]) => sum > 11)
        .sort((a, b) => b[0] - a[0] || b[1] - a[1]).slice(0, 8).map(([, , value]) => value);
}

export { search, near, plain, STYLE, RIDE_STYLE, styleOf };
