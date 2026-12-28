// Fills the AdSense slots. Local previews never request ads.
const SLOTS = {
    home_primary: "4056839623",
    brands_directory: "1378705395",
    car_types_directory: "6439460380",
    components_directory: "1239104592",
    blog_directory: "7612941250",
    compare_results: "5126378717"
};

if (!/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)) {
    document.querySelectorAll("[data-ad-slot-key]").forEach((slot) => {
        const frame = slot.querySelector("[data-ad-frame]");
        const id = SLOTS[slot.dataset.adSlotKey];
        if (!id || !frame) return;
        const unit = document.createElement("ins");
        unit.className = "adsbygoogle";
        unit.style.display = "block";
        Object.assign(unit.dataset, { adClient: "ca-pub-1971438271362376", adSlot: id, adFormat: "auto", fullWidthResponsive: "true" });
        frame.append(unit);
        // AdSense needs a measurable width before it accepts the slot.
        const start = new ResizeObserver(() => {
            if (frame.clientWidth < 120) return;
            start.disconnect();
            (window.adsbygoogle = window.adsbygoogle || []).push({});
        });
        start.observe(frame);
    });
    // Google's code comes once the page is there to read, or on a phone it would take the line from the page itself.
    const bring = () => document.head.append(Object.assign(document.createElement("script"), { async: true, crossOrigin: "anonymous", src: "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1971438271362376" }));
    const soon = () => (window.requestIdleCallback ? window.requestIdleCallback(bring, { timeout: 2000 }) : setTimeout(bring, 300));
    if (document.readyState === "complete") soon(); else window.addEventListener("load", soon, { once: true });
}
