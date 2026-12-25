// Who published a 3D model, under what licence and which version of the car it shows. The licence asks for it wherever the model is seen.
import { t } from "./lang.js";

const credit = (model) => `${model.shows ? `${t("Shows the", "Muestra el")} ${model.shows}. ` : ""}${t("3D model published by", "Modelo 3D publicado por")} <a href="https://sketchfab.com/3d-models/${model.uid}" target="_blank" rel="noopener">${model.by}</a> ${t("on Sketchfab", "en Sketchfab")}, <a href="https://creativecommons.org/licenses/${model.licence}/4.0/" target="_blank" rel="noopener">CC\u00a0${model.licence.toUpperCase()}</a>${model.paint ? t(". It came in white; the colors are ours", ". Venía en blanco; los colores son nuestros") : model.body ? t(". The colors to try are ours, not the maker's", ". Los colores para probar son nuestros, no de la marca") : ""}.`;

export { credit };
