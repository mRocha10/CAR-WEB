// The glossary: it filters while you type, by the word or by its meaning, and opens the term that the address asks for.
import { $, $$ } from "./site.js";
import { plain } from "./search.js";
import { t } from "./lang.js";

const input = $("[data-terms-filter]");
const groups = $$("[data-terms-group]");
const terms = groups.flatMap((group) => $$("[data-term]", group).map((node) => ({ node, name: plain($("dt", node).textContent), text: plain(node.textContent) })));
const count = $("[data-terms-count]");
function sift() {
    const query = plain(input.value).trim();
    // The ones with the word in their name are enough; if there are none, the ones that mention it.
    const named = terms.filter((term) => term.name.includes(query));
    const found = new Set(query && !named.length ? terms.filter((term) => term.text.includes(query)) : named);
    terms.forEach((term) => { term.node.hidden = !found.has(term); });
    groups.forEach((group) => { group.hidden = !$("[data-term]:not([hidden])", group); });
    count.textContent = found.size === 1 ? t("1 term", "1 término") : t(`${found.size} terms`, `${found.size} términos`);
    $("[data-terms-none]").hidden = found.size > 0;
}
$("[data-terms-tools]").hidden = false;
input.addEventListener("input", sift);
const asked = new URLSearchParams(window.location.search).get("q");
if (asked) { input.value = asked; sift(); }
