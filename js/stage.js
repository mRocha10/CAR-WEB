// The row of cars in the garage. Changing a car brings its photo up over the last one; the rest of the row stays where it is.
import { $$ } from "./site.js";
import { headline } from "./specs.js";
import { slot, facts, size, NO_MODEL } from "./slot.js";
import { card } from "./photo.js";
import { row } from "./live.js";
import { t } from "./lang.js";
import { appear } from "./flow.js";

const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const longest = (cars) => Math.max(...cars.map((car) => car.L || 0), 1);

function createStage(root, { removable = false, sizes } = {}) {
    let cars = [];
    let live = null;
    // The photos turn into 3D cars by themselves (js/live.js). A car without a model keeps its photo.
    const seats = () => $$("[data-slot]", root).map((host) => ({ host, car: cars.find((car) => car.id === host.dataset.slot) })).filter(({ car }) => car?.turn || car?.relief)
        .map(({ host, car }) => ({ id: car.id, host, photo: host.querySelector(".slot__photo"), note: host.querySelector("[data-said]"), length: car.L }));
    const wake = () => { if (live) live.update(); else live = row(seats); };

    function write(node, car, figures, max) {
        node.querySelector("[data-facts]").innerHTML = facts(figures);
        node.querySelector("[data-size]").textContent = size(car);
        node.querySelector(".slot__size i").style.setProperty("--share", (car.L || max) / max);
    }

    // Another number of cars. The ones that stay are not made again: their 3D models would have to load again too.
    function render(next) {
        const old = $$("[data-slot]", root);
        const stays = next.map((car) => old.find((node) => node.dataset.slot === car.id));
        const inOrder = stays.filter(Boolean).every((node, i, list) => !i || old.indexOf(list[i - 1]) < old.indexOf(node));
        const max = longest(next);
        const result = headline(next);
        const nodes = next.map((car, index) => {
            if (inOrder && stays[index]) { write(stays[index], car, result.facts[index], max); return stays[index]; }
            const holder = document.createElement("template");
            holder.innerHTML = slot(car, max, result.facts[index], { removable, sizes });
            return holder.content.firstElementChild;
        });
        [...root.children].forEach((node) => { if (!nodes.includes(node)) node.remove(); });
        nodes.forEach((node, index) => { if (root.children[index] !== node) root.insertBefore(node, root.children[index] || null); });
        $$("[data-drop]", root).forEach((button) => { button.hidden = next.length < 2; });
        cars = next;
        root.style.setProperty("--cars", Math.max(2, cars.length));
        wake();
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
        const turning = node.matches(".is-ready, .is-posed"); // the last car was in 3D, so its photo is not on screen
        box.append(image);
        if (calm.matches || turning) old.forEach((entry) => entry.remove());
        else image.animate([{ opacity: 0, transform: "scale(1.03)" }, { opacity: 1, transform: "none" }], { duration: 620, easing: "cubic-bezier(.23, 1, .32, 1)" }).finished.finally(() => old.forEach((entry) => entry.remove()));
        wake();
    }

    // Swaps one or more cars, with the same number in the row.
    function change(next) {
        if (next.length !== cars.length) {
            render(next);
            return;
        }
        const result = headline(next);
        const max = longest(next);
        const was = cars;
        cars = next;
        $$("[data-slot]", root).forEach((node, index) => {
            const car = next[index];
            const moved = car.id !== was[index].id;
            node.dataset.slot = car.id;
            node.querySelector(".slot__pick b").textContent = car.name;
            node.querySelector(".slot__pick span span").textContent = car.engine;
            node.querySelector("[data-drop]")?.setAttribute("aria-label", `${t("Remove", "Quitar")} ${car.name}`);
            write(node, car, result.facts[index], max);
            // The winner may change on both sides, so the figures of both come up together.
            appear(node.querySelector("[data-facts]"));
            if (!moved) return;
            appear(node.querySelector(".slot__pick span"));
            node.querySelector("[data-said]").textContent = car.turn || car.relief ? "" : NO_MODEL;
            swapPhoto(node, car);
        });
    }

    return { render, change, adopt: (list) => { cars = list; wake(); }, get cars() { return cars; } };
}

export { createStage };
