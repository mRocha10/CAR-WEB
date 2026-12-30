// The study of the 2027 table of the tax office against that of 2026: trims that had a price each now share one. The figures come from content/spain-study.json, made by prueba/prensa/estudio.py, and the whole comparison is in data/study/.
import { es, t, number, euros } from "../js/lang.js";
import { ORDER, REGIONS, percent, official, tax } from "../js/tax.js";
import { json } from "./data.mjs";
import { esc, crumbs, faqData, button, full, MAIL } from "./parts.mjs";
import { publish, section, questions } from "./kit.mjs";
import { taxCount } from "./tax-page.mjs";

const PATH = "/used/spain-tax/study-2027/";
const HOME = [t("Home", "Inicio"), "/"], HUB = [t("Used", "Segunda mano"), "/used/"], TAX = [t("Used car tax in Spain", "Valor de Hacienda e ITP"), "/used/spain-tax/"];
const NAME = t("2027 study", "Estudio 2027");
const BEFORE = { name: "Orden HAC/1501/2025", url: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-26357" };
const FILE = "/data/study/hacienda-2026-2027.zip";
const study = json("content/spain-study.json");
const share = (value, digits = 0) => percent(Number((value * 100).toFixed(digits)));

/* ---------- Each car: its trims in 2026 and the one price of 2027 ---------- */

// They all start at their cheapest trim, on the same scale of euros: the longer the line, the bigger the jump.
const jump = (car) => car.now - car.trims[0][1];
const five = [...study.examples].sort((a, b) => jump(b) - jump(a));
const longest = jump(five[0]);
const spread = (car) => {
    const first = car.trims[0], at = (price) => ((price - first[1]) / longest).toFixed(4);
    const years = car.years[1] ? `${car.years[0]}-${car.years[1]}` : t(`since ${car.years[0]}`, `desde ${car.years[0]}`);
    return `<li><div class="spread__name"><h3>${esc(car.name)}</h3><p>${car.cv} ${t("hp", "CV")}, ${years}</p></div>
<div class="spread__plot" aria-hidden="true" style="--n:${at(car.now)}"><i></i>${car.trims.map(([, price]) => `<u style="--x:${at(price)}"></u>`).join("")}<b></b><span>${euros(first[1])}</span><strong>${euros(car.now)}</strong></div>
<p class="spread__say">${t("In 2026", "En 2026")}: ${car.trims.map(([name, price]) => `${esc(name)}, ${euros(price)}`).join(" · ")}. <b>${t("In 2027", "En 2027")}: ${euros(car.now)}</b></p></li>`;
};

/* ---------- Who notices it ---------- */

const car = study.examples[0];
const vehicle = (fresh, paid) => ({ kind: "car", fresh, over: car.over, cc: car.cc, kw: 0, fiscal: car.fiscal, electric: false, hybrid: false, label: "", hired: false, paid });
const region = (id) => REGIONS.find((one) => one.id === id);
const old = car.trims[0][1];
const cheap = 5000, usual = 12000;
const worth = [official(vehicle(old, 0)).value, official(vehicle(car.now, 0)).value];
if (cheap >= worth[0] || usual <= worth[1]) throw new Error("tools/study-page.mjs: the example no longer says what the text says");
const due = (id, fresh, paid) => tax(region(id), vehicle(fresh, paid)).due;
const sum = (value) => `${new Intl.NumberFormat(t("en-US", "es-ES"), { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false }).format(value)}\u00a0€`;
const cash = (value) => (es ? sum(value) : `€${sum(value).replace(/\s€$/, "")}`);
const line = (id, paid) => `<tr><th scope="row">${region(id).name}</th><td>${cash(due(id, old, paid))}</td><td>${cash(due(id, car.now, paid))}</td></tr>`;
const bought = (paid, says) => `<div class="paid"><h3>${t(`Bought for ${euros(paid)}`, `Comprado por ${euros(paid)}`)}</h3><p>${says}</p><table class="table"><thead><tr><th scope="col">${t("Tax", "Impuesto")}</th><th scope="col">2026</th><th scope="col">2027</th></tr></thead><tbody>${["madrid", "castilla-la-mancha"].map((id) => line(id, paid)).join("")}</tbody></table></div>`;

/* ---------- By brand ---------- */

const most = study.brands[0][2];
const brands = `<div class="bars"><div class="bar bar--wide bar--study"><ul>${study.brands.map(([name, , over, middle]) => `<li><span>${esc(name)}<small>${t(`median rise ${share(middle, 1)}`, `subida mediana ${share(middle, 1)}`)}</small></span><span class="bar__track"><span class="bar__fill" style="--v:${(over / most).toFixed(3)}"></span><b>${share(over)}</b></span></li>`).join("")}</ul></div></div>`;

const finds = [
    [t(`${Math.round(study.top * 100)} in 100`, `${Math.round(study.top * 100)} de 100`), t(`When trims with different prices are merged, the single price is the same as that of the dearest one, or higher, in ${Math.round(study.top * 100)} of every 100 cases.`, `Al juntar acabados con precios distintos, el precio único es igual o mayor que el del más caro en ${Math.round(study.top * 100)} de cada 100 casos.`)],
    [t("1 in 5", "1 de cada 5"), t(`One in five of the versions compared goes up by more than 10%. Among those that keep a line of their own, the median rise is ${share(study.kept, 1)}.`, `Una de cada cinco versiones comparadas sube más de un 10&nbsp;%. Entre las que conservan su propia línea, la subida mediana es del ${share(study.kept, 1)}.`)],
    [t(`${number(study.old)} → ${number(taxCount.cars)}`, `${number(study.old)} → ${number(taxCount.cars)}`), t("Car versions in the table of 2026 and in that of 2027.", "Versiones de coche en la tabla de 2026 y en la de 2027.")]
];
if (Math.abs(study.over10 - 0.2) > 0.01) throw new Error("tools/study-page.mjs: it is not one in five any more");

const faq = [
    { q: t("Will everyone pay more tax?", "¿Van a pagar todos más impuesto?"), a: t("No. The tax is worked out on the higher of two figures: what you paid or the official value. If the car costs you more than that value, you pay the same as before.", "No. El impuesto se calcula sobre la cifra más alta de dos: lo que pagas o el valor de Hacienda. Si el coche te cuesta más que ese valor, pagas lo mismo que antes.") },
    { q: t("Did the tax office choose the dearest price on purpose?", "¿Ha elegido Hacienda el precio más caro a propósito?"), a: t("We do not know. The order speaks of simplifying the table so that each vehicle is easier to identify, and does not say how the single price is chosen. That it is almost always that of the dearest trim is what comes out of comparing the two tables.", "No lo sabemos. La orden habla de simplificar la tabla para identificar mejor cada vehículo y no dice cómo se elige el precio único. Que casi siempre sea el del acabado más caro es lo que sale al comparar las dos tablas.") },
    { q: t("Are there cars that go down?", "¿Hay coches que bajan?"), a: t(`Yes, ${share(study.down)} of the versions compared.`, `Sí, el ${share(study.down)} de las versiones comparadas.`) },
    { q: t("What can I do if the value of my car is too high?", "¿Qué hago si el valor de mi coche me parece alto?"), a: t("If the tax office corrects the value and you think it is wrong, you can ask for a second expert valuation, the “tasación pericial contradictoria”.", "Si Hacienda te corrige el valor y crees que se equivoca, puedes pedir una tasación pericial contradictoria.") }
];

export function studyPage() {
    const title = t("Spain's 2027 used car values, compared", "Hacienda y los coches usados en 2027: estudio");
    const summary = t(`We compared ${number(study.compared)} car versions in Spain's official tables of 2026 and 2027. When trims are merged, the price is almost always that of the dearest.`, `Comparamos ${number(study.compared)} versiones de coche en las tablas de Hacienda de 2026 y 2027. Al juntar acabados, casi siempre queda el precio del más caro.`);
    publish({
        path: PATH, trail: [HOME, HUB, TAX, [NAME, ""]], title: `${title} | Engine Starters`, description: summary, image: "/images/photos/dash-keys-1216.webp",
        data: [faqData(faq), {
            "@type": "Dataset", name: t("Official values of used cars in Spain, 2026 and 2027, version by version", "Valores de Hacienda de los coches usados, 2026 y 2027, versión a versión"), description: summary, url: full(PATH), datePublished: "2026-12-29", inLanguage: "es", isAccessibleForFree: true, license: `${full(PATH)}#data`, spatialCoverage: t("Spain", "España"), temporalCoverage: "2026/2027",
            creator: { "@type": "Organization", name: "Engine Starters", url: full("/") }, isBasedOn: [BEFORE.url, ORDER.url], distribution: { "@type": "DataDownload", encodingFormat: "application/zip", contentUrl: `https://enginestarters.org${FILE}` }
        }],
        main: `${crumbs([HOME, HUB, TAX, [NAME]])}
<section class="wrap open"><div class="open__in"><h1>${t("In 2027, Spain values many used cars as their dearest trim", "Hacienda valora muchos usados como si fueran el acabado más caro")}</h1><p class="lead">${t("The table the tax office uses for used cars merges trims that had a price each until now. We have compared it, version by version, with that of last year.", "La tabla de Hacienda para 2027 junta acabados que hasta ahora tenían cada uno su precio. La hemos comparado, versión a versión, con la del año anterior.")}</p><p class="note">${t("Published on December 29, 2026. The table is in force from January 1, 2027.", "Publicado el 29 de diciembre de 2026. La tabla vale desde el 1 de enero de 2027.")}</p></div></section>
<section class="section section--flush"><div class="wrap"><dl class="finds">${finds.map(([figure, says]) => `<div><dt>${figure}</dt><dd>${says}</dd></div>`).join("")}</dl></div></section>
${section(t("Five cars, before and after.", "Cinco coches, antes y después."), `<div class="spread"><p class="spread__key"><span><u></u>${t("Each trim, in 2026", "Cada acabado, en 2026")}</span><span><b></b>${t("The single price of 2027", "El precio único de 2027")}</span></p><ul>${five.map(spread).join("")}</ul></div>`, { cls: "surface", id: "cars", lead: t("The price new in the table, before taking off anything for age. Each line starts at the cheapest trim.", "El valor de nuevo en la tabla, antes de descontar la antigüedad. Cada línea empieza en el acabado más barato.") })}
${section(t("Who notices it, and who does not.", "Quién lo nota y quién no."), `<div class="paids">${bought(cheap, t("Below the official value, the tax goes up with the table.", "Por debajo del valor de Hacienda, el impuesto sube con la tabla."))}${bought(usual, t("Above it, what you paid counts and nothing changes.", "Por encima, cuenta lo que has pagado y no cambia nada."))}</div>
<p class="note" style="margin-top:1.25rem">${t(`A ${esc(car.name)} Style first registered in June ${car.year}. Its official value goes from ${euros(worth[0])} to ${euros(worth[1])}. The same table is used to check the value of cars that are inherited or given.`, `Un ${esc(car.name)} Style matriculado en junio de ${car.year}. Su valor de Hacienda pasa de ${euros(worth[0])} a ${euros(worth[1])}. La misma tabla sirve para comprobar el valor en herencias y donaciones.`)}</p><p class="mores">${button("/used/spain-tax/", t("Work out yours", "Calcula el tuyo"))}</p>`, { id: "who", lead: t("Buying from a private person, you pay on the higher figure: the price or the official value.", "Si compras a un particular, pagas sobre la cifra más alta: el precio o el valor de Hacienda.") })}
${section(t("Brand by brand.", "Marca por marca."), brands, { cls: "surface", id: "brands", lead: t("Versions that go up by more than 10%, in the twenty brands with most versions compared.", "Versiones que suben más de un 10\u00a0%, en las veinte marcas con más versiones comparadas.") })}
${section(t("How we did it.", "Cómo lo hemos hecho."), `<div class="prose study__say"><p>${t(`The two tables are those of the <a href="${BEFORE.url}">${BEFORE.name}</a>, for 2026, and the <a href="${ORDER.url}">${ORDER.name}</a>, for 2027, both in Spain's official gazette, the BOE.`, `Las dos tablas son las de la <a href="${BEFORE.url}">${BEFORE.name}</a>, para 2026, y la <a href="${ORDER.url}">${ORDER.name}</a>, para 2027, publicadas en el BOE.`)}</p>
<p>${t("We pair each version of 2026 with its line of 2027 when the brand, the engine size, the cylinders, the fuel and the power are the same, the years overlap, and the name is the same or a shorter form of it.", "Emparejamos cada versión de 2026 con su línea de 2027 cuando coinciden la marca, la cilindrada, los cilindros, el combustible y la potencia, se solapan los años y el nombre es el mismo o una forma más corta.")}</p>
<p>${t(`That gives ${number(study.compared)} pairs, ${share(study.compared / study.old)} of the versions of 2026. The other ${number(study.old - study.compared)} are left out, because they have no certain pair. The merged lines with different prices are ${number(study.merged)}, and take in ${number(study.inside)} versions.`, `Salen ${number(study.compared)} parejas, el ${share(study.compared / study.old)} de las versiones de 2026. Las otras ${number(study.old - study.compared)} quedan fuera porque no tienen una pareja segura. Las líneas que juntan precios distintos son ${number(study.merged)} y reúnen ${number(study.inside)} versiones.`)}</p>
<p>${t("The percentages taken off for age are the same in both years. The order explains the change as a way of simplifying the table. It does not say that the dearest price has been taken.", "Los porcentajes que se descuentan por antigüedad son los mismos los dos años. La orden explica el cambio como un criterio de simplificación. No dice que se haya tomado el precio más caro.")}</p></div>`, { id: "method" })}
${section(t("Use the data.", "Usa los datos."), `<div class="prose study__say"><p>${t("You may use the figures and the charts if you name Engine Starters and link to this page. The comparison is ours, based on data from the", "Puedes usar las cifras y las gráficas si citas a Engine Starters y enlazas a esta página. La comparación es nuestra, basada en datos de la")} <a href="https://www.boe.es">Agencia Estatal Boletín Oficial del Estado</a>${t(", and it is not an official document.", ", y no es un documento oficial.")}</p><p>${t("Questions", "Dudas")}: <a href="mailto:${MAIL}">${MAIL}</a></p></div><p class="mores" style="align-items:center"><a class="btn" href="${FILE}" download>${t("Download the comparison", "Descargar la comparación")}</a><span class="note">${t(`${number(study.compared)} versions, a CSV file inside a 0.8 MB ZIP. In Spanish.`, `${number(study.compared)} versiones, en un CSV dentro de un ZIP de 0,8 MB.`)}</span></p>`, { cls: "surface", id: "data" })}
${questions(faq)}`
    });
}
