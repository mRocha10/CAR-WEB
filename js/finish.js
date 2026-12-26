// The finish of the cars in 3D. Most models come with matt paint, pale glass and a flat light, and look like clay. This gives every piece the surface it has on a real car (lacquer, glass, metal, rubber, plastic) and puts them all under the light of one studio, whose lamps draw lines on the bodywork as the car turns. The shape is not touched.

// One of the lights that come with the viewer: a studio with strip lamps. turn: where its lamps are, seen from the camera.
export const STUDIO = { uid: "c1ec50fc16f540189dbdbac29d20d0b2", exposure: 0.95, turn: Math.PI / 2 };
// How the picture is developed: some contrast, and a soft shadow where two pieces meet.
export const FILM = { enable: true, toneMappingEnable: true, toneMappingMethod: "filmic", toneMappingExposure: 1.1, toneMappingBrightness: 0, toneMappingContrast: 0.11, toneMappingSaturation: 1.05, ssaoEnable: true, ssaoRadius: 0.1, ssaoIntensity: 0.6, ssaoBias: 0.02 };

// What is under the lacquer. A color stays deep if only the lacquer shines. In black there is no color to see, and the bodywork needs a soft shine of its own to keep its shape. most: how bright the color is.
export function under(most) {
    const black = Math.min(1, Math.max(0, (0.1 - most) / 0.07));
    return { rough: 0.6 - 0.22 * black, shine: 0.1 + 0.4 * black };
}
const linear = (hex) => (parseInt(hex, 16) / 255) ** 2.2;

const COLOR = ["AlbedoPBR", "DiffusePBR", "DiffuseColor"]; // where a piece keeps its color, depending on how it was made
// What each piece is, from its name. The first match wins.
const KINDS = [
    ["line", /^edge_color/],
    ["lamp", /light|lamp|phare|farol|lanterna|headl|taill|drl|led\b|bulb|blink|signal|orange|amber|indicat|refletor|reflector|^r_|^o_|red_?glass|brakelight|feux|^d?_?red_?$|redmain|darkred|metal_vermelho/i],
    ["tyre", /tyre|tire(?!d)|pneu|rubber|\bgum\b|gomma|toyo|sidewall|tread/i],
    ["pane", /^\d?_?d_glass/i], // the windows of the white models, with the cabin behind them
    ["glass", /glass|\bgls|windows?(?!s?_?(trim|frame|seal|surround|mould))|windscreen|windshield|vitre|vidro|plexi|cristal|fanmaopi/i],
    ["rim", /(?<!t)rims?(?![a-z])|\broda|_roda|jante|llanta|alloy|alumin|magsilver|felge/i],
    ["dark", /black|noir|preto|dark|plastic|plastico|plastique|trim|grill|carrier|chassis|matt|gloss|shiny|dessous/i],
    ["chrome", /chrome|cromado|silver|mirror|badge|logo|emblem/i],
    ["cabin", /inter|seat|leather|dash|steer|carpet|cabin|int_/i]
];
// Every kind there is.
export const SURFACES = ["paint", "shell", "smooth", "pane", "clear", "glass", "tyre", "rim", "dark", "chrome", "cabin", "lamp", "line", "blank", "matt", "alloy"];
const GLOSSY = /gloss|shin|brilho|piano|glass|chrome/i;

export function kind(material, model) {
    if (model.body?.is.includes(material.name)) return "paint";
    const own = model.look?.[material.name];
    if (own) return own;
    const { Opacity: see } = material.channels;
    const through = see?.enable && !see.texture && see.factor < 0.95;
    const found = KINDS.find(([, name]) => name.test(material.name))?.[0];
    if (through && see.factor === 0 && /plate|trim/i.test(material.name)) return "line"; // hidden by whoever made it
    return through && found !== "lamp" && found !== "line" ? "pane" : found || "";
}

export function finish(api, materials, model) {
    const [red, green] = (model.body?.own || "#000000").match(/\w\w/g).map(linear);
    const onRed = red > 0.15 && red > 4 * green;
    materials.forEach((material) => {
        const { channels } = material;
        const before = JSON.stringify(channels);
        const has = (name) => channels[name]?.enable;
        const tones = COLOR.filter(has).map((name) => channels[name]);
        const picture = tones.some((tone) => tone.texture);
        const top = Math.max(0, ...tones.filter((tone) => tone.color && !tone.texture).map((tone) => Math.max(...tone.color) * (tone.factor ?? 1)));
        // Exported without a surface: no shine and no metal at all.
        const flat = (has("GlossinessPBR") ? !channels.GlossinessPBR.texture && channels.GlossinessPBR.factor < 0.25 : !has("RoughnessPBR") || (!channels.RoughnessPBR.texture && channels.RoughnessPBR.factor > 0.75));
        const metal = has("MetalnessPBR") && (channels.MetalnessPBR.texture || channels.MetalnessPBR.factor > 0.5);
        const surface = (rough, metal) => {
            if (channels.GlossinessPBR) channels.GlossinessPBR.enable = false;
            [["RoughnessPBR", rough], ["MetalnessPBR", metal]].forEach(([name, factor]) => { if (channels[name]) { delete channels[name].texture; Object.assign(channels[name], { enable: true, factor }); } });
        };
        // Nothing painted is as bright as a lamp: over this, a color loses its shape.
        const dim = (most) => tones.forEach((tone) => {
            if (tone.texture) { tone.factor = Math.min(tone.factor ?? 1, most); return; }
            const bright = tone.color ? Math.max(...tone.color) * (tone.factor ?? 1) : 0;
            if (bright > most) Object.assign(tone, { color: tone.color.map((value) => value * (tone.factor ?? 1) * most / bright), factor: 1 });
        });
        // And nothing is as black as the hall: under this, a piece would be a hole in the picture.
        const lift = (least) => tones.forEach((tone) => { if (!tone.texture && tone.color && Math.max(...tone.color) * (tone.factor ?? 1) < least) Object.assign(tone, { color: [least, least, least * 1.08], factor: 1 }); });
        const plain = (color) => tones.forEach((tone) => { delete tone.texture; Object.assign(tone, { color, factor: 1 }); });
        // A few carry their color in the lacquer, over a white or silver body. That lacquer stays as it is.
        const dyed = has("ClearCoat") && channels.ClearCoat.tint && Math.max(...channels.ClearCoat.tint) - Math.min(...channels.ClearCoat.tint) > 0.05;
        const lacquer = (deep, soft) => {
            if (channels.ClearCoat) Object.assign(channels.ClearCoat, { enable: true, factor: 1, reflectivity: deep }, dyed ? {} : { thickness: 0, tint: [1, 1, 1] });
            if (channels.ClearCoatRoughness) Object.assign(channels.ClearCoatRoughness, { enable: true, factor: soft });
        };
        const shine = (factor) => { if (channels.SpecularF0) Object.assign(channels.SpecularF0, { enable: true, factor }); };

        // Tail lamps, told by their color: whatever is red among the lamps and the glass.
        const [tone] = tones;
        const lit = tone?.color && !tone.texture && tone.color[0] * (tone.factor ?? 1) > 0.05 && tone.color[0] > 6 * Math.max(tone.color[1], tone.color[2]) && !/orange|amber/i.test(material.name);
        const found = kind(material, model);
        const sort = lit && ["lamp", "pane", "glass"].includes(found) ? "tail" : found;
        switch (sort) {
            // The drawing lines left by the program it was made with, and what its author hid. They are not part of the car. Added as light and with nothing to add, they are gone; as plain transparency they would still shine.
            case "line":
                Object.assign(channels.Opacity, { enable: true, type: "additive", factor: 0 });
                break;
            case "paint": {
                const light = tones.some((tone) => !tone.texture && tone.color && Math.min(...tone.color) / Math.max(...tone.color, 0.001) > 0.7 && Math.max(...tone.color) > 0.2);
                const { rough, shine: soft } = under(!picture ? top : model.body?.own ? Math.max(...model.body.own.match(/\w\w/g).map(linear)) : 1);
                if (!dyed) dim(picture ? 0.6 : light ? 0.32 : 0.42);
                if (!dyed) lift(0.024);
                surface(rough, metal ? 0.6 : light ? 0.12 : 0.35);
                shine(soft);
                lacquer(0.5, 0.02);
                break;
            }
            // A whole car in one piece, with its colors in a picture or in the shape itself. It cannot be told apart, but it can have its lacquer.
            case "shell":
            case "smooth": // and one whose picture of the surface is so rough that it looks dirty
                if (sort === "smooth") { ["NormalMap", "BumpMap"].forEach((name) => { if (channels[name]) channels[name].enable = false; }); surface(0.6, 0.1); }
                tones.forEach((tone) => { tone.factor = Math.min(tone.factor ?? 1, dyed ? 0.9 : 0.55); });
                if (sort === "shell" && !channels.RoughnessPBR?.texture) surface(metal ? 0.4 : 0.7, metal ? 0.5 : 0.1);
                shine(sort === "shell" && metal ? 0.5 : 0.1);
                lacquer(0.5, 0.04);
                break;
            // Glass that came with a cloudy lacquer, or with dents drawn on it: under the lamps it went white.
            case "clear":
                ["ClearCoat", "NormalMap", "BumpMap"].forEach((name) => { if (channels[name]) channels[name].enable = false; }); // falls through
            case "pane":
                plain([0.012, 0.014, 0.016]);
                surface(0.02, 0);
                shine(1);
                if (channels.Opacity.type === "dithering") channels.Opacity.type = "alphaBlend"; // a mesh of dots, which shows
                if (channels.Opacity.enable) channels.Opacity.factor = Math.min(0.9, Math.max(channels.Opacity.factor, 0.5));
                else Object.assign(channels.Opacity, { enable: true, type: "alphaBlend", factor: 0.6 });
                break;
            case "glass":
                plain([0.01, 0.012, 0.014]);
                surface(0.03, 0);
                shine(1);
                if (channels.Opacity?.enable && !channels.Opacity.texture) channels.Opacity.factor = Math.max(channels.Opacity.factor, 0.76);
                break;
            case "tyre":
                if (!picture) { dim(0.05); lift(0.03); }
                surface(0.7, 0);
                break;
            case "rim":
                if (!picture && top < 0.06) { surface(0.25, 0.3); lacquer(0.3, 0.1); break; }
                dim(picture ? 0.5 : 0.26);
                if (flat || !picture) surface(0.28, picture ? 0.6 : 0.9);
                break;
            case "chrome":
                dim(0.5);
                if (flat && !picture) surface(0.14, top > 0.3 ? 1 : 0.5);
                break;
            case "dark":
                if (picture) { if (flat) surface(0.5, 0); break; }
                if (top < 0.3) dim(0.045);
                lift(0.02);
                if (flat) surface(GLOSSY.test(material.name) ? 0.12 : 0.5, 0);
                break;
            case "cabin":
                if (!picture) dim(0.08);
                if (flat) surface(0.75, 0);
                break;
            case "lamp":
                if (flat) surface(0.12, 0);
                break;
            // A piece whose picture came broken: plain and dark.
            case "blank":
                plain([0.03, 0.03, 0.032]);
                surface(0.5, 0);
                shine(0.5);
                break;
            // Tyres built inside out: any shine on them came out gray.
            case "matt":
                plain([0.02, 0.02, 0.021]);
                surface(1, 0);
                shine(0);
                break;
            // Rims that came pure black: in a dark hall there was nothing to see but the brakes.
            case "alloy":
                plain([0.13, 0.135, 0.145]);
                surface(0.36, 0.9);
                break;
            // A deep red under a clear cover. As bright as they came, they looked like toys, and on a red car they could not be seen.
            case "tail":
                dim(onRed ? 0.09 : 0.22);
                surface(0.08, 0);
                shine(0.5);
                lacquer(0.4, 0.02);
                break;
            default:
                if (!picture) dim(0.36);
                if (flat) surface(0.45, 0);
        }
        // Some models have two skins in the same place, one looking in. Only the one that looks out is drawn, or they show through each other.
        if (model.twice) material.cullFace = "BACK";
        // What has not changed is not sent. In the white models everything has: paint() leaves its colors here to be sent with the rest.
        if (model.paint || model.twice || JSON.stringify(channels) !== before) api.setMaterial(material);
    });
}
