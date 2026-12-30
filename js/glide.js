// Going from one page to another: the photo you click grows until it is the opening of the next page, and shrinks back when you return.
// It has to be ready before the page is drawn, so it is a plain script in the head. Browsers without it change page as always.
(function () {
    // Links carry what is chosen after a "#" (/compare/#c1b=seat&c1m=ibiza), so a search engine sees one page and not thousands. Here it goes back to the "?" the page reads and people share.
    var CHOSEN = /^#[a-z0-9]+=/i;
    var chosen = function (hash) { history.replaceState(history.state, "", location.pathname + "?" + hash.slice(1)); };
    if (CHOSEN.test(location.hash)) chosen(location.hash);
    addEventListener("hashchange", function (event) {
        var hash = new URL(event.newURL).hash;
        if (!CHOSEN.test(hash)) return;
        chosen(hash);
        location.reload();
    });

    var NAME = "opening";
    var clicked = null;
    var path = function (address) { return address ? new URL(address, location.href).pathname.replace(/index\.html$/, "") : ""; };
    var box = function (node) { return node.getBoundingClientRect(); };
    // At least a good part of it has to be on screen, or it would fly in from nowhere.
    var inView = function (node) {
        var area = box(node);
        return area.width > 0 && Math.min(area.bottom, innerHeight) - Math.max(area.top, 0) > Math.min(area.height, innerHeight) * .4;
    };
    var opening = function () {
        var node = document.querySelector(".walk, .garage, .cover__photo");
        return node && inView(node) ? node : null;
    };
    // The photo of the link that leads to that page.
    function photoOf(target) {
        var links = [].filter.call(document.querySelectorAll("main a[href]"), function (link) { return path(link.href) === target; });
        if (clicked && links.indexOf(clicked) >= 0) links = [clicked];
        for (var i = 0; i < links.length; i += 1) {
            var near = links[i].closest("li, tr") || links[i];
            var photo = links[i].querySelector(".photo") || near.querySelector(".photo, .cell-car__photo");
            if (photo && inView(photo)) return photo;
        }
        return null;
    }
    // The browser may drop the transition, for example when the window is hidden. The page has changed all the same.
    function calmly(transition) {
        ["ready", "finished", "updateCallbackDone"].forEach(function (name) { if (transition[name]) transition[name].catch(function () {}); });
    }
    function lend(node, transition) {
        if (!node) return;
        node.style.viewTransitionName = NAME;
        // The opening leaves a hole in its page while it travels. On these pages the hole is as dark as the showroom, so nothing flashes.
        document.documentElement.classList.add("is-travelling");
        var back = function () {
            node.style.viewTransitionName = "";
            document.documentElement.classList.remove("is-travelling");
        };
        transition.finished.then(back, back);
    }

    // The photo of the next page starts loading when you point at its link, so it is ready when it opens.
    var asked = {};
    function warm(event) {
        var link = event.target.closest && event.target.closest("main a[href]");
        var photo = link && (link.querySelector(".photo") || (link.closest("li, tr") || link).querySelector(".photo, .cell-car__photo"));
        var images = photo ? photo.querySelectorAll("img") : [];
        if (images.length !== 1 || /compar|find-your/.test(link.pathname) || (navigator.connection && navigator.connection.saveData)) return;
        var address = images[0].src.replace("/images/studio/", "/images/cars/").replace(/-(card|thumb|[lrs](-480)?)\.webp$/, innerWidth < 600 ? "-tall.webp" : "-wide.webp").replace(/(\/images\/photos\/.*)-640\.webp$/, "$1-1216.webp");
        if (asked[address]) return;
        asked[address] = setTimeout(function () { new Image().src = address; }, event.type === "touchstart" ? 0 : 90);
        link.addEventListener("pointerleave", function () { clearTimeout(asked[address]); }, { once: true });
    }
    addEventListener("pointerover", function (event) { if (event.pointerType === "mouse") warm(event); }, { passive: true });
    addEventListener("touchstart", warm, { passive: true });

    addEventListener("click", function (event) { clicked = event.target.closest ? event.target.closest("a[href]") : null; }, true);
    addEventListener("pageswap", function (event) {
        if (event.viewTransition) calmly(event.viewTransition);
        if (!event.viewTransition || !event.activation) return;
        lend(photoOf(path(event.activation.entry.url)) || opening(), event.viewTransition);
        clicked = null;
    });
    addEventListener("pagereveal", function (event) {
        if (!event.viewTransition) return;
        calmly(event.viewTransition);
        // The lights of the showroom come up on a first visit, not under a photo that is already arriving.
        document.documentElement.classList.add("has-travelled");
        var before = window.navigation && navigation.activation && navigation.activation.from;
        lend(photoOf(path(before ? before.url : document.referrer)) || opening(), event.viewTransition);
    });
}());
