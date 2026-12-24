// Brand page: a walk past five cars. The index moves the track, the track tells the index where it is, and a mouse can drag it like a finger.
const track = document.querySelector("[data-walk]");
const index = document.querySelector("[data-walk-index]");
const links = [...index.querySelectorAll("a")];
const bays = [...track.children];
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const pace = () => (calm.matches ? "auto" : "smooth");
let now = 0; // the car on screen
let aim = 0; // the car the track is heading for, so that quick key presses add up

function go(to) {
    aim = Math.max(0, Math.min(bays.length - 1, to));
    track.scrollTo({ left: aim * track.clientWidth, behavior: pace() });
}

function mark(to) {
    if (to === now) return;
    links[now].removeAttribute("aria-current");
    now = to;
    const link = links[now];
    link.setAttribute("aria-current", "true");
    index.scrollTo({ left: link.offsetLeft - (index.clientWidth - link.offsetWidth) / 2, behavior: pace() });
}

links.forEach((link, i) => link.addEventListener("click", (event) => {
    event.preventDefault();
    go(i);
}));
const seen = new IntersectionObserver((entries) => entries.forEach((entry) => entry.isIntersecting && mark(bays.indexOf(entry.target))), { root: track, threshold: 0.55 });
bays.forEach((bay) => seen.observe(bay));
track.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step || event.target !== track) return;
    event.preventDefault();
    go(aim + step);
});
track.addEventListener("scrollend", () => { aim = Math.round(track.scrollLeft / track.clientWidth); });

// Dragging with a mouse. Touch and trackpads already scroll the track by themselves.
let from = null;
let start = 0;
let moved = 0;
let speed = 0;
let last = 0;
track.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button || event.target.closest("a, button")) return;
    from = event.clientX;
    last = event.clientX;
    start = track.scrollLeft;
    moved = 0;
    speed = 0;
});
window.addEventListener("pointermove", (event) => {
    if (from === null) return;
    moved = event.clientX - from;
    speed = event.clientX - last;
    last = event.clientX;
    if (Math.abs(moved) > 4) track.classList.add("is-held");
    track.scrollLeft = start - moved;
});
function release() {
    if (from === null) return;
    from = null;
    const far = Math.abs(moved) > track.clientWidth * 0.18 || Math.abs(speed) > 6;
    go(Math.round(start / track.clientWidth) - (far ? Math.sign(moved) : 0));
    setTimeout(() => track.classList.remove("is-held"), calm.matches ? 0 : 520);
}
window.addEventListener("pointerup", release);
window.addEventListener("pointercancel", release);
