// The showroom of a brand page: a car turned by dragging, through pictures rendered every few degrees.
// Without this script the page shows the garage and one still picture of the car.
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// On a phone the garage is wider than the screen: start on the uncovered car.
const pan = document.querySelector("[data-pan]");
const star = pan?.querySelector("[data-star]");
if (star) pan.scrollLeft = star.offsetLeft - pan.clientWidth / 2;

const stage = document.querySelector("[data-turn]");
if (stage) turntable(stage);

function turntable(box) {
    const total = Number(box.dataset.frames);
    const still = box.querySelector("img");
    const frames = Array.from({ length: total }, () => Object.assign(new Image(), { decoding: "async" }));
    const canvas = Object.assign(document.createElement("canvas"), { width: still.width, height: still.height });
    const pen = canvas.getContext("2d");
    const hint = Object.assign(document.createElement("p"), { className: "turn__hint", textContent: "Drag to turn the car" });
    let place = 0, shown = -1, held = null, speed = 0, last = 0, lap = 0, running = false;

    const attributes = { role: "slider", tabindex: "0", "aria-label": `Turn the car: ${still.alt}`, "aria-valuemin": "0", "aria-valuemax": String(Math.round(360 - 360 / total)) };
    Object.entries(attributes).forEach(([name, value]) => box.setAttribute(name, value));
    canvas.setAttribute("aria-hidden", "true");
    box.append(canvas, hint);
    say(0);

    function say(index) {
        const degrees = Math.round((index * 360) / total);
        box.setAttribute("aria-valuenow", degrees);
        box.setAttribute("aria-valuetext", `${degrees} degrees`);
    }
    function draw() {
        const index = ((Math.round(place) % total) + total) % total;
        const frame = frames[index];
        if (index === shown || !frame.complete || !frame.naturalWidth) return;
        shown = index;
        pen.drawImage(frame, 0, 0, canvas.width, canvas.height);
        say(index);
    }
    // One lap on its own when the pictures are ready, or the glide after a drag.
    function step(now) {
        const passed = Math.max(0, Math.min(50, now - last));
        last = now;
        if (held === null) {
            if (lap > 0) {
                const move = Math.min(lap, (total / 12000) * passed);
                lap -= move;
                place += move;
            } else {
                place += speed * passed;
                speed *= 0.94 ** (passed / 16);
            }
            draw();
        }
        running = held === null && (lap > 0 || Math.abs(speed) > 0.0004);
        if (running) requestAnimationFrame(step);
    }
    function run() {
        if (running) return;
        running = true;
        last = performance.now();
        requestAnimationFrame(step);
    }
    function take() {
        lap = 0;
        speed = 0;
        hint.classList.add("is-gone");
    }

    // The pictures are asked for only when the car is close to the screen.
    new IntersectionObserver((entries, watcher) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        watcher.disconnect();
        const ready = frames.map((frame, i) => {
            frame.src = `${box.dataset.turn}/${String(i).padStart(2, "0")}.webp`;
            return frame.decode().catch(() => null);
        });
        Promise.all(ready).then(() => {
            draw();
            if (calm || held !== null || hint.classList.contains("is-gone")) return;
            lap = total;
            run();
        });
    }, { rootMargin: "200px" }).observe(box);

    box.addEventListener("pointerdown", (event) => {
        if (event.button) return;
        take();
        held = { x: event.clientX, at: performance.now() };
        box.setPointerCapture(event.pointerId);
    });
    box.addEventListener("pointermove", (event) => {
        if (held === null) return;
        const now = performance.now();
        const moved = ((event.clientX - held.x) / box.clientWidth) * total * 0.6;
        speed = Math.max(-0.025, Math.min(0.025, moved / Math.max(8, now - held.at)));
        held = { x: event.clientX, at: now };
        place += moved;
        draw();
    });
    const release = () => {
        if (held === null) return;
        if (calm || performance.now() - held.at > 80) speed = 0;
        held = null;
        run();
    };
    box.addEventListener("pointerup", release);
    box.addEventListener("pointercancel", release);
    box.addEventListener("keydown", (event) => {
        const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
        if (!way) return;
        event.preventDefault();
        take();
        place = Math.round(place) + way;
        draw();
    });
}
