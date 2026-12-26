// Where everything stands in the room with all the cars of a brand, and where it is looked at from. js/room.js draws with it, and the pictures of the cars were taken with it: if a number here changes, they have to be taken again.
// Everything is in meters. In the room x goes to the right, y into it and z up, and the camera walks along the middle, always at the same height. So every car on the same side is seen from the same places, one after another, and a few pictures are enough.
export const SIDE = 4.5; // from the middle of the room to the middle of a car
export const STEP = 3.7; // from one car to the next, which is on the other side
export const EYE = 1.7;
export const HEAD = (60 * Math.PI) / 180; // how much a car looks into the aisle: 0 would be straight at the door
export const STOP = 9; // how far before a car the camera stops
const PACE = (6 * Math.PI) / 180; // how much the angle changes from one picture to the next
export const BEST = 3; // the picture taken from where the camera stops
export const SHOTS = 8;

const middle = Math.atan(SIDE / STOP);
// How far the camera is from the car, along the room, in each picture. The first is the farthest.
export const FAR = Array.from({ length: SHOTS }, (_, shot) => SIDE / Math.tan(middle + (shot - BEST) * PACE));

// From the room to the car: x to its nose, y to its left. side: -1 on the left, 1 on the right.
export function inCar(side, x, y) {
    const [nx, ny] = [-side * Math.sin(HEAD), -Math.cos(HEAD)];
    return [x * nx + y * ny, -x * ny + y * nx];
}
export function inRoom(side, x, y) {
    const [nx, ny] = [-side * Math.sin(HEAD), -Math.cos(HEAD)];
    return [x * nx - y * ny, x * ny + y * nx];
}
const minus = (a, b) => a.map((value, axis) => value - b[axis]);
const dot = (a, b) => a.reduce((sum, value, axis) => sum + value * b[axis], 0);
const unit = (a) => { const long = Math.hypot(...a); return a.map((value) => value / long); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// The room there has to be around the car for its shadow.
const AROUND = 0.45;
// A picture: from where, looking at what, and how much it takes in, for a car of this length, width and height. Everything in the axes of the car.
export function shot(index, side, [long, wide, high]) {
    const eye = [...inCar(side, -side * SIDE, -FAR[index]), EYE];
    const corners = [];
    for (const x of [-1, 1]) for (const y of [-1, 1]) corners.push([x * long / 2, y * wide / 2, high], [x * (long / 2 + AROUND), y * (wide / 2 + AROUND), 0]);
    let target = [0, 0, high / 2];
    for (let turn = 0; ; turn += 1) {
        const ahead = unit(minus(target, eye));
        const right = unit(cross(ahead, [0, 0, 1]));
        const up = cross(right, ahead);
        const seen = corners.map((corner) => { const way = minus(corner, eye); const deep = dot(way, ahead); return [dot(way, right) / deep, dot(way, up) / deep]; });
        const ends = [0, 1].map((axis) => { const all = seen.map((point) => point[axis]); return [Math.min(...all), Math.max(...all)]; });
        const [x, y] = ends.map(([low, top]) => (low + top) / 2);
        // The camera turns until the car is in the middle. A little air on every side.
        if (turn === 6) return { eye, target, ahead, right, up, half: ends.map(([low, top]) => ((top - low) / 2) * 1.035) };
        const far = Math.hypot(...minus(target, eye));
        target = eye.map((value, axis) => value + (ahead[axis] + right[axis] * x + up[axis] * y) * far);
    }
}
