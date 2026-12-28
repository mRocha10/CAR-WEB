// Vehicles with no 3D model to be had: their own photo, without its background, on the same platform as the rest.
// It is a photo, not a model: nobody knows how the other side looks. So it stands still and it is never bent: it goes on the platform just as it was taken.
// The platform is seen from the side the photographer stood on, and the photo is put with its wheels where the wheels of a vehicle of its size would be.
// Everything is measured in lengths of the vehicle, as in js/plinth.js, and relief() answers to the same names as viewer() in js/turntable.js, so both can share a page.
import { plinth } from "./plinth.js";
import { calm } from "./flow.js";

// How far the eye that sees the platform stands, and between which heights, in radians: about the same for all, whatever the photo did.
const [NEAR, FAR] = [1.9, 3];
const [LOW, HIGH] = [0.07, 0.2];
// Two points of the ground, more or less under the wheels.
const WHEELS = [[-0.33, 0, 0], [0.33, 0, 0]];

const less = (a, b) => a.map((value, axis) => value - b[axis]);
const dot = (a, b) => a.reduce((sum, value, axis) => sum + value * b[axis], 0);
const long = (a) => Math.hypot(...a);
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
// Where the wheels fall in what an eye sees: the point between them, and from one to the other. As far to the right and up as it is ahead.
function wheels(eye, target) {
    const way = less(target, eye);
    const ahead = way.map((value) => value / long(way));
    const flat = Math.hypot(ahead[0], ahead[1]) || 1e-6;
    const right = [ahead[1] / flat, -ahead[0] / flat, 0];
    const up = [right[1] * ahead[2], -right[0] * ahead[2], right[0] * ahead[1] - right[1] * ahead[0]];
    const [a, b] = WHEELS.map((point) => { const to = less(point, eye); return [dot(to, right) / dot(to, ahead), dot(to, up) / dot(to, ahead)]; });
    return { middle: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], way: less(b, a) };
}

// half: of the lens.
function relief(model, frame, { half, onLoad = () => {} }) {
    const own = model.relief;
    const [left, right, bottom, top] = own.box; // the edges of the photo, as its photographer saw them
    const floor = plinth(frame, model);
    const photo = new Image();
    Object.assign(photo, { className: "turn__relief", alt: "", decoding: "async" });
    if (own.light) photo.style.filter = `brightness(${own.light})`;
    photo.style.width = "0";
    frame.append(photo);
    // Where the photo was taken from, with the origin on the ground, and where the platform is seen from.
    const aim = [0, 0, own.aim ?? model.high / 2]; // what the photographer was looking at
    const taken = own.feet ? { middle: [(own.feet[0] + own.feet[2]) / 2, (own.feet[1] + own.feet[3]) / 2], way: [own.feet[2] - own.feet[0], own.feet[3] - own.feet[1]] } : wheels(own.eye, aim); // where the wheels are in the photo
    const away = less(own.eye, aim);
    const [side, rise, distance] = [Math.atan2(away[1], away[0]), clamp(Math.asin(away[2] / long(away)), LOW, HIGH), clamp(long(away), NEAR, FAR)];
    const stood = [Math.cos(side) * Math.cos(rise), Math.sin(side) * Math.cos(rise), Math.sin(rise)].map((value) => value * distance);
    // As big as something that far away looks. A photo taken from very close makes what is in front huge: that one goes a little smaller, so it takes the room its vehicle would.
    const [across, along] = [Math.abs(Math.sin(side)), Math.abs(Math.cos(side))];
    const room = (across + along * model.wide) * (model.high + (along + across * model.wide) * 0.15);
    const taking = (right - left) * (top - bottom) * long(away) ** 2;
    const size = (long(away) / distance) * Math.min(1, Math.sqrt(room / taking));
    let over = false;
    let last = null;
    let waited = null; // the same photo, by itself, which was there before the platform

    // It goes to its place while the platform comes into view, and the two photos move as one, so nobody sees two. Everything in points of the screen, from the middle of the first one.
    function land() {
        const old = waited;
        waited = null;
        if (over || !last || !own.cut || calm.matches || !old?.naturalWidth) return;
        const [from, box] = [old, frame].map((node) => node.getBoundingClientRect());
        const wide = Math.min(from.width, (from.height * old.naturalWidth) / old.naturalHeight); // of the picture itself: it leaves a margin at the sides, or above and below
        const [width, height] = [photo.offsetWidth, photo.offsetHeight];
        if (!wide || !width) return;
        const scale = from.width / old.offsetWidth;
        const part = (own.cut[2] * wide) / width;
        const middle = new DOMMatrix([1, 0, 0, 1, from.x + from.width / 2 - box.x, from.y + from.height / 2 - box.y]);
        const start = middle.multiply(new DOMMatrix([part, 0, 0, part, own.cut[0] * wide - (width * part) / 2, own.cut[1] * wide - (height * part) / 2]));
        const end = new DOMMatrix(photo.style.transform);
        const goes = middle.inverse().multiply(end).multiply(start.inverse()).multiply(middle); // what the first one does to end where the second does
        const time = { duration: 1000, easing: "cubic-bezier(.23, 1, .32, 1)" };
        old.animate([{ transform: `scale(${scale})` }, { transform: `${goes} scale(${scale})` }], time);
        photo.animate([{ transform: `${start}` }, { transform: `${end}` }], time);
    }

    function draw(eye, target, lens) {
        const seen = wheels([eye[0], eye[1], eye[2] + model.high / 2], [target[0], target[1], target[2] + model.high / 2]);
        const unit = frame.clientHeight / (2 * lens);
        // Both wheels on the ground: seen from another height, the line between them has another slope.
        const lean = ((seen.way[1] - size * taken.way[1]) * taken.way[0]) / (taken.way[0] ** 2 + 0.003);
        const x = seen.middle[0] + size * (left - taken.middle[0]);
        const y = seen.middle[1] + size * (top - taken.middle[1]) + lean * (left - taken.middle[0]);
        Object.assign(photo.style, {
            width: `${(right - left) * size * unit}px`, height: `${(top - bottom) * size * unit}px`,
            transform: `matrix(1, ${-lean / size}, 0, 1, ${frame.clientWidth / 2 + x * unit}, ${frame.clientHeight / 2 - y * unit})`
        });
    }
    // turn and target are where the others are seen from and what they look at. This one only comes closer: the eye stays where it is and looks at that point of the picture.
    function place({ turn, far, target }) {
        last = { turn, far, target };
        const aside = target[1] * Math.cos(turn) - target[0] * Math.sin(turn);
        const spot = [-Math.sin(side) * aside, Math.cos(side) * aside, target[2]];
        const lens = (half * far) / distance;
        if (frame.classList.contains("is-lit")) floor.draw(stood, spot, lens);
        draw(stood, spot, lens);
    }
    const nothing = () => {};
    const it = {
        model, frame, away: false, place, above: () => rise, relief: true,
        after(old) { waited = old; requestAnimationFrame(land); }, // old: the photo that was in its place. By the next frame this one has its size
        lit: () => floor.built().then((can) => { if (can && !over) { frame.classList.add("is-lit"); if (last) place(last); } }),
        async start() {
            onLoad(0.15);
            photo.src = `/images/relief/${model.id.replace(".", "-")}${frame.clientWidth * (window.devicePixelRatio || 1) < 900 ? "-small" : ""}.webp`;
            await photo.decode();
            if (over) return;
            onLoad(0.8);
            await it.lit();
        },
        quiet: async () => {}, pose: async () => false, read: async () => null, mesh: async () => null,
        stand: nothing, hold: nothing, shine: nothing, touched: nothing, wake: nothing, plain: nothing, dress: nothing, bare: nothing, hush: nothing,
        gone() { over = true; floor.gone(); }
    };
    return it;
}

export { relief };
