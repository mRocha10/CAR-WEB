// The list of certified e-scooters: it filters while you type, by brand, model or certificate number. The address keeps what you look for. Without JavaScript the list is there, brand by brand.
import { $, $$ } from "./site.js";
import { t } from "./lang.js";

const input = $("[data-vmp-find]");
const say = $("[data-vmp-say]");
const all = $("[data-vmp-all]");
// The plates and the list mix up the letters l and I with the 1, and the O with the 0.
const flat = (text) => text.normalize("NFD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[il|]/g, "1").replace(/o/g, "0");
const plain = (text) => flat(text).replace(/[^a-z0-9]+/g, " ").trim();
const brands = $$("[data-vmp-brand]").map((node) => {
    const name = $("summary b", node).textContent;
    return { node, name, rows: $$("li", node).map((row) => {
        // «4Pro» is also «4 Pro».
        const text = plain(`${name} ${node.dataset.also || ""} ${$("span", row).textContent.replace(/(\d)([a-z]{3,})/gi, "$1 $2")}`);
        return { row, text, tight: text.replace(/\b2nd gen\b/, "").replaceAll(" ", ""), model: $("b", row).textContent, names: $$("i", row).map((code) => code.textContent), codes: $$("i", row).map((code) => flat(code.textContent)) };
    }) };
});
// A number alone has to be that number: a Pro 2 is not a 4 Pro of the 2nd generation, and saying so would send someone out with a scooter that may not ride.
const has = (text, word) => (/^\d{1,2}$/.test(word) ? ` ${text} `.includes(` ${word} `) : word.length < 3 ? ` ${text}`.includes(` ${word}`) : text.includes(word));
// The same, written without spaces: k2pro.
const glued = (tight, word) => { const at = tight.indexOf(word); return at >= 0 && !(/\d$/.test(word) && /^\d/.test(tight.slice(at + word.length))); };
const safe = (text) => text.replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`);
const WORDS = /\b(electric|electrico|scooter|patinete|patin|vmp|version|eu|es)\b/g;

function answer(asked, found) {
    const code = flat(asked).replace(/[^a-z0-9]/g, "");
    if (/^[a-z]u\d{4}$/.test(code)) return [t("A certificate for one e-scooter", "Certificado de un solo patinete"), t("The U means that it was given to that one only, so it is not in this list of models. If it is on your plate, check it with the DGT.", "La U indica que se dio solo a ese, así que no sale en este listado por modelos. Si está en tu placa, confírmalo con la DGT.")];
    const exact = found.find((entry) => entry.codes.includes(code));
    const whose = exact && (exact.model.toLowerCase().startsWith(exact.brand.toLowerCase()) ? exact.model : `${exact.brand} ${exact.model}`);
    const own = exact?.names[exact.codes.indexOf(code)];
    if (exact) return [t(`${own} is in the list`, `${own} está en el listado`), t(`It belongs to the ${safe(whose)}. If your plate has that number and that model, yours is certified and can go on riding.`, `Es del ${safe(whose)}. Si tu placa lleva ese número y ese modelo, el tuyo está certificado y puede seguir circulando.`)];
    if (/^[a-z]\d{4}$/.test(code) && !found.length) return [t("That number is not in the list", "Ese número no está en el listado"), t("Read it again on the plate. If it is right, it may be newer than our list: ask the brand or the DGT.", "Vuelve a leerlo en la placa. Si está bien, puede ser más nuevo que nuestro listado: pregunta a la marca o a la DGT.")];
    if (found.length) return [found.length === 1 ? t("1 model in the list", "1 modelo en el listado") : t(`${found.length} models in the list`, `${found.length} modelos en el listado`), t("Your plate has to show the number beside your model.", "Tu placa tiene que llevar el número que sale junto a tu modelo.")];
    return [t("It is not there under that name", "No sale con ese nombre"), t("Look at the plate. Without a certificate number, it may not ride from January 22, 2027. If it has one, type it here: some brands are in the list by code and not by name.", "Mira la placa. Si no lleva número de certificado, no puede circular desde el 22 de enero de 2027. Si lo lleva, escríbelo aquí: algunas marcas salen con un código y no con su nombre.")];
}
function sift() {
    const asked = input.value.trim();
    const typed = plain(asked);
    // What everybody writes and does not tell one from another. With nothing else left, what was written counts.
    const words = (plain(asked.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/(\d)([a-z]{3,})/g, "$1 $2").replace(WORDS, " ")) || typed).split(" ").filter(Boolean);
    const code = typed.replaceAll(" ", "");
    const found = [];
    brands.forEach((brand) => {
        let some = 0;
        brand.rows.forEach((entry) => {
            const yes = !words.length || entry.codes.some((own) => own.startsWith(code) && /^[a-z]\d/.test(code)) || words.every((word) => has(entry.text, word)) || (!typed.includes(" ") && code.length > 3 && glued(entry.tight, code));
            entry.row.hidden = !yes;
            if (yes) { some += 1; if (words.length) found.push({ ...entry, brand: brand.name }); }
        });
        brand.node.hidden = !some;
        brand.node.open = Boolean(words.length && some);
    });
    all.open = Boolean(words.length);
    all.classList.toggle("is-found", Boolean(words.length));
    say.hidden = !words.length;
    if (words.length) { const [head, text] = answer(asked, found); say.innerHTML = `<h3>${head}</h3><p>${text}</p>`; }
    window.history.replaceState(window.history.state, "", window.location.pathname + (asked ? `?q=${encodeURIComponent(asked)}` : "") + (asked ? "" : window.location.hash));
}
input.addEventListener("input", sift);
const before = new URLSearchParams(window.location.search).get("q");
if (before) { input.value = before; sift(); }
