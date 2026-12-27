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
    cube: stroke('<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>'),
    expand: stroke('<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>', 18),
    pause: stroke('<path d="M9 6v12M15 6v12"/>', 18),
    play: stroke('<path d="M8.500 6v12l9.500-6z"/>', 18),
    spin: stroke('<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400L20 9M20 4v5h-5"/>', 18),
    lamp: stroke('<path d="M11.500 5.500H14a6.500 6.500 0 0 1 0 13h-2.500c-1.200-4-1.200-9 0-13z"/><path d="M7.500 8L3 6.800M7 12H2.500M7.500 16L3 17.200"/>', 18),
    down: stroke('<path d="M6 9.500l6 6 6-6"/>', 16),
    garage: stroke('<path d="M3.500 20V9.500L12 4l8.500 5.500V20M8 20v-7h8v7M8 16.500h8"/>', 22),
    car: stroke('<path d="M3 16.500v-3.200c0-.900.600-1.600 1.500-1.800l2.300-.500 2.400-3.300c.500-.700 1.200-1.100 2.100-1.100h3.400c.900 0 1.700.400 2.200 1.100l2.100 2.900 1 .300c.700.200 1.200.900 1.200 1.700v3.900h-1.700M9 16.500h6M3 16.500h1.500"/><circle cx="6.700" cy="16.700" r="1.900"/><circle cx="17.300" cy="16.700" r="1.900"/>', 22),
    bike: stroke('<circle cx="5.500" cy="16" r="3.500"/><circle cx="18.500" cy="16" r="3.500"/><path d="M5.500 16l4-5.500h5.300L18.500 16M9.500 10.500l3.500 5.500h-3M14.800 10.500L13.500 7H16M6 10.500h3.500"/>', 22),
    scooter: stroke('<circle cx="6" cy="18" r="2.200"/><circle cx="18.500" cy="18" r="2.200"/><path d="M8.200 18h8L13.800 4.500H11"/>', 22),
    versus: stroke('<rect x="3.500" y="5" width="7" height="14" rx="1.500"/><rect x="13.500" y="5" width="7" height="14" rx="1.500"/>', 22),
    sliders: stroke('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
    yes: stroke('<path d="M4.500 12.500l5 5L20 7"/>', 24),
    no: stroke('<path d="M12 4.500v9.500M12 19v.2"/>', 24)
};

export { icon };
