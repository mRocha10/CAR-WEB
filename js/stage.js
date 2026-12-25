// The row of cars in the garage. Changing a car brings its photo up over the last one; the rest of the row stays where it is.
import { headline } from "./specs.js";
import { slot, facts, size } from "./slot.js";
import { card } from "./photo.js";
import { t } from "./lang.js";
import { appear } from "./flow.js";

const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const longest = (cars) => Math.max(...cars.map((car) => car.L || 0), 1);

function createStage(root, { removable = false, sizes } = {}) {
    let cars = [];

    // Rebuilds the row. Used when the number of cars changes.
    function render(next) {
        cars = next;
        const result = headline(cars);
        root.style.setProperty("--cars", Math.max(2, cars.length));
        root.innerHTML = cars.map((car, index) => slot(car, longest(cars), result.facts[index], { removable: removable && cars.length > 1, sizes })).join("");
    }

    async function swapPhoto(node, car) {
        const box = node.querySelector(".slot__photo");
        const holder = document.createElement("template");
        holder.innerHTML = card(car, { eager: true, sizes });
        const image = holder.content.firstElementChild;
        try { await image.decode(); } catch { /* A photo that cannot be decoded is still shown: the browser draws its alt text. */ }
        // The visitor may have picked another car while this photo was loading.
        if (node.dataset.slot !== car.id) return;
        const old = [...box.children];
        box.append(image);
        if (calm.matches) old.forEach((entry) => entry.remove());
        else image.animate([{ opacity: 0, transform: "scale(1.03)" }, { opacity: 1, transform: "none" }], { duration: 620, easing: "cubic-bezier(.23, 1, .32, 1)" }).finished.finally(() => old.forEach((entry) => entry.remove()));
    }

    // Swaps one or more cars, with the same number in the row.
    function change(next) {
        if (next.length !== cars.length) {
            render(next);
            return;
        }
        const result = headline(next);
        const max = longest(next);
        [...root.children].forEach((node, index) => {
            const car = next[index];
            const moved = car.id !== cars[index].id;
            node.dataset.slot = car.id;
            node.querySelector(".slot__pick b").textContent = car.name;
            node.querySelector(".slot__pick span span").textContent = car.engine;
            node.querySelector("[data-drop]")?.setAttribute("aria-label", `${t("Remove", "Quitar")} ${car.name}`);
            node.querySelector("[data-facts]").innerHTML = facts(result.facts[index]);
            // The winner may change on both sides, so the figures of both come up together.
            appear(node.querySelector("[data-facts]"));
            if (moved) appear(node.querySelector(".slot__pick span"));
            node.querySelector("[data-size]").textContent = size(car);
            node.querySelector(".slot__size i").style.setProperty("--share", (car.L || max) / max);
            if (moved) swapPhoto(node, car);
        });
        cars = next;
    }

    return { render, change, adopt: (list) => { cars = list; }, get cars() { return cars; } };
}

export { createStage };
