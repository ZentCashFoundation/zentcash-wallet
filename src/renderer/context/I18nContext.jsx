import { Fragment, useEffect } from "react";
import { resolveLanguage, setLanguage } from "../i18n";
import { useConfig } from "./ConfigContext";

// Aplica el idioma elegido en config.language ("auto" = idioma del sistema).
// Al cambiar de idioma se vuelve a montar el contenido para que todos los textos se lean de nuevo.
export function I18nProvider({ children }) {
    const { config } = useConfig();
    const preference = config ? config.language : "auto";

    // Se fija durante el render para que los hijos lean ya el idioma correcto
    const language = setLanguage(preference);

    useEffect(() => {
        document.documentElement.lang = resolveLanguage(preference);
    }, [preference]);

    return <Fragment key={language}>{children}</Fragment>;
}
