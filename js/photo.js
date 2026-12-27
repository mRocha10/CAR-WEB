// Where the page and the photos of a car are. Each one comes in four sizes: wide (1920 x 1104), tall (900 x 1080), card (960 x 640) and thumb (360 x 240).
import { base } from "./lang.js";

const carUrl = (car) => `${base}/subPages/cars/${car.page}.html`;
const photoOf = (car, size) => `/images/cars/${car.id.replace(".", "-")}-${size}.webp`;
const card = (car, { eager = false, sizes = "(max-width: 760px) 92vw, 640px", alt = car.name } = {}) => `<img src="${photoOf(car, "card")}" srcset="${photoOf(car, "thumb")} 360w, ${photoOf(car, "card")} 960w" sizes="${sizes}" width="960" height="640" alt="${alt}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
// The same cars without a background, on their own shadow, for lists, cards and tables. pose: "l" and "r" are the two sides from the front, so that two cars can face each other, and "s" is the side.
// Two sizes: 960 x 540 and, with -480, 480 x 270.
const cutOf = (car, pose = "l", small = false) => `/images/studio/${car.id.replace(".", "-")}-${pose}${small ? "-480" : ""}.webp`;
const cut = (car, { pose = "l", eager = false, sizes = "(max-width: 760px) 92vw, 410px", alt = car.name } = {}) => `<img class="cut" src="${cutOf(car, pose)}" srcset="${cutOf(car, pose, true)} 480w, ${cutOf(car, pose)} 960w" sizes="${sizes}" width="960" height="540" alt="${alt}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
// The pictures from the side are all taken from the same distance, so they are to scale: how much of its ground each one shows, in meters, and how high above its lower edge the ground is.
const SIDE = { wide: 6.05 / 0.97, floor: 0.06 * (6.05 / 0.97) * 0.5625 };
const thumb = (car, pose = "l") => `<img class="cut" src="${cutOf(car, pose, true)}" width="480" height="270" alt="" loading="lazy" decoding="async">`;

export { carUrl, photoOf, card, cutOf, cut, thumb, SIDE };
