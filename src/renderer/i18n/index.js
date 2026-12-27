import en from "./en.json";
import es from "./es.json";
import de from "./de.json";
import fr from "./fr.json";

const languages = { en, es, de, fr };

// Nombres de cada idioma en el propio idioma, para el selector de Settings
export const languageNames = { en: "English", es: "Español", de: "Deutsch", fr: "Français" };
export const languageCodes = Object.keys(languages);

let current = "en";

// preference: "auto" (idioma del sistema) o un código de idioma. Si no hay traducción, se usa inglés.
export const resolveLanguage = preference => {
    const wanted =
        !preference || preference === "auto"
            ? String((typeof navigator !== "undefined" && navigator.language) || "en").slice(0, 2).toLowerCase()
            : preference;
    return languages[wanted] ? wanted : "en";
};

export const setLanguage = preference => {
    current = resolveLanguage(preference);
    return current;
};

// Sustituye marcadores {nombre} por valores: fmt("Hola {name}", { name: "Ana" })
export const fmt = (text, values = {}) =>
    String(text).replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));

// Se lee en cada acceso, así que il8n.clave devuelve siempre el texto del idioma activo.
// Una clave que falte en el idioma activo cae al inglés, y si falta también ahí se muestra la propia clave.
const il8n = new Proxy(
    {},
    {
        get: (_target, key) => {
            if (typeof key !== "string") return undefined;
            const table = languages[current];
            if (table[key] !== undefined) return table[key];
            return en[key] !== undefined ? en[key] : key;
        }
    }
);

export default il8n;
