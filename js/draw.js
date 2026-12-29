// The charts are drawn when you get to them, and not before: the bars run from the same line, the car goes past the others up to its place, parks in its garage, and the measures open from the middle.
// Nothing waits without this file, with the motion of the system turned off, on paper, or in what was already on screen when the page opened.
import { calm } from "./flow.js";

const CHARTS = ".bar, .strip, .fits > li, .size, .measure, .cost__out, .reach li, .trip__rows li, .century, .lived, .worn tbody tr, .spread li";
const LAST = 2200; // by then everything has arrived, in ms
const runs = new WeakMap(); // what a chart does when it is reached, when it is not just its styles

// Several that come in together follow each other, each one a little closer to the last: a wave and not a queue.
const step = (index) => { let at = 0; for (let i = 0; i < index; i += 1) at += Math.max(20, 95 - i * 15); return at; };
const free = (node) => { delete node.dataset.draw; node.style.removeProperty("--at"); };
const eye = new IntersectionObserver((entries) => {
    const here = [];
    entries.forEach((entry) => {
        if (entry.isIntersecting) here.push(entry);
        // Someone jumped over it. It is there when they come back.
        else if (entry.boundingClientRect.bottom < 0) { eye.unobserve(entry.target); runs.get(entry.target)?.(true); free(entry.target); }
    });
    here.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left).forEach(({ target }, index) => {
        eye.unobserve(target);
        const run = runs.get(target);
        if (run) { free(target); run(false); return; }
        target.style.setProperty("--at", `${step(index)}ms`);
        target.dataset.draw = "on";
        setTimeout(free, LAST + step(index), target);
    });
}, { threshold: 0.3, rootMargin: "0px 0px -8% 0px" });

function hold(node, run) {
    if (run) runs.set(node, run);
    node.dataset.draw = "wait";
    eye.observe(node);
}
// fresh: these charts have just been made for another pair of cars, so they are drawn even if they are on screen.
function watch(root = document, { fresh = false } = {}) {
    if (calm.matches) return;
    root.querySelectorAll(CHARTS).forEach((node) => { if (fresh || node.getBoundingClientRect().top > window.innerHeight * 0.9) hold(node); });
}
window.addEventListener("beforeprint", () => document.querySelectorAll("[data-draw]").forEach((node) => { eye.unobserve(node); runs.get(node)?.(true); free(node); }));

export { watch, hold };
