// What a used one pays, on the page of a car: the tax of every year follows the region chosen. The sums come done from the build (tools/used-car.mjs).
import { euros } from "./lang.js";
import { calm } from "./flow.js";

const box = document.querySelector("[data-used]");
const { which, sums } = JSON.parse(box.dataset.used);
const region = box.querySelector("select");
const link = box.parentElement.querySelector(".mores a");
const start = link.getAttribute("href");

const figures = (list) => (list ? `<b>${euros(list[0])}</b><small>${list[1] === list[2] ? "" : `${euros(list[1]).replace(/\s?€$/, "")} – ${euros(list[2])}`}</small>` : "<b>—</b><small></small>");
function draw() {
    const due = sums[which[region.value]];
    box.querySelectorAll("[data-due]").forEach((cell, at) => {
        const next = figures(due[at]);
        if (cell.innerHTML === next) return;
        cell.innerHTML = next;
        if (!calm.matches) cell.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
    });
    box.querySelector("[data-used-line]").textContent = region.selectedOptions[0].dataset.line;
    // The calculator opens with the same region.
    link.href = `${start}&region=${region.value}`;
}
region.addEventListener("change", draw);
draw();
