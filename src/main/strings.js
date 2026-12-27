import en from "./strings/en.json";
import es from "./strings/es.json";
import de from "./strings/de.json";
import fr from "./strings/fr.json";

const tables = { en, es, de, fr };

// preference: "auto" (idioma del sistema) o un código de idioma. Si no hay traducción, se usa inglés.
export const resolveLanguage = (preference, systemLocale) => {
    const wanted =
        !preference || preference === "auto" ? String(systemLocale || "en").slice(0, 2).toLowerCase() : preference;
    return tables[wanted] ? wanted : "en";
};

// Devuelve t(clave, { valores }) para un idioma. Una clave que falte cae al inglés y, si no, se muestra la clave.
export const makeTranslator = language => (key, values = {}) => {
    const table = tables[language] || en;
    const text = table[key] !== undefined ? table[key] : en[key] !== undefined ? en[key] : key;
    return text.replace(/\{(\w+)\}/g, (match, name) => (name in values ? String(values[name]) : match));
};
