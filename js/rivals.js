// The cars or motorcycles someone would look at next: the same kind of body, a similar price and size, and preferably another badge.
import { es } from "./lang.js";

const BODY = ["compact", "hatchback", "sedan", "crossover", "suv", "pickup", "minivan", "sports", "muscle", "convertible"];
const FAMILY = { crossover: "tall", suv: "tall", sports: "fast", muscle: "fast", convertible: "fast", compact: "low", hatchback: "low", sedan: "low", minivan: "van", pickup: "truck" };

function distance(car, other) {
    const bodies = (entry) => entry.styles.filter((style) => BODY.includes(style));
    const same = bodies(car).some((style) => other.styles.includes(style));
    const near = bodies(car).some((style) => bodies(other).some((entry) => FAMILY[entry] === FAMILY[style]));
    let far = Math.abs(Math.log(other.price / car.price)) * 2;
    if (car.L && other.L) far += Math.abs(car.L - other.L) / 30;
    if (!same) far += near ? 0.7 : 2.5;
    if (car.brand === other.brand) far += 0.8;
    if (car.ev !== other.ev) far += 0.7;
    // A car that is not sold in the United States is a poor rival there, but not for readers in Spanish.
    if (!es && car.abroad !== other.abroad) far += 0.4;
    if ((car.cargo3 === null) !== (other.cargo3 === null)) far += 0.6;
    return far;
}
// Between motorcycles and between e-scooters: the same type, a similar price, power and weight.
const money = (ride) => (es && ride.eur) || ride.price;
function rideDistance(ride, other) {
    let far = Math.abs(Math.log(money(other) / money(ride))) * 1.6;
    if (ride.hp && other.hp) far += Math.abs(Math.log(other.hp / ride.hp)) * 1.4;
    if (ride.lbs && other.lbs) far += Math.abs(Math.log(other.lbs / ride.lbs)) * 1.5;
    if (ride.shape !== other.shape) far += other.styles.includes(ride.shape) || ride.styles.includes(other.shape) ? 0.5 : 1.6;
    if (ride.brand === other.brand) far += 0.6;
    if (ride.ev !== other.ev) far += 0.8;
    if (ride.licence !== other.licence) far += 0.5;
    return far;
}
const rivals = (car, cars, count = 3) => cars.filter((other) => other.id !== car.id && other.kind === car.kind && other.price && car.price).map((other) => [car.kind ? rideDistance(car, other) : distance(car, other), other]).sort((a, b) => a[0] - b[0]).slice(0, count).map(([, other]) => other);

export { rivals };
