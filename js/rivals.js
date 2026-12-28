// The cars or motorcycles someone would look at next: the same kind of body, a similar price and size, and preferably another badge.
import { es, worth } from "./lang.js";

const BODY = ["compact", "hatchback", "sedan", "crossover", "suv", "pickup", "minivan", "sports", "muscle", "convertible"];
const FAMILY = { crossover: "tall", suv: "tall", sports: "fast", muscle: "fast", convertible: "fast", compact: "low", hatchback: "low", sedan: "low", minivan: "van", pickup: "truck" };

function distance(car, other) {
    const bodies = (entry) => entry.styles.filter((style) => BODY.includes(style));
    const same = bodies(car).some((style) => other.styles.includes(style));
    const near = bodies(car).some((style) => bodies(other).some((entry) => FAMILY[entry] === FAMILY[style]));
    let far = Math.abs(Math.log(worth(other) / worth(car))) * 2;
    if (car.L && other.L) far += Math.abs(car.L - other.L) / 30;
    if (!same) far += near ? 0.7 : 2.5;
    if (car.brand === other.brand) far += 0.8;
    if (car.ev !== other.ev) far += 0.7;
    // A car you cannot buy where the page is read is a poor rival for one you can.
    if (es ? Boolean(car.eur) !== Boolean(other.eur) : car.abroad !== other.abroad) far += es ? 0.7 : 0.4;
    if ((car.cargo3 === null) !== (other.cargo3 === null)) far += 0.6;
    return far;
}
// Between motorcycles and between e-scooters: the same type, a similar price, power and weight.
function rideDistance(ride, other) {
    let far = Math.abs(Math.log(worth(other) / worth(ride))) * 1.6;
    if (ride.hp && other.hp) far += Math.abs(Math.log(other.hp / ride.hp)) * 1.4;
    if (ride.lbs && other.lbs) far += Math.abs(Math.log(other.lbs / ride.lbs)) * 1.5;
    if (ride.shape !== other.shape) far += other.styles.includes(ride.shape) || ride.styles.includes(other.shape) ? 0.5 : 1.6;
    if (ride.brand === other.brand) far += 0.6;
    if (ride.ev !== other.ev) far += 0.8;
    if (ride.licence !== other.licence) far += 0.5;
    return far;
}
// Between the ones no longer made there is no price: the same years, the same kind and an engine of the same size.
function eraDistance(ride, other) {
    let far = Math.abs(ride.years[0] - other.years[0]) / 6;
    if (ride.cc && other.cc) far += Math.abs(Math.log(other.cc / ride.cc)) * 1.6;
    if (ride.shape !== other.shape) far += 1.2;
    if (ride.brand === other.brand) far += 0.8;
    return far;
}
const rivals = (car, cars, count = 3) => cars.filter((other) => other.id !== car.id && other.kind === car.kind && (car.years ? other.years : !other.years && other.price && car.price)).map((other) => [car.years ? eraDistance(car, other) : car.kind ? rideDistance(car, other) : distance(car, other), other]).sort((a, b) => a[0] - b[0]).slice(0, count).map(([, other]) => other);

export { rivals };
