// The addresses of the site. They are written in English everywhere, and the Spanish pages have the same ones in Spanish under /es/: /cars/toyota/rav4/ is /es/coches/toyota/rav4/.
// Shared by the build and the browser.
import { es } from "./lang.js";

// The words that change, by the folder they are in. What is not here (a brand, a model) is written the same in both.
const WORDS = {
    "": { cars: "coches", motorcycles: "motos", "e-scooters": "patinetes", used: "segunda-mano", guides: "guias", parts: "componentes", glossary: "glosario", compare: "comparar", choose: "que-me-conviene", about: "quienes-somos", contact: "contacto", "editorial-policy": "politica-editorial", "photo-credits": "creditos", privacy: "privacidad", terms: "condiciones" },
    cars: { brands: "marcas", types: "carrocerias", find: "buscador" },
    "cars/types": { compact: "utilitarios", sedan: "sedanes", minivan: "monovolumenes", luxury: "lujo", sports: "deportivos", muscle: "muscle-cars", convertible: "descapotables", electric: "electricos" },
    motorcycles: { brands: "marcas", types: "tipos", licenses: "carnets", classics: "clasicas" },
    "motorcycles/types": { sport: "deportivas", adventure: "trail", touring: "turismo", cruiser: "custom", scooter: "scooters", "off-road": "campo", electric: "electricas" },
    "e-scooters": { law: "normativa", certificate: "certificado" },
    used: { checklist: "revision", recalls: "llamadas-a-revision", "spain-tax": "valor-hacienda-itp" },
    "used/spain-tax": { "study-2027": "estudio-2027" },
    parts: { engine: "motor" },
    guides: {
        "used-car-prepurchase-inspection-checklist": "revisar-un-coche-usado", "what-a-car-really-costs-per-month": "cuanto-cuesta-un-coche-al-mes", "epa-wltp-cltc-electric-range-explained": "autonomia-electrica-epa-wltp-cltc",
        "timing-belt-vs-timing-chain-maintenance-guide": "correa-o-cadena-de-distribucion", "brake-pads-ceramic-vs-semi-metallic": "pastillas-de-freno-ceramicas-o-semimetalicas", "engine-oil-grades-explained-5w30-vs-0w20": "aceite-de-motor-5w30-o-0w20",
        "how-to-choose-a-first-motorcycle": "elegir-la-primera-moto", "motorcycle-chain-tires-battery-care": "cuidar-cadena-neumaticos-y-bateria-de-la-moto", "e-scooter-battery-range-and-charging": "bateria-del-patinete-autonomia-y-carga"
    }
};

function inSpanish(path) {
    const cut = path.search(/[?#]/);
    const [address, rest] = cut < 0 ? [path, ""] : [path.slice(0, cut), path.slice(cut)];
    const parts = address.split("/").slice(1);
    return `/es/${parts.map((part, index) => WORDS[parts.slice(0, index).join("/")]?.[part] || part).join("/")}${rest}`;
}
// The address in the language of this page.
const place = (path) => (es ? inSpanish(path) : path);
// In the templates that the build and the browser share: the build writes the English address and page() in tools/parts.mjs translates them all at the end.
const at = typeof document === "undefined" ? (path) => path : place;

export { place, inSpanish, at };
