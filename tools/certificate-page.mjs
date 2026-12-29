// Which e-scooters may ride in Spain from January 22, 2027: the official list of certified models, to search, and what to do with the ones that are not in it. The list is in content/scooter-certificates.json (prueba/patinetes/listado.py makes it from the page of the DGT).
import { es, t, number } from "../js/lang.js";
import { json, picture } from "./data.mjs";
import { esc, icon, crumbs, cover, local, faqData, more } from "./parts.mjs";
import { scooters } from "./scooter-pages.mjs";
import { publish, section, questions, linkCards, steps } from "./kit.mjs";

const PATH = "/e-scooters/certificate/";
const HOME = [t("Home", "Inicio"), "/"];
const HUB = [t("E-scooters", "Patinetes"), "/e-scooters/"];
const NAME = t("Certificate", "Certificado");
export const list = json("content/scooter-certificates.json");
const MONTHS = es ? ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"] : ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = (iso) => { const [year, month, date] = iso.split("-").map(Number); return t(`${MONTHS[month - 1]} ${date}, ${year}`, `${date} de ${MONTHS[month - 1]} de ${year}`); };
const UPDATED = day(list.updated);
const link = (href, label) => `<a href="${href}">${label}</a>`;
const DGT = link("https://www.dgt.es/vmp", "DGT");
const NOTE = link("https://www.lamoncloa.gob.es/serviciosdeprensa/notasprensa/interior/paginas/2026/101226-moratoria-vmp-dgt.aspx", t("note from the Ministry of the Interior", "nota del Ministerio del Interior"));
const RD52 = link("https://www.boe.es/eli/es/rd/2026/01/28/52", t("Royal Decree 52/2026", "Real Decreto 52/2026"));
const MANUAL = link("https://www.boe.es/diario_boe/txt.php?id=BOE-A-2022-987", t("the technical manual", "el manual de características"));

// These two sell under a name and are in the list under a code. Whoever looks for one finds the other as well: it is the same company.
const CODED = { segway: "ninebot", ninebot: "segway" };
const model = ([name, version, codes, cargo]) => `<li><span><b>${esc(name)}</b>${version ? `<small>${t("Version", "Versión")}: ${esc(version)}</small>` : ""}${cargo ? `<small>${t("For carrying goods", "Para llevar mercancías")}</small>` : ""}</span><span class="vmp__codes">${codes.map((code) => `<i>${code}</i>`).join(" ")}</span></li>`;
const brand = ({ name, models }) => {
    const also = CODED[name.toLowerCase()];
    return `<details data-vmp-brand${also ? ` data-also="${also}"` : ""}><summary><b>${esc(name)}</b><small>${models.length === 1 ? t("1 model", "1 modelo") : t(`${models.length} models`, `${models.length} modelos`)}</small>${icon.plus}</summary><div>${also ? `<p class="note">${t("The list gives their code, not the name in the shop. Look for “model” on the plate.", "El listado da su código, no el nombre de la tienda. Búscalo en la placa, donde pone el modelo.")}</p>` : ""}<ul>${models.map(model).join("")}</ul></div></details>`;
};

// The plate that the order draws, to its own measurements: 104 by 30 mm.
const field = (x, y, width, label, on = false) => `<rect x="${x}" y="${y}" width="${width}" height="5" rx="1" fill="${on ? "#fff" : "none"}" stroke="#fff" stroke-width=".35"/><text x="${x + width / 2}" y="${y + 3.6}" text-anchor="middle" fill="${on ? "#131414" : "#fff"}"${on ? ' font-weight="700"' : ' opacity=".72"'}>${label}</text>`;
const plate = `<figure class="tag-plate"><svg viewBox="0 0 104 30" role="img" aria-label="${t("Drawing of the maker's plate. The certificate number is on the third line, on the left.", "Dibujo de la placa del fabricante. El número de certificado está en la tercera línea, a la izquierda.")}"><rect width="104" height="30" rx="5" fill="#131414"/><rect x="1.5" y="1.5" width="101" height="27" rx="3.8" fill="none" stroke="#fff" stroke-width=".35"/><circle cx="5" cy="15" r="1.7" fill="#6d706f"/><circle cx="99" cy="15" r="1.7" fill="#6d706f"/><g font-size="3.1"><text x="9" y="6.6" fill="#fff">VEHÍCULO DE MOVILIDAD PERSONAL</text><text x="95" y="6.6" fill="#fff" text-anchor="end">Vmax: 25 km/h</text><text x="9" y="12.6" fill="#fff">SERIE:</text>${field(21, 9, 74, t("serial number", "número de serie"))}<text x="9" y="19.1" fill="#fff">Nº CERTIFICADO:</text>${field(37, 15.5, 28, "A0000", true)}${field(67, 15.5, 28, t("year", "año"))}${field(9, 22, 41, t("brand", "marca"))}${field(54, 22, 41, t("model", "modelo"))}</g></svg><figcaption>${t("Our drawing of the plate in the rules, at its proportions. A0000 is an example.", "Dibujo nuestro de la placa que pide la norma, con sus proporciones. A0000 es un ejemplo.")}</figcaption></figure>`;

const xiaomi = list.brands.find((entry) => entry.name === "XIAOMI").models.map(([name]) => name);
[/m365/i, /\b1s\b/i, /\bpro 2\b/i, /essential/i, /scooter 3\b/i].forEach((old) => { if (xiaomi.some((name) => old.test(name))) throw new Error(`tools/certificate-page.mjs: ${old} is in the list now; change the question about the old Xiaomi`); });
const bare = xiaomi.filter((name) => name.startsWith("DDHBC")).length;

const faqs = [
    { q: t("My model is in the list, but there is no number on mine.", "Mi modelo está en el listado, pero el mío no lleva número."), a: t("What counts is the plate on yours. The list goes by model and version, and one made before the certificate may not have it. Ask the brand with the serial number.", "Cuenta la placa del tuyo. El listado va por modelo y versión, y uno fabricado antes del certificado puede no tenerlo. Pregunta a la marca con el número de serie.") },
    { q: t("I have a Xiaomi M365, 1S, Pro 2, Essential or 3.", "Tengo un Xiaomi M365, 1S, Pro 2, Essential o 3."), a: t(`None of them is in the list under that name. ${bare} Xiaomi are there only as a code, so look at the plate before you give it up.`, `Ninguno sale con ese nombre en el listado. Hay ${bare} Xiaomi que solo aparecen con un código, así que mira la placa antes de darlo por perdido.`) },
    { q: t("Mine is registered and insured. Is that enough?", "El mío está inscrito y tiene seguro. ¿Me vale?"), a: t("No. The registration of one without a certificate was temporary and stops counting on January 22, 2027.", "No. La inscripción de uno sin certificado era temporal y deja de valer el 22 de enero de 2027.") },
    { q: t("What happens if I ride without a certificate?", "¿Qué pasa si circulo sin certificado?"), a: t("The Ministry of the Interior says that the local police may seize it to be scrapped. The press gives several figures for the fine; we have not found any in an official text, so we do not give one.", "El Ministerio del Interior dice que la policía local podrá requisarlo para su desguace. La prensa da varias cifras de multa; no hemos encontrado ninguna en un texto oficial y por eso no la ponemos.") },
    { q: t("Will they give more time?", "¿Habrá prórroga?"), a: t("On December 29, 2026 we have not found any announced.", "A 29 de diciembre de 2026 no hemos encontrado ninguna anunciada.") },
    { q: t("I bought it after January 22, 2024 and it has no certificate.", "Lo compré después del 22 de enero de 2024 y no tiene certificado."), a: t("Since that day only certified ones may be sold in Spain. Take the receipt to the shop and complain.", "Desde ese día solo se pueden vender los certificados. Reclama a la tienda con el tique.") }
];

export function certificatePage() {
    const trail = [HOME, HUB, [NAME, ""]];
    const tool = `<div class="vmp" data-vmp><div class="vmp__ask" data-js><label class="field"><span>${t("Brand, model or certificate number", "Marca, modelo o número de certificado")}</span><input type="search" placeholder="${t("For example, Xiaomi 4 Lite or B1032", "Por ejemplo, Xiaomi 4 Lite o B1032")}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" data-vmp-find></label><div class="vmp__say" role="status" data-vmp-say hidden></div></div>
<details class="vmp__all" data-vmp-all><summary>${t(`See the ${list.brands.length} brands`, `Ver las ${list.brands.length} marcas`)}${icon.plus}</summary><div class="faq vmp__list">${list.brands.map(brand).join("")}</div></details></div>
<p class="note" style="margin-top:1.5rem">${t(`Source of the data: ${DGT}, updated on ${UPDATED}. Its website was down for maintenance when we read it, on December 29, so we used the ${link("https://web.archive.org/web/20261222042541/https://www.dgt.es/nuestros-servicios/tu-vehiculo/vehiculos-de-movilidad-personal-vmp/", "copy that the Internet Archive kept")} on December 22. A model certified later is not here yet.`, `Origen de los datos: ${DGT}, actualizado el ${UPDATED}. Cuando lo leímos, el 29 de diciembre, su web estaba en mantenimiento, así que usamos la ${link("https://web.archive.org/web/20261222042541/https://www.dgt.es/nuestros-servicios/tu-vehiculo/vehiculos-de-movilidad-personal-vmp/", "copia que guardó Internet Archive")} el día 22. Un modelo certificado después aún no sale.`)}</p>`;
    publish({
        path: PATH, ads: true, scripts: ["/js/certificate.js"], trail, image: "/images/photos/scooter-wall-1216.webp", data: [faqData(faqs)],
        title: t("Spain's E-Scooter Certificate: Check Yours | Engine Starters", "¿Puede circular mi patinete? Listado de la DGT | Engine Starters"),
        description: t(`From January 22, 2027 only certified e-scooters may ride in Spain. Search yours among the ${list.models} models in the official list, and see what to do if it is not there.`, `Desde el 22 de enero de 2027 solo circulan los patinetes certificados. Busca el tuyo entre los ${list.models} modelos del listado de la DGT y qué hacer si no está.`),
        main: `${cover({ trail: crumbs([HOME, HUB, [NAME]]), name: t("Can your e-scooter ride in Spain from January 22, 2027?", "¿Puede circular tu patinete desde el 22 de enero de 2027?"), lead: t("Only if its plate has a certificate number. Look at yours and check it against the official list.", "Solo si su placa lleva un número de certificado. Mira la tuya y compruébalo en el listado de la DGT."), image: "scooter-wall", alt: picture("scooter-wall").alt })}
${local({ name: NAME, links: [["search", t("Find yours", "Busca el tuyo")], ["plate", t("The plate", "La placa")], ["without", t("Without one", "Si no tiene")], ["faq", t("Questions", "Preguntas")]] })}
${section(t("Find yours.", "Busca el tuyo."), tool, { id: "search", lead: t(`${list.models} certified models from ${list.brands.length} brands.`, `${number(list.models)} modelos certificados de ${list.brands.length} marcas.`) })}
${section(t("The plate has the last word.", "La placa tiene la última palabra."), `<div class="tag-plates">${plate}<div class="prose"><p>${t("It is black, 10 cm wide by 3 tall, and riveted to the e-scooter. A sticker is not the plate.", "Es negra, de unos 10 × 3 cm, y va remachada. Una pegatina no es la placa.")}</p><p>${t("The certificate number is a letter and four digits. If there is a U after the letter, the certificate is for that one e-scooter only, and it is not in the list.", "El número de certificado es una letra y cuatro cifras. Si detrás de la letra hay una U, el certificado es solo de ese patinete y no sale en el listado.")}</p><p>${t(`Both things are in ${MANUAL}.`, `Las dos cosas están en ${MANUAL}.`)}</p></div></div>`, { cls: "surface", id: "plate" })}
${section(t("If yours has no certificate.", "Si el tuyo no tiene certificado."), `${steps([
            { label: t("Until January 22, 2027", "Hasta el 22 de enero de 2027"), text: t("You may ride it if it was sold before January 22, 2024. With helmet, insurance and registration, like the rest.", "Puedes usarlo si se vendió antes del 22 de enero de 2024. Con casco, seguro e inscripción, como los demás.") },
            { label: t("Have yours certified", "Certificar solo el tuyo"), text: t("The owner may ask an authorized laboratory for it. It tests that one e-scooter and the answer can be no. Ask for the price first: it may not be worth it.", "El propietario puede pedirlo en un laboratorio autorizado. Prueban ese patinete y la respuesta puede ser que no. Pregunta antes el precio: quizá no compense.") },
            { label: t("Get rid of it", "Darlo de baja"), text: t("Take it to a recycling point, to an authorized scrapyard, or to the shop where you buy the next one. If it was registered, tell the DGT afterwards: it is free.", "Llévalo a un punto limpio, a un desguace autorizado o a la tienda donde compres otro equivalente. Si estaba inscrito, pide después la baja en la DGT: es gratis.") }
        ])}<p class="note" style="margin-top:1.25rem">${t(`From ${RD52} and the ${NOTE} of December 10, 2026.`, `Según el ${RD52} y la ${NOTE} del 10 de diciembre de 2026.`)}</p>`, { id: "without" })}
${questions(faqs, t("Common questions", "Preguntas frecuentes"), "surface", "faq")}
${section("", linkCards([
            { href: "/e-scooters/law/", label: t("Everything else the law asks for", "Todo lo demás que pide la ley"), note: t("Helmet, insurance, registration and where you can ride.", "Casco, seguro, inscripción y por dónde ir.") }, { href: "/e-scooters/", label: t("Which one goes farthest", "Cuál llega más lejos"), note: t(`${scooters.length} models on the same scale.`, `${scooters.length} modelos en la misma escala.`) }, { href: "/used/checklist/?for=scooter", label: t("Check a used one", "Revisar uno usado"), note: t("What to look at before you pay.", "Qué mirar antes de pagar.") }
        ], PATH))}`
    });
}
