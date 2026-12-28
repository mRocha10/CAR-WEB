// Who published a 3D model, under what licence and which version of the car it shows. The licence asks for it wherever the model is seen.
import { t } from "./lang.js";

// What we changed in it. painted: it stands in the room in one of our colors.
const ours = (model, painted) => {
    if (painted) return t(". The color it wears here, the finish and the light are ours, not the maker's", ". El color que lleva aquí, el acabado y la luz son nuestros, no de la marca");
    if (model.paint) return t(". It came in white: the colors, the finish and the light are ours", ". Venía en blanco: los colores, el acabado y la luz son nuestros");
    if (model.look === "own" && model.lamps) return model.body ? t(". The colors to try and the lit headlights are ours, not the maker's", ". Los colores para probar y los faros encendidos son nuestros, no de la marca") : t(". The lit headlights are ours", ". Los faros encendidos son nuestros");
    if (model.look === "own") return model.body ? t(". The colors to try are ours, not the maker's", ". Los colores para probar son nuestros, no de la marca") : "";
    return model.body ? t(". The finish, the light and the colors to try are ours, not the maker's", ". El acabado, la luz y los colores para probar son nuestros, no de la marca") : t(". The finish and the light are ours", ". El acabado y la luz son nuestros");
};
// A photo on the platform (js/relief.js): what the photo is, who took it and what we did to it.
const photo = ({ kind, credit: { by, page, licence, deed, shows } }) => `${shows ? `${t("Shows the", kind === "bike" ? "Muestra la" : "Muestra el")} ${shows}. ` : ""}${t("Photo by", "Foto de")} <a href="${page}" target="_blank" rel="noopener" translate="no">${by}</a>, <a href="${deed}" target="_blank" rel="noopener">${licence}</a>${t(". We cut it out and put it on the platform: it is a photo and not a 3D model, so it does not turn", ". El recorte es nuestro: es una foto, no un modelo 3D, y por eso no gira")}.`;
const credit = (model, painted) => (model.relief ? photo(model) : `${model.shows ? `${t("Shows the", model.kind === "bike" ? "Muestra la" : "Muestra el")} ${model.shows}. ` : ""}${t("3D model published by", "Modelo 3D publicado por")} <a href="https://sketchfab.com/3d-models/${model.uid}" target="_blank" rel="noopener">${model.by}</a> ${t("on Sketchfab", "en Sketchfab")}, <a href="https://creativecommons.org/licenses/${model.licence}/4.0/" target="_blank" rel="noopener">CC\u00a0${model.licence.toUpperCase()}</a>${ours(model, painted)}.`);

export { credit };
