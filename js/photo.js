// Where the page and the photos of a car are. Each one comes in four sizes: wide (1920 x 1104), tall (900 x 1080), card (960 x 640) and thumb (360 x 240).
import { base } from "./lang.js";

const carUrl = (car) => `${base}/subPages/cars/${car.page}.html`;
const photoOf = (car, size) => `/images/cars/${car.id.replace(".", "-")}-${size}.webp`;
const card = (car, { eager = false, sizes = "(max-width: 760px) 92vw, 640px", alt = car.name } = {}) => `<img src="${photoOf(car, "card")}" srcset="${photoOf(car, "thumb")} 360w, ${photoOf(car, "card")} 960w" sizes="${sizes}" width="960" height="640" alt="${alt}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
const thumb = (car) => `<img src="${photoOf(car, "thumb")}" width="360" height="240" alt="" loading="lazy" decoding="async">`;

export { carUrl, photoOf, card, thumb };
