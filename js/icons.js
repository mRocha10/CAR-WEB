// Line icons shared by the build and the browser.
const stroke = (body, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const icon = {
    arrow: stroke('<path d="M4 12h15M13 6l6 6-6 6"/>'),
    search: stroke('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
    menu: stroke('<path d="M4 8h16M4 16h16"/>', 22),
    plus: stroke('<path d="M12 5v14M5 12h14"/>'),
    swap: stroke('<path d="M7 7h12l-3.5-3.5M17 17H5l3.5 3.5"/>', 18),
    close: stroke('<path d="M6 6l12 12M18 6L6 18"/>'),
    link: stroke('<path d="M10 14l4-4M8.5 11.5l-2 2a3.5 3.5 0 0 0 5 5l2-2M15.500 12.500l2-2a3.500 3.500 0 0 0-5-5l-2 2"/>'),
    yes: stroke('<path d="M4.500 12.500l5 5L20 7"/>', 24),
    no: stroke('<path d="M12 4.500v9.500M12 19v.2"/>', 24)
};

export { icon };
