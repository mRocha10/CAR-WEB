// When a list changes on the page, what stays slides from where it was to its new place, and what is new fades in. Only transform and opacity move.
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const EASE = "cubic-bezier(.23, 1, .32, 1)";
const near = (area) => area.bottom > -200 && area.top < window.innerHeight + 200;

// nodes: gives the elements to follow, before and after. key: what makes one the same as before, when its element is made again.
// far: a longer move than this does not travel, because it would fly over the others. It fades in at its new place.
function flow(nodes, change, { key = (node) => node, time = 420, far = 340 } = {}) {
    if (calm.matches) return change();
    const before = new Map(nodes().filter((node) => node.getClientRects().length).map((node) => [key(node), node.getBoundingClientRect()]));
    const result = change();
    const after = nodes().filter((node) => node.getClientRects().length).map((node) => {
        // A move that is still under way starts again from where it is on screen.
        node.getAnimations().filter((move) => move.id === "flow").forEach((move) => move.cancel());
        return [node, node.getBoundingClientRect(), before.get(key(node))];
    });
    after.forEach(([node, now, was]) => {
        const then = was && Math.hypot(was.left - now.left, was.top - now.top) > far ? null : was;
        if (!near(now) && !(was && near(was))) return;
        const x = then ? then.left - now.left : 0;
        const y = then ? then.top - now.top : 0;
        if (then && Math.abs(x) + Math.abs(y) < 1) return;
        const from = then ? { transform: `translate(${x}px, ${y}px)` } : { opacity: 0, transform: "translateY(12px)" };
        node.animate([from, then ? { transform: "none" } : { opacity: 1, transform: "none" }], { id: "flow", duration: time, easing: EASE });
    });
    return result;
}

// Fades one block in after its content changes.
const appear = (node, time = 320) => { if (node && !calm.matches) node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: time, easing: "ease-out" }); };

// A bigger change, such as one more car in the row: the browser moves each named part and crossfades the rest.
// done: the page has changed. finished: everything has arrived.
function shift(change) {
    if (!document.startViewTransition || calm.matches || document.visibilityState !== "visible") {
        change();
        return { done: Promise.resolve(), finished: Promise.resolve() };
    }
    const move = document.startViewTransition(change);
    move.ready.catch(() => {});
    return { done: move.updateCallbackDone, finished: move.finished.catch(() => {}) };
}

export { flow, appear, shift, calm };
