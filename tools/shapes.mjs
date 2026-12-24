// Body shape of every model in data/car-data.json. It decides the body-style pages, the rivals and the filters.
// The key is the model id; anything not listed falls back to the photo category in the data file.
export const FROM_IMAGE = {
    "suv.png": "suv", "sedan.png": "sedan", "hatchback.png": "hatch", "sports-car.png": "sports", "convertible.png": "convertible",
    "pickup.png": "pickup", "muscle.png": "coupe", "luxury.png": "sedan", "editorial-sedan.jpg": "sedan", "editorial-pickup.jpg": "pickup",
    "editorial-muscle.jpg": "coupe", "editorial-convertible.jpg": "convertible", "editorial-hatchback.jpg": "hatch"
};

export const SHAPE = {
    oraGoodCat: "hatch", 308: "hatch", megane: "hatch", leon: "hatch", clubman: "hatch", john_cooper_works: "hatch",
    wraith: "coupe", dawn: "convertible", continentalgt: "coupe", db11: "coupe", vantage: "coupe", dbs: "coupe", ftype: "coupe",
    camaro: "coupe", corvette: "sports", gt_r: "coupe",
    wrangler: "offroad", defender: "offroad", bronco: "offroad", tank300: "offroad", pajero: "offroad", x9: "minivan",
    model_s: "sedan", model_3: "sedan", model_x: "suv", model_y: "suv", cybertruck: "pickup", id4: "suv", p7: "sedan", p5: "sedan", eTron: "suv",
    carnival: "minivan", v60cc: "wagon", taycan: "sedan"
};

const CROSSOVERS = new Set(["tonale", "q5", "yuanplus", "songplus", "xt4", "hornet", "coolray", "tugella", "havalh6", "crv", "hrv", "compass", "ux", "cx5",
    "evoque", "countryman", "eclipse_cross", "outlander", "rogue", "2008", "3008", "captur", "kadjar", "mgzs", "mg_hs", "roewe_rx5", "ateca", "arona",
    "kamiq", "crosstrek", "forester", "rav4", "tiguan", "g3", "id4", "machE", "model_y", "ec6", "stelvio", "ipace",
    "tucson", "ioniq5", "sportage", "ev6", "macan", "xc40", "xc60", "ex30"]);
const LUXURY = new Set(["s_class", "7series", "lx", "rangeRover", "escalade", "et7", "mulsanne", "db11", "dbs", "azure", "roma", "purosangue", "urus"]);
const MUSCLE = new Set(["mustang", "camaro", "challenger", "charger"]);

// Which body-style pages list a car. A car can sit on more than one.
export function styles(car) {
    const list = [];
    if (car.shape === "sedan") list.push("sedan");
    if (car.shape === "hatch" || car.shape === "wagon") list.push("hatchback");
    if (car.shape === "convertible") list.push("convertible");
    if (car.shape === "pickup") list.push("pickup");
    if (car.shape === "minivan") list.push("minivan");
    if (MUSCLE.has(car.m)) list.push("muscle");
    if ((car.shape === "sports" || car.shape === "coupe") && !MUSCLE.has(car.m)) list.push("sports");
    if (car.shape === "suv" || car.shape === "offroad") list.push(CROSSOVERS.has(car.m) ? "crossover" : "suv");
    if (car.ev) list.push("electric");
    if (["bentley", "rollsroyce"].includes(car.b) || LUXURY.has(car.m)) list.push("luxury");
    if (car.L && car.L < 176 && ["hatch", "sedan"].includes(car.shape)) list.push("compact");
    return [...new Set(list)];
}
