// A row of cars that share one scale. Changing a car reshapes it in place instead of swapping a picture.
import { resolve, blend, paint } from "./profile.js";
import { headline, colours } from "./specs.js";
import { slot, facts, inches } from "./slot.js";

const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const ease = (t) => 1 - (1 - t) ** 4;
const longest = (cars) => Math.max(...cars.map((car) => car.L || 0), 1);

function createStage(root, { removable = false } = {}) {
    let cars = [];
    let frame = 0;

    // Rebuilds the row. Used when the number of cars changes.
    function render(next) {
        cancelAnimationFrame(frame);
        cars = next;
        const result = headline(cars);
        const paints = colours(result.index, cars.length);
        root.style.setProperty("--cars", Math.max(2, cars.length));
        root.innerHTML = cars.map((car, index) => slot(car, longest(cars), paints[index], result.facts[index], removable && cars.length > 1)).join("");
    }

    // Swaps one or more cars, with the same number on the road.
    function change(next) {
        if (next.length !== cars.length || cars.some((car) => !car.L) || next.some((car) => !car.L)) {
            render(next);
            return;
        }
        const before = cars.map((car) => resolve(car.shape, car.L, car.H));
        const after = next.map((car) => resolve(car.shape, car.L, car.H));
        const [maxBefore, maxAfter] = [longest(cars), longest(next)];
        const result = headline(next);
        const paints = colours(result.index, next.length);
        const moved = next.map((car, index) => car.id !== cars[index].id);
        const slots = [...root.children];
        root.classList.remove("drive");
        cars = next;

        slots.forEach((node, index) => {
            const car = next[index];
            node.dataset.slot = car.id;
            node.querySelector(".slot__pick b").textContent = car.name;
            node.querySelector(".slot__pick span span").textContent = car.engine;
            node.querySelector("[data-drop]")?.setAttribute("aria-label", `Remove ${car.name}`);
            node.querySelector("[data-facts]").innerHTML = facts(result.facts[index]);
        });

        const step = (t) => slots.forEach((node, index) => {
            const now = blend(before[index], after[index], t);
            const max = maxBefore + (maxAfter - maxBefore) * t;
            const drawing = node.querySelector(".car");
            drawing.setAttribute("viewBox", `0 0 ${now.length.toFixed(1)} ${(now.height + 0.6).toFixed(1)}`);
            drawing.setAttribute("width", now.length.toFixed(1));
            drawing.setAttribute("height", (now.height + 0.6).toFixed(1));
            drawing.innerHTML = paint(now, { colour: paints[index], turn: moved[index] ? (1 - t) * -420 : 0 });
            node.querySelectorAll(".slot__car, .slot__size").forEach((part) => {
                part.style.setProperty("--len", now.length);
                part.style.setProperty("--max", max);
            });
            node.querySelector("[data-size]").textContent = inches(now.length);
        });

        cancelAnimationFrame(frame);
        if (calm.matches) {
            step(1);
            return;
        }
        const start = performance.now();
        const tick = (time) => {
            const t = Math.min(1, (time - start) / 800);
            step(ease(t));
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
    }

    return { render, change, adopt: (list) => { cars = list; }, get cars() { return cars; } };
}

export { createStage };
