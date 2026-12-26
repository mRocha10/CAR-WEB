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
    carnival: "minivan", v60cc: "wagon", taycan: "sedan",
    x6: "suv", xm: "suv", x1: "suv", x7: "suv", ix: "suv", rsq8: "suv", q4: "suv", chr: "suv", equinox: "suv", blazer: "suv", traverse: "suv",
    ariya: "suv", qashqai: "suv", kona: "suv", dbx: "suv", expedition: "suv", puma: "suv", ev9: "suv", sorento: "suv", soul: "suv", gls: "suv",
    gx: "suv", c40: "suv", renegade: "suv", sport: "suv", cx30: "suv", zrv: "suv", mdx: "suv", karoq: "suv", arkana: "suv", austral: "suv", sealu: "suv",
    sealion7: "suv", formentor: "suv",
    g550: "offroad", jimny: "offroad",
    m5: "sedan", i5: "sedan", s5: "sedan", rs3: "sedan", rs7: "sedan", etrongt: "sedan", malibu: "sedan", ioniq6: "sedan", elantran: "sedan",
    panamera: "sedan", eqs: "sedan", maybach: "sedan", jetta: "sedan", xe: "sedan", quattroporte: "sedan", 2: "sedan", g80: "sedan", g70: "sedan",
    m2: "coupe", m4: "coupe", m240i: "coupe", ttrs: "coupe", gr86: "coupe", supra: "coupe", z: "coupe", "12cilindri": "coupe", db12: "coupe",
    amggt: "coupe", lc: "coupe", rcf: "coupe", brz: "coupe", spectre: "coupe", granturismo: "coupe", 1: "coupe",
    i8: "sports", zr1: "sports", 918: "sports", cayman: "sports", f8: "sports", sp3: "sports", laferrari: "sports", 849: "sports", sian: "sports",
    countach: "sports", svj: "sports", sto: "sports", p1: "sports", speedtail: "sports", valkyrie: "sports", gt: "sports", one: "sports", mc20: "sports",
    chiron: "sports", tourbillon: "sports", divo: "sports", bolide: "sports", veyron: "sports", nsx: "sports", jesko: "sports", cc850: "sports",
    regera: "sports", gemera: "sports", huayrabc: "sports", huayra: "sports", utopia: "sports", a110: "sports",
    m8: "convertible", "600lt": "convertible", sl: "convertible", mistral: "convertible", zonda: "convertible",
    a1: "hatch", prius: "hatch", gryaris: "hatch", i20n: "hatch", golfr: "hatch", polo: "hatch", id3: "hatch", typer: "hatch", "500e": "hatch",
    tipo: "hatch", dolphin: "hatch", seagull: "hatch", born: "hatch", c3: "hatch", swift: "hatch",
    rs6: "wagon", arteon: "wagon", c5x: "wagon",
    hilux: "pickup", silveradoEV: "pickup", frontier: "pickup", trx: "pickup",
    sienna: "minivan"
};

const CROSSOVERS = new Set(["tonale", "q5", "yuanplus", "songplus", "xt4", "hornet", "coolray", "tugella", "havalh6", "crv", "hrv", "compass", "ux", "cx5",
    "evoque", "countryman", "eclipse_cross", "outlander", "rogue", "2008", "3008", "captur", "kadjar", "mgzs", "mg_hs", "roewe_rx5", "ateca", "arona",
    "kamiq", "crosstrek", "forester", "rav4", "tiguan", "g3", "id4", "machE", "model_y", "ec6", "stelvio", "ipace",
    "tucson", "ioniq5", "sportage", "ev6", "macan", "xc40", "xc60", "ex30",
    "x1", "q4", "chr", "equinox", "blazer", "ariya", "qashqai", "kona", "puma", "soul", "c40", "renegade", "cx30", "zrv", "karoq", "arkana", "austral", "sealu", "sealion7", "formentor"]);
const LUXURY = new Set(["s_class", "7series", "lx", "rangeRover", "escalade", "et7", "mulsanne", "db11", "dbs", "azure", "roma", "purosangue", "urus",
    "panamera", "eqs", "maybach", "dbx", "sport", "gls", "g550", "gx", "xm", "x7", "quattroporte", "g80", "granturismo", "etrongt"]);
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
