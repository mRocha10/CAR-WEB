// What suits you: six answers, and which kind of vehicle fits them, with its reasons. Pure functions, shared by the build and the page (js/choose.js).
import { es, t } from "./lang.js";
import { energy, DEFAULTS } from "./cost.js";

const QUESTIONS = [
    ["use", t("What do you want it for?", "¿Para qué lo quieres?"), [["daily", t("Work or school", "Trabajo o clase")], ["family", t("Family and shopping", "Familia y compras")], ["trips", t("Traveling", "Viajar")], ["fun", t("Enjoying the ride", "Disfrutar")]]],
    ["km", t("How far do you go in a day?", "¿Cuánto haces al día?"), [["6", t("Up to 5 miles", "Hasta 8 km")], ["20", t("5 to 20 miles", "De 8 a 30 km")], ["50", t("20 to 50 miles", "De 30 a 80 km")], ["110", t("More", "Más")]]],
    ["road", t("Where?", "¿Por dónde?"), [["city", t("Only in town", "Solo ciudad")], ["mix", t("Highway too", "También autovía")]]],
    ["who", t("How many of you?", "¿Cuántos vais?"), [["1", t("Just me", "Yo solo")], ["2", t("Two", "Dos")], ["4", t("Three or more", "Tres o más")]]],
    ["licence", t("What license do you have?", "¿Qué carnet tienes?"), es ? [["none", "Ninguno"], ["B", "B, de coche"], ["A2", "A2"], ["A", "A"]] : [["none", "None"], ["B", "Car"], ["A", "Car and motorcycle"]]],
    ["money", t("How much do you want to spend?", "¿Cuánto quieres gastar?"), [["1500", t("$1,500 at most", "1500 € como mucho")], ["6000", t("$6,000", "6000 €")], ["20000", t("$20,000", "20.000 €")], ["36000", t("$36,000", "36.000 €")], ["120000", t("More", "Más")]]]
];
const KINDS = {
    escooter: { name: t("An e-scooter", "Un patinete eléctrico"), short: t("E-scooter", "Patinete"), all: ["/e-scooters/", t("All the e-scooters", "Todos los patinetes")] },
    light: { name: t("A 125 scooter", "Un scooter de 125"), short: t("125 scooter", "Scooter de 125"), all: ["/motorcycles/types/scooter/", t("All the scooters", "Todos los scooters")] },
    bike: { name: t("A motorcycle", "Una moto"), short: t("Motorcycle", "Moto"), all: ["/motorcycles/", t("All the motorcycles", "Todas las motos")] },
    small: { name: t("A small car", "Un coche pequeño"), short: t("Small car", "Coche pequeño"), all: ["/cars/find/?body=hatchback,sedan&want=price,run", t("Search small cars", "Buscar coches pequeños")] },
    family: { name: t("A family car", "Un coche familiar"), short: t("Family car", "Coche familiar"), all: ["/cars/find/?body=crossover,suv,minivan&want=space", t("Search family cars", "Buscar coches familiares")] },
    electric: { name: t("An electric car", "Un coche eléctrico"), short: t("Electric car", "Coche eléctrico"), all: ["/cars/find/?fuel=electric&want=price", t("Search electric cars", "Buscar eléctricos")] },
    fun: { name: t("A car for enjoying", "Un coche para disfrutar"), short: t("Sports car", "Deportivo"), all: ["/cars/find/?body=sports,muscle,convertible&want=pace", t("Search sports cars", "Buscar deportivos")] },
    used: { name: t("A used car", "Un coche de segunda mano"), short: t("Used car", "Coche usado"), all: ["/used/", t("How to buy it well", "Cómo comprarlo bien")] }
};

// The rules. Each kind gets points for what fits and says why; one "no" takes it out of the list, and it is said too.
function advise(answers) {
    const { use, licence, road } = answers;
    const km = Number(answers.km) || null;
    const who = Number(answers.who) || null;
    const money = Number(answers.money) || null;
    const judge = (rules) => {
        const result = { points: 50, yes: [], but: [], no: [] };
        const plus = (when, points, text) => { if (when) { result.points += points; if (text) result.yes.push(text); } };
        const minus = (when, points, text) => { if (when) { result.points -= points; if (text) result.but.push(text); } };
        const stop = (when, text) => { if (when) result.no.push(text); };
        rules(plus, minus, stop);
        return result;
    };
    const noLicence = [licence === "none", t("You need a driver's license.", "Hace falta el carnet B.")];
    const table = {
        escooter: judge((plus, minus, stop) => {
            stop(who > 1, t("It carries one person, by law.", "Es para una sola persona, por ley."));
            stop(road === "mix", t("It cannot go on the highway.", "No puede ir por autovía ni por carretera."));
            stop(km > 20, t("Its battery does not cover that many miles a day.", "La batería no da para tantos kilómetros al día."));
            stop(use === "family" || use === "trips", t("There is no room for luggage.", "No hay sitio para llevar nada."));
            plus(km === 6, 26, t("For a short trip nothing is quicker from door to door, and it costs cents.", "En un trayecto corto nada es más rápido de puerta a puerta, y cuesta céntimos."));
            plus(km === 20, 8, t("Your trip fits in one charge if you choose a model with range to spare.", "Tu trayecto cabe en una carga si eliges un modelo con autonomía de sobra."));
            plus(licence === "none", 18, t("In many places you can ride it without a license. Check your state.", "No pide carnet. Sí casco, seguro e inscripción en la DGT."));
            plus(money === 1500, 24, t("It is the only new vehicle here within that budget.", "Es lo único nuevo de esta web que entra en ese presupuesto."));
            plus(use === "daily", 6, t("It folds: you do not look for parking and you can take it on the train where they allow it.", "Se pliega: no buscas aparcamiento."));
            minus(use === "fun", 14);
            minus(true, 0, t("Rain, potholes and theft: you notice them more than on anything else.", "Lluvia, baches y robos: aquí se notan más que en nada."));
        }),
        light: judge((plus, minus, stop) => {
            stop(who > 2, t("Two people at most.", "Dos personas como mucho."));
            stop(licence === "none", t("You need a license.", "Hace falta carnet."));
            stop(!es && licence === "B", t("You need a motorcycle license or endorsement.", ""));
            stop(money === 1500, t("New ones start above that budget.", "Nuevos empiezan por encima de ese presupuesto."));
            stop(use === "family", t("It does not carry a child or the weekly shopping.", "No lleva a un niño ni la compra de la semana."));
            plus(licence === "B" && es, 14, "Con el B de hace tres años ya puedes llevarlo, dentro de España.");
            plus(km === 20, 22, t("It is the distance it is made for: no traffic jams and no parking to look for.", "Es la distancia para la que está hecho: sin atascos y sin buscar sitio."));
            plus(km === 6, 8, t("You park at the door.", "Aparcas en la puerta."));
            plus(road === "city", 10, t("In town it uses about a third of what a car does.", "En ciudad gasta cerca de un tercio de lo que un coche."));
            plus(use === "daily", 12);
            plus(money === 6000, 14, t("It fits in your budget brand new.", "Entra nuevo en tu presupuesto."));
            minus(km > 60, 24, t("With that many miles a 125 falls short.", "Con tantos kilómetros una 125 se queda corta."));
            minus(road === "mix", 14, t("On the highway it goes flat out, with trucks behind you.", "Por autovía va a tope y con los camiones detrás."));
            minus(use === "trips", 26);
            minus(use === "fun", 6);
            minus(licence === "A" || licence === "A2", 6);
            minus(true, 0, t("You need gear, and you get wet.", "Necesitas equipo, y te mojas."));
        }),
        bike: judge((plus, minus, stop) => {
            stop(who > 2, t("Two people at most.", "Dos personas como mucho."));
            stop(licence === "none" || licence === "B", t("You need a motorcycle license or endorsement.", "Te falta el A2 o el A."));
            stop(money === 1500, t("New ones start above that budget.", "Nuevas empiezan por encima de ese presupuesto."));
            stop(use === "family", t("It does not carry a child or the weekly shopping.", "No lleva a un niño ni la compra de la semana."));
            plus(use === "fun", 32, t("Nothing here gives you as much for the price.", "Nada de esta web emociona tanto por ese precio."));
            plus(use === "trips", 16, t("The road is the trip. Look at the adventure and touring ones.", "La carretera es el viaje. Mira las trail y las de turismo."));
            plus(use === "daily", 8, t("You skip the traffic and park at the door.", "Te saltas el atasco y aparcas en la puerta."));
            plus(road === "mix", 10, t("It goes on the highway without strain.", "Va por autovía sin esfuerzo."));
            plus(km === 50, 6);
            plus(licence === "A2" || licence === "A", 10, t("You already have the license.", "Ya tienes el carnet."));
            minus(who === 2, 6, t("For two, check the passenger seat before anything else.", "Para dos, mira el asiento de atrás antes que nada."));
            minus(km === 6, 12);
            minus(true, 0, t("Good gear, tires and services cost more than people expect.", "El equipo, los neumáticos y las revisiones cuestan más de lo que parece."));
        }),
        small: judge((plus, minus, stop) => {
            stop(...noLicence);
            stop(money !== null && money < 20000, t("New ones start above that budget. Look at used ones.", "Nuevos empiezan por encima de ese presupuesto. Mira los usados."));
            plus(use === "daily", 12, t("It does everything well enough, in any weather.", "Lo hace todo bien, llueva o no."));
            plus(road === "mix", 12, t("It is safe and quiet on the highway.", "Va seguro y tranquilo por autovía."));
            plus(km === 50 || km > 60, 12, t("With so many miles, what it saves in gas is worth it.", "Con tantos kilómetros, lo que ahorra en gasolina se nota."));
            plus(who === 2, 6);
            plus(money === 20000, 14, t("It is the kind of new car that fits in your budget.", "Es el coche nuevo que entra en tu presupuesto."));
            minus(who > 2, 2, t("Three at the back travel tight.", "Detrás, tres van justos."));
            minus(use === "family", 4);
            minus(use === "fun", 14);
            minus(km === 6, 14, t("For so few miles, a whole car is a lot of money standing still.", "Para tan poco, un coche es mucho dinero parado."));
            minus(road === "city" && who === 1, 8);
        }),
        family: judge((plus, minus, stop) => {
            stop(...noLicence);
            stop(money !== null && money < 20000, t("New ones start well above that budget. Look at used ones.", "Nuevos empiezan muy por encima de ese presupuesto. Mira los usados."));
            plus(use === "family", 28, t("Child seats, stroller and shopping go in without playing Tetris.", "Las sillas, el carrito y la compra entran sin jugar al Tetris."));
            plus(who > 2, 22, t("Everyone travels with room.", "Todos viajan con sitio."));
            plus(use === "trips", 14, t("There is trunk for a week away.", "Hay maletero para una semana fuera."));
            plus(money > 30000, 6);
            minus(money === 20000, 18, t("New, it is above your budget: count on a used one.", "Nuevo se pasa de tu presupuesto: cuenta con uno usado."));
            minus(who === 1, 16, t("On your own you pay for seats that travel empty.", "Tú solo pagas asientos que viajan vacíos."));
            minus(road === "city", 8, t("In town it is wide, thirsty and hard to park.", "En ciudad es ancho, gasta y cuesta aparcarlo."));
            minus(use === "fun", 20);
            minus(km === 6, 6);
        }),
        electric: judge((plus, minus, stop) => {
            stop(...noLicence);
            stop(money !== null && money < 36000, t("Most new ones cost more than that.", "Casi todos los nuevos cuestan más."));
            plus(km === 50, 24, t("It is where it saves most: about half as much to run as a gas car.", "Es donde más ahorra: moverlo cuesta cerca de la mitad que uno de gasolina."));
            plus(km > 60, 12, t("The more you drive, the sooner it pays for itself.", "Cuanto más conduces, antes lo amortizas."));
            plus(road === "city", 10, t("In town it goes farthest: it recovers energy when it brakes.", "En ciudad es donde más cunde: recupera energía al frenar."));
            plus(use === "daily", 12);
            plus(use === "family", 10);
            plus(who > 2, 6);
            minus(use === "trips", 10, t("Long trips have to be planned around the chargers.", "Los viajes largos se planean con los cargadores."));
            minus(km === 6, 10);
            minus(use === "fun", 6);
            minus(true, 0, t("Without a charger at home or at work it makes much less sense.", "Sin enchufe en casa o en el trabajo tiene mucho menos sentido."));
        }),
        fun: judge((plus, minus, stop) => {
            stop(...noLicence);
            stop(use !== undefined && use !== "fun", t("You are looking for something else.", "No es lo que buscas."));
            stop(who > 2, t("Two real seats.", "Dos plazas de verdad."));
            stop(money !== null && money < 36000, t("New ones start above that budget.", "Nuevos empiezan por encima de ese presupuesto."));
            plus(use === "fun", 26, t("It is made for that and nothing else.", "Está hecho para eso y para nada más."));
            plus(licence === "B", 8, t("You already have the license.", "Ya tienes el carnet."));
            minus(use === undefined, 16);
            minus(true, 0, t("Small trunk, dear insurance.", "Maletero pequeño y seguro caro."));
        }),
        used: judge((plus, minus, stop) => {
            stop(...noLicence);
            stop(money === 1500, t("For that money it is easy to buy somebody else's problem.", "Por ese dinero es fácil comprar el problema de otro."));
            plus(money === 6000, 28, t("With that budget it is the sensible way to have a car.", "Con ese presupuesto es la forma sensata de tener coche."));
            plus(money === 20000, 18, t("You get a bigger or better equipped car for the same money.", "Por lo mismo te llevas uno más grande o mejor equipado."));
            plus(who > 2, 8, t("There is room for everyone.", "Hay sitio para todos."));
            plus(use === "family" || use === "trips", 8);
            plus(road === "mix", 6);
            plus(km === 50 || km > 60, 4);
            minus(money > 60000, 14);
            minus(km === 6, 8);
            minus(money === null, 8);
            minus(true, 0, t("Check it well: our list tells you when to walk away.", "Revísalo bien: nuestra lista te dice cuándo irte."));
        })
    };
    const all = Object.entries(table).map(([kind, result]) => ({ kind, ...result, ...KINDS[kind] }));
    return { found: all.filter((entry) => !entry.no.length).sort((a, b) => b.points - a.points), out: all.filter((entry) => entry.no.length) };
}

// Three examples of each kind that fit the answers. vehicles: cars and motorcycles; scooters: [{ name, kg, real, image }].
const by = (value, up = true) => (a, b) => (value(a) === null) - (value(b) === null) || (up ? 1 : -1) * (value(a) - value(b));
function examples(kind, answers, vehicles, scooters = []) {
    const money = Number(answers.money) || Infinity;
    const cars = vehicles.filter((one) => !one.kind && one.price && one.price <= money && (es || !one.abroad));
    const bikes = vehicles.filter((one) => one.kind === "bike" && one.price && one.price <= money && (es || !one.abroad));
    const has = (one, ...styles) => styles.some((style) => one.styles.includes(style));
    if (kind === "escooter") return scooters.filter((one) => one.real >= (Number(answers.km) || 0) * 1.4).sort((a, b) => a.kg - b.kg).slice(0, 3);
    if (kind === "light") return bikes.filter((one) => one.licence === "A1" && has(one, "scooter")).sort(by((one) => one.price)).slice(0, 3);
    if (kind === "bike") {
        const styles = { fun: ["naked", "sport", "classic"], trips: ["adventure", "touring"], daily: ["naked", "scooter"] }[answers.use] || ["naked", "classic"];
        const list = bikes.filter((one) => (answers.licence === "A2" ? one.licence === "A2" : one.licence !== "A1" && one.licence !== "B") && has(one, ...styles)).sort(by((one) => one.price));
        // Not the three cheapest: one from the bottom, one from the middle and one near the top of what you can pay.
        const top = list.filter((one) => one.price <= (money === Infinity ? 15000 : money));
        return top.length < 4 ? top : [top[0], top[Math.floor(top.length / 2)], top[top.length - 1]];
    }
    if (kind === "small") return cars.filter((one) => has(one, "hatchback", "sedan") && !one.ev && !has(one, "sports", "luxury")).sort(by((one) => one.price)).slice(0, 3);
    if (kind === "family") return cars.filter((one) => has(one, "crossover", "suv", "minivan") && one.cargo && (Number(answers.who) < 4 || one.cargo > 25)).filter((one) => one.price <= 45000).sort(by((one) => one.price / one.cargo)).slice(0, 3);
    if (kind === "electric") return cars.filter((one) => one.ev && one.range).sort(by((one) => one.price / one.range)).slice(0, 3);
    if (kind === "fun") return cars.filter((one) => has(one, "sports", "muscle", "convertible") && one.sec).sort(by((one) => one.price)).slice(0, 3);
    return [];
}
// What it burns or charges in a month with your miles: 22 days.
const monthOf = (one, answers) => energy(one, { ...DEFAULTS, miles: ((Number(answers.km) || 20) * 22 * 12) / (es ? 1 : 1.609344) });

export { QUESTIONS, KINDS, advise, examples, monthOf };
