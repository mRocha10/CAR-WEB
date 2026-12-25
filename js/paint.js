// Some models come in plain white, with their pieces named but not colored. This gives them color from those names. The shape is not touched.
import { calm } from "./flow.js";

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

// The bodywork in another color. names: the pieces that carry the paint. Gives back what changes it: a color, or nothing for the one the model came with.
const PAINT = ["AlbedoPBR", "DiffusePBR", "DiffuseColor"]; // where a piece keeps its color, depending on how it was made
export function coat(api, materials, names) {
    const pieces = materials.filter((material) => names.includes(material.name)).map((material) => ({ material, own: structuredClone(material.channels) }));
    const flat = (channel) => (channel?.texture ? null : channel?.color);
    // Bare metal in white is chrome, and nobody sells a car like that. Our colors are paint: the darker, the more metal they can carry.
    const metal = (color) => (!color ? 1 : Math.min(...color) > 0.6 ? 0.08 : 0.5);
    let on = null;
    let turn = 0;
    const put = (color, most = metal(color)) => pieces.forEach(({ material, own }) => {
        PAINT.forEach((name) => {
            const channel = material.channels[name];
            if (!channel || !(own[name].enable || name === "AlbedoPBR")) return;
            if (!color) { delete channel.color; Object.assign(channel, structuredClone(own[name])); return; }
            delete channel.texture;
            Object.assign(channel, { enable: true, color, factor: 1 });
        });
        if (own.MetalnessPBR?.enable) material.channels.MetalnessPBR.factor = Math.min(own.MetalnessPBR.factor ?? 1, most);
        api.setMaterial(material);
    });
    return (color, atOnce = calm.matches) => {
        const mine = ++turn;
        const first = pieces[0]?.own;
        const from = on || flat(first?.AlbedoPBR) || flat(first?.DiffusePBR);
        const to = color || from;
        const [before, after] = [metal(on), metal(color)];
        on = color;
        if (atOnce || !from || !to) { put(color); return; }
        // The new color comes in over the old one instead of jumping.
        const start = performance.now();
        const step = (now) => {
            if (mine !== turn) return;
            const part = Math.min(1, Math.max(0, (now - start) / 320));
            if (part === 1) put(color); else { put(from.map((value, i) => value + (to[i] - value) * part), before + (after - before) * part); requestAnimationFrame(step); }
        };
        requestAnimationFrame(step);
    };
}
