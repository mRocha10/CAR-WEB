// The words inside the figures of a car (engine, gearbox, version, driver aids, warranty) in Spanish. The build stops when it meets one it does not know.
import { metric, number } from "../js/lang.js";

const COUNT = { Single: "Un motor eléctrico", Dual: "Dos motores eléctricos", Quad: "Cuatro motores eléctricos" };
function engine(text) {
    if (text === "Electric Motor") return "Motor eléctrico";
    const motors = text.match(/^(Single|Dual|Quad)[- ]Motor Electric$/);
    if (motors) return COUNT[motors[1]];
    const [, size, rest] = text.match(/^([\d.]+)L (.+)$/) || [];
    if (!size) throw new Error(`Engine without translation: ${text}`);
    const has = (pattern) => pattern.test(rest);
    const block = rest.match(/\b[VW]\d+\b/)?.[0];
    const straight = rest.match(/(?:Inline-|\bI|Flat-)?(\d)(?:-Cylinder)?(?!\d)/)?.[1];
    return [
        size, has(/EcoBoost/) && "EcoBoost", block, has(/Boxer|Flat/) && "bóxer", has(/Quad-Turbo/) ? "con cuatro turbos" : has(/Twin-Turbo/) ? "biturbo" : has(/Turbo and Supercharged/) ? "con turbo y compresor," : has(/Turbo/) && "turbo", has(/Supercharged/) && !has(/Turbo and/) && "con compresor", has(/Naturally/) && "atmosférico", has(/Diesel/) && "diésel",
        !block && `de ${straight} cilindros`, has(/Inline-6/) && "en línea",
        has(/Mild-Hybrid/) ? "microhíbrido" : has(/Plug-In Hybrid/) ? "híbrido enchufable" : has(/Hybrid/) && "híbrido", has(/\+ Electric Motor/) && "con motor eléctrico"
    ].filter(Boolean).join(" ");
}

function gearbox(text) {
    if (/CVT/.test(text)) return "Automático CVT";
    if (/^Single-speed/i.test(text)) return "Una sola velocidad";
    const [, gears, kind] = text.match(/^(\d+)-speed (.+)$/) || [];
    const name = { Automatic: "Automático", Manual: "Manual", Sequential: "Secuencial", "Automated Manual": "Manual robotizado", DCT: "Doble embrague", "Dual-Clutch": "Doble embrague", "Dual-Clutch Automatic": "Doble embrague" }[kind];
    if (!name) throw new Error(`Gearbox without translation: ${text}`);
    return `${name} de ${gears} velocidades`;
}

function warranty(text) {
    if (/^Custom/.test(text)) return "Garantía propia de Aston Martin";
    return text.split(", ").map((part) => {
        const [, years, miles] = part.match(/^(\d+)-year\/([\d,]+|unlimited)-mil(?:e|eage)\b/) || [];
        if (!years) throw new Error(`Warranty without translation: ${text}`);
        const distance = Number(miles.replace(",", ""));
        const limit = miles === "unlimited" ? `${years} años sin límite de kilómetros` : `${years} años o ${number(distance)} millas (${number(Math.round(metric.km(distance) / 1000) * 1000)} km)`;
        return /powertrain/.test(part) ? `y ${limit} para motor y cambio` : limit;
    }).join(", ");
}

const ASSIST = {
    "360-degree Camera": "cámara de 360 grados", "Active Parking Assist": "aparcamiento asistido", "Adaptive Cruise Assist": "control de crucero adaptativo", "Adaptive Cruise Control": "control de crucero adaptativo", "Advanced Aerodynamics": "aerodinámica avanzada", "Advanced Suspension System": "suspensión avanzada",
    "Automatic Emergency Braking": "frenada automática de emergencia", "Autonomous Driving Features": "funciones de conducción asistida", "Autonomous Parking": "aparcamiento automático", "Blind Spot Assist": "aviso de ángulo muerto", "Blind Spot Detection": "aviso de ángulo muerto", "Blind Spot Information System": "aviso de ángulo muerto", "Blind Spot Monitor": "aviso de ángulo muerto", "Blind Spot Monitoring": "aviso de ángulo muerto", "Blind Spot Warning": "aviso de ángulo muerto",
    "Active Brake Assist": "asistente de frenada", "Cruise Control": "control de crucero", "Driver Attention Warning": "aviso de cansancio", "Dynamic Radar Cruise Control": "control de crucero por radar", "Emergency Braking": "frenada de emergencia", "Forward Collision Alert": "aviso de choque frontal", "Forward Collision Mitigation": "frenada ante choque frontal", "Forward Collision Warning": "aviso de choque frontal", "Forward Collision-Avoidance Assist": "frenada ante choque frontal", "Front Collision Warning": "aviso de choque frontal",
    "Front & Rear Parking Sensors": "sensores de aparcamiento delante y detrás", "Front and Rear Park Assist": "sensores de aparcamiento delante y detrás", "Front Pedestrian Braking": "frenada ante peatones", "Full Self-Driving Capability": "paquete Full Self-Driving", "Full Self-Driving Features": "paquete Full Self-Driving", "Highway Driving Assist": "asistente de conducción en autopista", "Hill Descent Control": "control de descenso", "Intelligent Adaptive Cruise Control": "control de crucero adaptativo",
    "Lane Assist": "ayuda para seguir en el carril", "Lane Change Alert": "aviso al cambiar de carril", "Lane Change Assist": "ayuda al cambiar de carril", "Lane Departure Warning": "aviso de salida de carril", "Lane Keep Assist": "ayuda para seguir en el carril", "Lane Keeping Aid": "ayuda para seguir en el carril", "Lane Keeping Assist": "ayuda para seguir en el carril", "Lane Tracing Assist": "ayuda para seguir en el carril", "Lane-Keeping System": "ayuda para seguir en el carril",
    "Night Vision": "visión nocturna", "Park Assist": "ayuda al aparcar", "Parking Assist": "ayuda al aparcar", "Parking Assistance": "ayuda al aparcar", "Parking Sensors": "sensores de aparcamiento", "Pedestrian Detection": "detección de peatones", "Pedestrian Monitoring": "detección de peatones", "Pre-Collision Assist": "aviso y frenada ante choques", "Pre-Collision Braking": "frenada ante choques", "Pre-Collision System": "aviso y frenada ante choques",
    "Rear Camera": "cámara trasera", "Rear Cross Traffic Alert": "aviso de tráfico cruzado detrás", "Rear Cross-Traffic Alert": "aviso de tráfico cruzado detrás", "Rear Park Assist": "sensores de aparcamiento detrás", "Rear Parking Camera": "cámara trasera", "Rear Parking Sensors": "sensores de aparcamiento detrás", "Rear View Camera": "cámara trasera", "Rear Vision Camera": "cámara trasera", "Reverse Parking Sensors": "sensores de aparcamiento detrás",
    "Traffic Assist": "asistente de tráfico", "Traffic Jam Assist": "asistente de atascos", "Traffic Jam Assistant": "asistente de atascos", "Traffic Sign Recognition": "lectura de señales", "Track Mode": "modo circuito", "Trail Control": "control para caminos", "Autopilot": "Autopilot"
};
// Names the makers give to their own systems stay as they are.
const OWN = new Set(["Active Driving Assistant Pro", "Audi Pre Sense", "Audi Pre Sense Front", "Audi Side Assist", "BYD DiPilot", "EyeSight Driver Assist", "Ford Co-Pilot360", "Front Assist", "Honda Sensing Suite", "Lexus Safety System+", "NIO Pilot", "ParkSense", "ProPILOT Assist", "Super Cruise", "Toyota Safety Sense", "Volkswagen IQ.Drive", "XPilot 2.5", "XPilot 3.0"]);
function assist(text) {
    if (text === "N/A") return text;
    const said = [...new Set(text.split(", ").map((part) => { if (!ASSIST[part] && !OWN.has(part)) throw new Error(`Driver aid without translation: ${part}`); return ASSIST[part] || part; }))].join(", ");
    return said[0].toUpperCase() + said.slice(1);
}

const VERSION = {
    "2021 four-door Base with the V6 and automatic options": "Base de cuatro puertas de 2021, con el V6 y el cambio automático opcionales",
    "2022 F-150 XLT SuperCrew 2WD, 3.5L EcoBoost; price before that engine option": "F-150 XLT SuperCrew 2WD de 2022, 3.5 EcoBoost; precio sin ese motor opcional",
    "Series 1 coupe, 4.2 litres": "Serie 1 cupé, motor 4.2", "Second-generation EC6, 100 kWh": "EC6 de segunda generación, 100 kWh", "Production version, 2025": "Versión de producción, 2025", "Five seats": "Cinco plazas",
    "Elise S (Series 2)": "Elise S (Serie 2)", "Shogun 3.2 DI-DC SG4 five-door automatic, British version": "Shogun 3.2 DI-DC SG4 de cinco puertas, automático, versión británica"
};
const TAIL = {
    "four-wheel drive": "tracción total", manual: "manual", automatic: "automático", "British version": "versión británica", "Chinese version": "versión china", "European version": "versión europea", "Russian version": "versión rusa", "rear-wheel drive": "tracción trasera", "front-wheel drive": "tracción delantera", "all-wheel drive": "tracción total",
    "5.7L V8": "5.7 V8", "6.5-ft bed": "caja de 2 metros", "2WD": "2WD", "seven seats": "siete plazas", "power with boost": "potencia con boost"
};
function version(text) {
    if (VERSION[text]) return VERSION[text];
    const [head, ...tail] = text.split(", ");
    // The Peugeot 2008 is a car, not a year.
    const [, year, name] = head.match(/^(20\d\d) (?!1\.2)(.+)$/) || [null, null, head];
    const ends = tail.map((part) => { const said = TAIL[part] || (/^\d+ kWh$/.test(part) ? part : null); if (!said) throw new Error(`Version without translation: ${text}`); return said; });
    return [`${name.replace("petrol", "gasolina").replace("Mazda3 2.5 S Sedan", "Mazda3 2.5 S sedán").replace(/ Sedan$/, " sedán").replace(/ Coupe$/, " cupé").replace(/ Convertible$/, " descapotable").replace("double cab", "doble cabina")}${year ? ` de ${year}` : ""}`, ...ends].join(", ");
}

// Models that go by another name in Spanish. The page address stays the same.
function model(text) {
    const [, letter] = text.match(/^([A-Z])-Class$/) || [];
    return letter ? `Clase ${letter}` : text === "Maybach S-Class" ? "Maybach Clase S" : text.replace(/^(\d) Series$/, "Serie $1");
}

export function inSpanish(car) {
    const name = model(car.model);
    if (name !== car.model) [car.name, car.model] = [car.name.replace(car.model, name), name];
    car.engine = engine(car.engine);
    car.gearbox = gearbox(car.gearbox);
    car.warranty = car.warranty && warranty(car.warranty);
    car.assist = car.assist && assist(car.assist);
    car.version = car.version && version(car.version);
    if (car.tank) car.tank = /kWh/.test(car.tank) ? `batería de ${number(parseFloat(car.tank))} kWh` : `${metric.tank(parseFloat(car.tank))} litros`;
}
