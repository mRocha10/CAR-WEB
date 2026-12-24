// Draws a car in side view from its real length and height (inches).
// Used by the build (static drawings) and by the browser (live comparison), so both match.
// Every shape has the same landmarks, which is what lets one car morph into another.

// Landmarks run clockwise from the rear bumper to the front bumper.
// Each is [x along the length 0-1, y up the height 0-1, corner softness in inches, bulge of the edge that follows].
const SHAPES = {
    sedan: {
        body: [[0.01, 0.17, 4, 0], [0, 0.44, 5, 0.3], [0.014, 0.665, 5, 0.9], [0.135, 0.72, 12, 0.5], [0.3, 0.965, 20, 1.2], [0.42, 1, 30, 0.8], [0.53, 0.97, 18, 0.8], [0.695, 0.7, 12, 1.3], [0.925, 0.605, 13, 0.8], [0.982, 0.5, 7, 0.3], [1, 0.33, 7, 0], [0.988, 0.16, 5, 0]],
        glass: [[0.215, 0.715], [0.33, 0.915], [0.515, 0.925], [0.648, 0.712]], pillar: 0.45, doors: [0.28, 0.455, 0.645],
        axle: [0.19, 0.81], wheel: 13.4, clear: 6.2, line: 0.62
    },
    hatch: {
        body: [[0.012, 0.17, 4, 0], [0, 0.42, 5, 0.2], [0.008, 0.63, 5, 0.5], [0.045, 0.73, 7, 0.6], [0.14, 0.955, 10, 1], [0.34, 1, 26, 0.7], [0.5, 0.965, 17, 0.8], [0.695, 0.69, 12, 1.2], [0.915, 0.595, 13, 0.8], [0.98, 0.49, 7, 0.3], [1, 0.32, 7, 0], [0.986, 0.16, 5, 0]],
        glass: [[0.125, 0.7], [0.185, 0.905], [0.488, 0.92], [0.645, 0.695]], pillar: 0.4, doors: [0.235, 0.41, 0.625],
        axle: [0.175, 0.805], wheel: 12.9, clear: 6, line: 0.61
    },
    suv: {
        body: [[0.012, 0.21, 4, 0], [0, 0.42, 5, 0.2], [0.006, 0.63, 5, 0.4], [0.026, 0.73, 6, 0.7], [0.095, 0.965, 9, 0.9], [0.31, 1, 28, 0.6], [0.52, 0.97, 16, 0.7], [0.685, 0.71, 10, 1.1], [0.925, 0.645, 10, 0.5], [0.98, 0.545, 6, 0.2], [1, 0.36, 6, 0], [0.986, 0.2, 4, 0]],
        glass: [[0.082, 0.71], [0.132, 0.915], [0.51, 0.925], [0.645, 0.71]], pillar: 0.4, doors: [0.225, 0.41, 0.63],
        axle: [0.18, 0.81], wheel: 15, clear: 8.4, line: 0.62
    },
    offroad: {
        body: [[0.012, 0.25, 2, 0], [0.004, 0.42, 2, 0], [0.006, 0.6, 2, 0], [0.012, 0.68, 2, 0], [0.034, 0.975, 5, 0.2], [0.3, 1, 20, 0.2], [0.575, 0.982, 6, 0.2], [0.65, 0.69, 5, 0.4], [0.955, 0.665, 6, 0.2], [0.978, 0.55, 3, 0], [1, 0.42, 3, 0], [0.99, 0.25, 2, 0]],
        glass: [[0.06, 0.695], [0.076, 0.92], [0.562, 0.93], [0.618, 0.695]], pillar: 0.37, doors: [0.23, 0.42, 0.625],
        axle: [0.18, 0.835], wheel: 16.4, clear: 10.4, line: 0.61
    },
    pickup: {
        body: [[0.006, 0.27, 2, 0], [0, 0.42, 2, 0], [0.004, 0.655, 2, 0], [0.385, 0.665, 2, 0], [0.408, 0.955, 7, 0.4], [0.5, 1, 14, 0.3], [0.605, 0.972, 10, 0.4], [0.705, 0.7, 7, 0.7], [0.952, 0.66, 8, 0.3], [0.984, 0.56, 4, 0.1], [1, 0.39, 4, 0], [0.99, 0.25, 3, 0]],
        glass: [[0.418, 0.705], [0.434, 0.915], [0.596, 0.925], [0.675, 0.705]], pillar: 0.53, doors: [0.403, 0.54, 0.685],
        axle: [0.205, 0.82], wheel: 16.4, clear: 10.6, line: 0.61
    },
    minivan: {
        body: [[0.012, 0.17, 4, 0], [0, 0.42, 5, 0.2], [0.006, 0.62, 5, 0.4], [0.02, 0.72, 6, 0.7], [0.07, 0.965, 9, 0.9], [0.3, 1, 30, 0.7], [0.545, 0.96, 22, 1.1], [0.765, 0.67, 14, 1.2], [0.935, 0.59, 12, 0.7], [0.982, 0.49, 7, 0.3], [1, 0.32, 7, 0], [0.988, 0.16, 5, 0]],
        glass: [[0.068, 0.665], [0.108, 0.912], [0.538, 0.915], [0.715, 0.67]], pillar: 0.43, doors: [0.24, 0.44, 0.665],
        axle: [0.18, 0.815], wheel: 13.8, clear: 6.6, line: 0.57
    },
    sports: {
        body: [[0.018, 0.2, 4, 0], [0.002, 0.46, 5, 0.2], [0.01, 0.735, 5, 0.5], [0.12, 0.79, 16, 0.4], [0.34, 0.965, 26, 0.8], [0.45, 1, 22, 0.7], [0.54, 0.965, 18, 1], [0.735, 0.675, 18, 1.8], [0.905, 0.565, 16, 1.2], [0.98, 0.42, 7, 0.3], [1, 0.27, 5, 0], [0.985, 0.13, 4, 0]],
        glass: [[0.29, 0.785], [0.385, 0.905], [0.528, 0.915], [0.68, 0.695]], pillar: 0.36, doors: [0.365, 0.365, 0.67],
        axle: [0.185, 0.805], wheel: 13.4, clear: 4.6, line: 0.6
    },
    coupe: {
        body: [[0.01, 0.18, 4, 0], [0, 0.45, 5, 0.2], [0.01, 0.7, 5, 0.4], [0.11, 0.74, 12, 0.5], [0.29, 0.96, 20, 0.9], [0.4, 1, 20, 0.7], [0.485, 0.965, 14, 0.7], [0.62, 0.72, 10, 1.1], [0.94, 0.655, 9, 0.5], [0.982, 0.53, 5, 0.2], [1, 0.32, 6, 0], [0.99, 0.15, 4, 0]],
        glass: [[0.228, 0.735], [0.322, 0.91], [0.472, 0.92], [0.578, 0.725]], pillar: 0.31, doors: [0.325, 0.325, 0.605],
        axle: [0.18, 0.81], wheel: 14.2, clear: 5.2, line: 0.64
    },
    convertible: {
        body: [[0.012, 0.18, 4, 0], [0, 0.46, 5, 0.2], [0.014, 0.725, 6, 0.6], [0.13, 0.785, 12, 0.3], [0.25, 0.79, 9, 0], [0.4, 0.755, 9, 0], [0.54, 0.75, 3, 0], [0.655, 0.735, 8, 1.2], [0.915, 0.61, 14, 0.9], [0.98, 0.475, 7, 0.3], [1, 0.31, 6, 0], [0.988, 0.15, 4, 0]],
        glass: [[0.612, 0.75], [0.488, 0.985], [0.5, 1], [0.652, 0.742]], pillar: 0, doors: [0.375, 0.375, 0.62], open: true,
        axle: [0.18, 0.81], wheel: 13.3, clear: 5, line: 0.63
    }
};

const COLOURS = {
    yellow: { body: "#ffcc00", shade: "#e0ad00", glass: "#1b2023", line: "#a87f00", lamp: "#fff" },
    ink: { body: "#15191c", shade: "#050607", glass: "#5d686e", line: "#465056", lamp: "#e9eef0" },
    steel: { body: "#9fabb1", shade: "#84929a", glass: "#1b2023", line: "#66747b", lamp: "#fff" },
    white: { body: "#ffffff", shade: "#dfe4e6", glass: "#1b2023", line: "#a5b0b5", lamp: "#c4ced2" }
};

const round = (value) => Math.round(value * 10) / 10;

function resolve(shapeName, length, height) {
    const shape = SHAPES[shapeName] || SHAPES.sedan;
    const place = ([x, y]) => [x * length, y * height];
    return {
        length,
        height,
        body: shape.body.map((p) => [p[0] * length, p[1] * height, p[2], p[3]]),
        glass: shape.glass.map(place),
        pillar: shape.pillar * length,
        doors: shape.doors.map((x) => x * length),
        axle: shape.axle.map((x) => x * length),
        wheel: Math.min(shape.wheel, height * 0.24),
        clear: shape.clear,
        line: shape.line * height,
        open: shape.open ? 1 : 0
    };
}

// Blend two resolved cars; t runs 0 to 1.
function blend(a, b, t) {
    const mix = (x, y) => x + (y - x) * t;
    const list = (p, q) => p.map((v, i) => (Array.isArray(v) ? list(v, q[i]) : mix(v, q[i])));
    return {
        length: mix(a.length, b.length), height: mix(a.height, b.height),
        body: list(a.body, b.body), glass: list(a.glass, b.glass), pillar: mix(a.pillar, b.pillar),
        doors: list(a.doors, b.doors), axle: list(a.axle, b.axle), wheel: mix(a.wheel, b.wheel),
        clear: mix(a.clear, b.clear), line: mix(a.line, b.line), open: mix(a.open, b.open)
    };
}

// Outline with softened corners. Points are in car space (y up); output is SVG space (y down from the roof).
function outline(points, top, closed) {
    const count = points.length;
    const parts = [];
    const toward = (from, to, distance) => {
        const dx = to[0] - from[0];
        const dy = to[1] - from[1];
        const size = Math.hypot(dx, dy) || 1;
        const step = Math.min(distance, size * 0.48);
        return [from[0] + (dx / size) * step, from[1] + (dy / size) * step];
    };
    const at = ([x, y]) => `${round(x)} ${round(top - y)}`;

    points.forEach((point, index) => {
        const first = index === 0;
        const last = index === count - 1;
        const before = first ? (closed ? points[count - 1] : null) : points[index - 1];
        const after = last ? (closed ? points[0] : null) : points[index + 1];
        const entry = before ? toward(point, before, point[2] || 0) : point;
        const exit = after ? toward(point, after, point[2] || 0) : point;

        if (first) {
            parts.push(`M${at(entry)}`);
        } else {
            const previous = points[index - 1];
            const start = toward(previous, point, previous[2] || 0);
            const dx = entry[0] - start[0];
            const dy = entry[1] - start[1];
            const size = Math.hypot(dx, dy) || 1;
            // Short edges take less bulge, or two soft corners would leave a bump between them.
            const bulge = Math.min((previous[3] || 0) * 0.5, size * 0.04);
            parts.push(`Q${at([(start[0] + entry[0]) / 2 - (dy / size) * bulge, (start[1] + entry[1]) / 2 + (dx / size) * bulge])} ${at(entry)}`);
        }
        parts.push(`Q${at(point)} ${at(exit)}`);
    });
    return parts.join("");
}

function wheel(x, y, radius, turn) {
    const spokes = [0, 72, 144, 216, 288]
        .map((angle) => `<path d="M-1.5 ${round(-radius * 0.16)}L-2.2 ${round(-radius * 0.6)}L2.2 ${round(-radius * 0.6)}L1.5 ${round(-radius * 0.16)}Z" transform="rotate(${angle})"/>`)
        .join("");
    return `<g transform="translate(${round(x)} ${round(y)})"><circle r="${round(radius)}" fill="#0c0e10"/><circle r="${round(radius * 0.7)}" fill="#c9d0d3"/><circle r="${round(radius * 0.61)}" fill="#2b3135"/><g class="car-wheel" fill="#e6eaec"${turn ? ` transform="rotate(${round(turn)})"` : ""}>${spokes}<circle r="${round(radius * 0.19)}"/></g></g>`;
}

// The body line with its wheel arches cut in.
function outlinePath(car, top) {
    const y = (value) => round(top - value);
    const [rear, front] = car.axle;
    const arch = car.wheel + 2.2;
    // Where the wheel arch meets the sill.
    const reach = Math.sqrt(Math.max(0, arch * arch - (car.clear - car.wheel) ** 2));
    const cut = (x) => `L${round(x + reach)} ${y(car.clear)}A${round(arch)} ${round(arch)} 0 0 0 ${round(x - reach)} ${y(car.clear)}`;
    return `${outline(car.body, top, false)}${cut(front)}${cut(rear)}Z`;
}

// The whole car as one line, tyres included, for laying one car over another.
function silhouettePath(car, top) {
    const y = (value) => round(top - value);
    const [rear, front] = car.axle;
    const reach = Math.sqrt(Math.max(0, car.wheel ** 2 - (car.clear - car.wheel) ** 2));
    const tyre = (x) => `L${round(x + reach)} ${y(car.clear)}A${round(car.wheel)} ${round(car.wheel)} 0 ${car.clear > car.wheel ? 1 : 0} 1 ${round(x - reach)} ${y(car.clear)}`;
    return `${outline(car.body, top, false)}${tyre(front)}${tyre(rear)}Z`;
}

// Inner SVG of a resolved car. `top` is the y of the roof line datum, so cars can share one ground line.
function paint(car, options = {}) {
    const colour = COLOURS[options.colour] || COLOURS.yellow;
    const top = options.top === undefined ? car.height : options.top;
    const y = (value) => round(top - value);
    const [rear, front] = car.axle;
    const arch = car.wheel + 2.2;
    const axleY = car.wheel;
    const bodyPath = outlinePath(car, top);
    const glass = car.glass.map((p, i) => [p[0], p[1], [2.5, 5, 5, 2.5][i], 0.3]);
    const glassPath = `${outline(glass, top, true)}Z`;
    const roofline = car.glass[1][1];
    const sill = car.clear + 4;
    const door = (x) => `M${round(x)} ${y(car.line + 1)}L${round(x)} ${y(sill + 2)}`;
    const doors = car.doors.filter((x, i, all) => i === 0 || Math.abs(x - all[i - 1]) > 3);
    const [tailTop, lampLow, lampHigh] = [car.body[2], car.body[9], car.body[8]];
    const closed = 1 - car.open;

    return `<path d="${bodyPath}" fill="${colour.body}"/>`
        + `<path d="M${round(front - arch - 1)} ${y(car.clear)}L${round(front - arch - 1)} ${y(car.clear + 3.4)}L${round(rear + arch + 1)} ${y(car.clear + 3.4)}L${round(rear + arch + 1)} ${y(car.clear)}Z" fill="${colour.shade}"/>`
        + `<path d="${glassPath}" fill="${colour.glass}"${car.open > 0.5 ? ' fill-opacity=".55"' : ""}/>`
        + (closed > 0.5 ? `<path d="M${round(car.pillar)} ${y(roofline + 3)}L${round(car.pillar - 1)} ${y(car.line + 2)}" stroke="${colour.body}" stroke-width="2.6"/>` : "")
        + `<path d="${doors.map(door).join("")}" stroke="${colour.line}" stroke-width=".7" fill="none"/>`
        + `<path d="M${round(car.doors[1] + 5)} ${y(car.line - 1.5)}h6" stroke="${colour.line}" stroke-width="1.4" stroke-linecap="round"/>`
        + `<path d="M${round(tailTop[0] + 0.8)} ${y(tailTop[1] - 2.2)}l7.4 .5l-1.6 3.6l-6.4 .3Z" fill="#e2372b"/>`
        + `<path d="M${round(lampLow[0] - 0.4)} ${y(lampLow[1] - 1)}L${round(lampLow[0] - 5)} ${y(lampLow[1] + (lampHigh[1] - lampLow[1]) * 0.42)}L${round(lampLow[0] - 12)} ${y(lampLow[1] + (lampHigh[1] - lampLow[1]) * 0.55)}L${round(lampLow[0] - 9.5)} ${y(lampLow[1] - 1.4)}Z" fill="${colour.lamp}"/>`
        + wheel(rear, top - axleY, car.wheel, options.turn)
        + wheel(front, top - axleY, car.wheel, options.turn);
}

// A complete standalone drawing, tight to the car.
function carSvg(shapeName, length, height, options = {}) {
    const car = resolve(shapeName, length, height);
    const label = options.label ? ` role="img" aria-label="${options.label}"` : ' aria-hidden="true"';
    return `<svg class="car" viewBox="0 0 ${round(length)} ${round(height + 0.6)}" width="${round(length)}" height="${round(height + 0.6)}"${label}>${paint(car, options)}</svg>`;
}

export { SHAPES, COLOURS, resolve, blend, paint, silhouettePath, carSvg };
