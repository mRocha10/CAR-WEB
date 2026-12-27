// The same trip in four vehicles: what each one burns in a year. Pure functions, shared by the build and the home page (js/front.js).
import { es, t, number } from "./lang.js";

// What the fuel costs. English: dollars for a gallon and for a kWh, as in js/cost.js. Spanish: euros for a liter and for a kWh at home, with taxes:
//   gas    95 gasoline in Spain on December 7, 2026 (Weekly Oil Bulletin, European Commission)
//   power  first half of 2026, homes that use from 2,500 to 5,000 kWh a year (Eurostat, nrg_pc_204)
const COST = es ? { gas: 1.463, power: 0.2509 } : { gas: 3.39, power: 0.18 };
const DAYS = 220; // working days in a year
const REACH = { least: es ? 2 : 1, most: es ? 60 : 40, start: es ? 20 : 12 }; // kilometers or miles in a day

// row: { burns, power, reach }. burns: liters or kWh every 100 km, or gallons or kWh every 100 miles. reach: how far it goes on one charge, when that matters.
const yearly = (row, day) => (row.reach && day > row.reach ? null : (day * DAYS * row.burns * (row.power ? COST.power : COST.gas)) / 100);
const most = (rows) => Math.max(...rows.map((row) => yearly({ ...row, reach: null }, REACH.most)));
const money = (value) => (es ? `${number(value < 100 ? Math.round(value) : Math.round(value / 5) * 5)} €` : `$${number(value < 100 ? Math.round(value) : Math.round(value / 5) * 5)}`);
const tooFar = (row) => t(`It goes ${row.reach} miles on a charge`, `Hace ${row.reach} km por carga`);

export { COST, DAYS, REACH, yearly, most, money, tooFar };
