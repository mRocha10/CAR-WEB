// The outline of a car in side view, from its real length and height (inches).
// The comparison page lays these outlines one on top of the other to show the difference in size.

// Landmarks run clockwise from the rear bumper to the front bumper.
// Each is [x along the length 0-1, y up the height 0-1, corner softness in inches, bulge of the edge that follows].
const SHAPES = {
    sedan: {
        body: [[0.01, 0.17, 4, 0], [0, 0.44, 5, 0.3], [0.014, 0.665, 5, 0.9], [0.135, 0.72, 12, 0.5], [0.3, 0.965, 20, 1.2], [0.42, 1, 30, 0.8], [0.53, 0.97, 18, 0.8], [0.695, 0.7, 12, 1.3], [0.925, 0.605, 13, 0.8], [0.982, 0.5, 7, 0.3], [1, 0.33, 7, 0], [0.988, 0.16, 5, 0]],
        axle: [0.19, 0.81], wheel: 13.4, clear: 6.2
    },
    hatch: {
        body: [[0.012, 0.17, 4, 0], [0, 0.42, 5, 0.2], [0.008, 0.63, 5, 0.5], [0.045, 0.73, 7, 0.6], [0.14, 0.955, 10, 1], [0.34, 1, 26, 0.7], [0.5, 0.965, 17, 0.8], [0.695, 0.69, 12, 1.2], [0.915, 0.595, 13, 0.8], [0.98, 0.49, 7, 0.3], [1, 0.32, 7, 0], [0.986, 0.16, 5, 0]],
        axle: [0.175, 0.805], wheel: 12.9, clear: 6
    },
    suv: {
        body: [[0.012, 0.21, 4, 0], [0, 0.42, 5, 0.2], [0.006, 0.63, 5, 0.4], [0.026, 0.73, 6, 0.7], [0.095, 0.965, 9, 0.9], [0.31, 1, 28, 0.6], [0.52, 0.97, 16, 0.7], [0.685, 0.71, 10, 1.1], [0.925, 0.645, 10, 0.5], [0.98, 0.545, 6, 0.2], [1, 0.36, 6, 0], [0.986, 0.2, 4, 0]],
        axle: [0.18, 0.81], wheel: 15, clear: 8.4
    },
    offroad: {
        body: [[0.012, 0.25, 2, 0], [0.004, 0.42, 2, 0], [0.006, 0.6, 2, 0], [0.012, 0.68, 2, 0], [0.034, 0.975, 5, 0.2], [0.3, 1, 20, 0.2], [0.575, 0.982, 6, 0.2], [0.65, 0.69, 5, 0.4], [0.955, 0.665, 6, 0.2], [0.978, 0.55, 3, 0], [1, 0.42, 3, 0], [0.99, 0.25, 2, 0]],
        axle: [0.18, 0.835], wheel: 16.4, clear: 10.4
    },
    pickup: {
        body: [[0.006, 0.27, 2, 0], [0, 0.42, 2, 0], [0.004, 0.655, 2, 0], [0.385, 0.665, 2, 0], [0.408, 0.955, 7, 0.4], [0.5, 1, 14, 0.3], [0.605, 0.972, 10, 0.4], [0.705, 0.7, 7, 0.7], [0.952, 0.66, 8, 0.3], [0.984, 0.56, 4, 0.1], [1, 0.39, 4, 0], [0.99, 0.25, 3, 0]],
        axle: [0.205, 0.82], wheel: 16.4, clear: 10.6
    },
    minivan: {
        body: [[0.012, 0.17, 4, 0], [0, 0.42, 5, 0.2], [0.006, 0.62, 5, 0.4], [0.02, 0.72, 6, 0.7], [0.07, 0.965, 9, 0.9], [0.3, 1, 30, 0.7], [0.545, 0.96, 22, 1.1], [0.765, 0.67, 14, 1.2], [0.935, 0.59, 12, 0.7], [0.982, 0.49, 7, 0.3], [1, 0.32, 7, 0], [0.988, 0.16, 5, 0]],
        axle: [0.18, 0.815], wheel: 13.8, clear: 6.6
    },
    sports: {
        body: [[0.018, 0.2, 4, 0], [0.002, 0.46, 5, 0.2], [0.01, 0.735, 5, 0.5], [0.12, 0.79, 16, 0.4], [0.34, 0.965, 26, 0.8], [0.45, 1, 22, 0.7], [0.54, 0.965, 18, 1], [0.735, 0.675, 18, 1.8], [0.905, 0.565, 16, 1.2], [0.98, 0.42, 7, 0.3], [1, 0.27, 5, 0], [0.985, 0.13, 4, 0]],
        axle: [0.185, 0.805], wheel: 13.4, clear: 4.6
    },
    coupe: {
        body: [[0.01, 0.18, 4, 0], [0, 0.45, 5, 0.2], [0.01, 0.7, 5, 0.4], [0.11, 0.74, 12, 0.5], [0.29, 0.96, 20, 0.9], [0.4, 1, 20, 0.7], [0.485, 0.965, 14, 0.7], [0.62, 0.72, 10, 1.1], [0.94, 0.655, 9, 0.5], [0.982, 0.53, 5, 0.2], [1, 0.32, 6, 0], [0.99, 0.15, 4, 0]],
        axle: [0.18, 0.81], wheel: 14.2, clear: 5.2
    },
    convertible: {
        body: [[0.012, 0.18, 4, 0], [0, 0.46, 5, 0.2], [0.014, 0.725, 6, 0.6], [0.13, 0.785, 12, 0.3], [0.25, 0.79, 9, 0], [0.4, 0.755, 9, 0], [0.54, 0.75, 3, 0], [0.655, 0.735, 8, 1.2], [0.915, 0.61, 14, 0.9], [0.98, 0.475, 7, 0.3], [1, 0.31, 6, 0], [0.988, 0.15, 4, 0]],
        axle: [0.18, 0.81], wheel: 13.3, clear: 5
    }
};

const round = (value) => Math.round(value * 10) / 10;

function resolve(shapeName, length, height) {
    const shape = SHAPES[shapeName] || SHAPES.sedan;
    return {
        body: shape.body.map((p) => [p[0] * length, p[1] * height, p[2], p[3]]),
        axle: shape.axle.map((x) => x * length),
        wheel: Math.min(shape.wheel, height * 0.24),
        clear: shape.clear
    };
}

// Outline with softened corners. Points are in car space (y up); output is SVG space (y down from the roof).
function outline(points, top) {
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
        const before = first ? null : points[index - 1];
        const after = last ? null : points[index + 1];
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

// The whole car as one line, tyres included, for laying one car over another.
function silhouettePath(car, top) {
    const y = (value) => round(top - value);
    const [rear, front] = car.axle;
    const reach = Math.sqrt(Math.max(0, car.wheel ** 2 - (car.clear - car.wheel) ** 2));
    const tyre = (x) => `L${round(x + reach)} ${y(car.clear)}A${round(car.wheel)} ${round(car.wheel)} 0 ${car.clear > car.wheel ? 1 : 0} 1 ${round(x - reach)} ${y(car.clear)}`;
    return `${outline(car.body, top)}${tyre(front)}${tyre(rear)}Z`;
}

export { resolve, silhouettePath };
