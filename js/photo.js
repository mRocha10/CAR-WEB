// Where the page and the photos of a car are. Each one comes in four sizes: wide (1920 x 1104), tall (900 x 1080), card (960 x 640) and thumb (360 x 240).
import { at } from "./paths.js";

// Motorcycles and e-scooters have a kind; cars do not. js/live.js knows a vehicle by its page alone.
const HOME = { bike: "motorcycles", scooter: "e-scooters" };
const carUrl = (car) => at(`/${HOME[car.kind] || "cars"}/${car.page}/`);
const photoOf = (car, size) => `/images/${car.kind ? "rides" : "cars"}/${car.id.replace(".", "-")}-${size}.webp`;
// The photos of motorcycles are a little smaller: 900 x 600 and 330 x 220.
const card = (car, { eager = false, sizes = "(max-width: 760px) 92vw, 640px", alt = car.name } = {}) => `<img src="${photoOf(car, "card")}" srcset="${photoOf(car, "thumb")} ${car.kind ? 330 : 360}w, ${photoOf(car, "card")} ${car.kind ? 900 : 960}w" sizes="${sizes}" width="${car.kind ? 900 : 960}" height="${car.kind ? 600 : 640}" alt="${alt}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
// Some have no picture without its background: their photo takes the place.
const whole = (car) => !car.kind || car.cut;
// The same cars without a background, on their own shadow, for lists, cards and tables. pose: "l" and "r" are the two sides from the front, so that two cars can face each other, and "s" is the side.
// Two sizes: 960 x 540 and, with -480, 480 x 270.
const cutOf = (car, pose = "l", small = false) => `/images/studio/${car.id.replace(".", "-")}-${pose}${small ? "-480" : ""}.webp`;
const cut = (car, { pose = "l", eager = false, sizes = "(max-width: 760px) 92vw, 410px", alt = car.name } = {}) => (!whole(car) ? card(car, { eager, sizes, alt }).replace("<img ", `<img class="shot" `) : `<img class="cut" src="${cutOf(car, pose)}" srcset="${cutOf(car, pose, true)} 480w, ${cutOf(car, pose)} 960w" sizes="${sizes}" width="960" height="540" alt="${alt}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`);
// The pictures from the side are all taken from the same distance, so they are to scale: how much of its ground each one shows, in meters, and how high above its lower edge the ground is. Motorcycles and scooters are taken from closer.
const across = (meters) => ({ wide: meters / 0.97, floor: 0.06 * (meters / 0.97) * 0.5625 });
const SIDE = { car: across(6.05), bike: across(2.75), scooter: across(2.75) };
// What is in its place in the comparator until its platform comes: a motorcycle goes without its street, facing the way it will on the platform (face).
const seated = (car, { sizes, alt } = {}) => (car.face ? cut(car, { pose: car.face, eager: true, sizes, alt }).replace('class="cut"', 'class="alone"') : card(car, { eager: true, sizes, alt }));
// plain: its photo even if it has the other, to go along with others that do not.
const thumb = (car, pose = "l", plain = false) => (plain || !whole(car) ? `<img class="shot" src="${photoOf(car, "thumb")}" width="360" height="240" alt="" loading="lazy" decoding="async">` : `<img class="cut" src="${cutOf(car, pose, true)}" width="480" height="270" alt="" loading="lazy" decoding="async">`);
// Two that face each other: both without their background, or both in their photos.
const faces = (pair) => pair.map((car, index) => thumb(car, index ? "r" : "l", !pair.every(whole))).join("");

export { whole, faces, carUrl, photoOf, card, seated, cutOf, cut, thumb, SIDE };
