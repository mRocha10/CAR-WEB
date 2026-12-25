// Some models come in plain white, with their pieces named but not colored. This gives them color from those names. The shape is not touched.
const TRIM = [0.02, 0.02, 0.022];
// The name of the piece, its color (none for the bodywork, which takes the car's own), how metallic it is and how rough. The first match wins.
const PIECES = [
    [/plate/i, [0.03, 0.03, 0.033], 0, 0.5],
    [/tire|tyre|gum|rubber/i, [0.018, 0.018, 0.02], 0, 0.85],
    [/disc|rotor|caliper|exhaust|brakes|brake_hole/i, [0.4, 0.41, 0.43], 1, 0.4],
    [/^r_|red|brake|rearlight/i, [0.32, 0.008, 0.01], 0, 0.18],
    [/^o_|orange|signal/i, [0.7, 0.2, 0.02], 0, 0.25],
    [/d_glass|1_glass|insideglass|^glass$|fanmaopi_top|windows$|lightsglass/i, [0.012, 0.015, 0.018], 0, 0.06],
    [/light|bulb|drl/i, [0.55, 0.58, 0.62], 0.2, 0.12],
    [/body|metallic|tricoat/i, null, 0.35, 0.3],
    [/int|door|seat|steer|black|susp|mon$|navi|trims|grille|carrier|default/i, TRIM, 0, 0.5],
    [/chrome|silver|mirror|logo|rim|badge/i, [0.62, 0.64, 0.67], 1, 0.24]
];

export function paint(api, materials, color) {
    materials.forEach((material) => {
        const [, own, metal, rough] = PIECES.find(([name]) => name.test(material.name)) || [null, TRIM, 0, 0.5];
        const { channels } = material;
        const set = (channel, values) => {
            if (!channels[channel]) return;
            delete channels[channel].texture;
            Object.assign(channels[channel], { enable: true }, values);
        };
        set("AlbedoPBR", { color: own || color, factor: 1 });
        set("MetalnessPBR", { factor: metal });
        set("RoughnessPBR", { factor: rough });
        ["GlossinessPBR", "SpecularPBR"].forEach((channel) => { if (channels[channel]) channels[channel].enable = false; });
        api.setMaterial(material);
    });
}

// Pieces that are not part of the car, such as the drawing lines left by the program it was made with.
export function clear(api, materials, start) {
    materials.filter((material) => material.name.startsWith(start)).forEach((material) => {
        Object.assign(material.channels.Opacity, { enable: true, type: "alphaBlend", factor: 0 });
        api.setMaterial(material);
    });
}
