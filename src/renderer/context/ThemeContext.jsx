import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext({ dark: false, toggle: () => {} });

export const useTheme = () => useContext(ThemeContext);

// Lee darkMode de la configuración, lo aplica a <html> y lo guarda al cambiarlo
export function ThemeProvider({ children }) {
    const [dark, setDark] = useState(null);

    useEffect(() => {
        window.zent.config
            .get()
            .then(config => setDark(Boolean(config.darkMode)))
            .catch(() => setDark(false));
    }, []);

    useEffect(() => {
        if (dark === null) return;
        document.documentElement.dataset.theme = dark ? "dark" : "light";
    }, [dark]);

    const toggle = () => {
        const next = !dark;
        setDark(next);
        window.zent.config.set("darkMode", next).catch(() => {});
    };

    return <ThemeContext.Provider value={{ dark: Boolean(dark), toggle }}>{children}</ThemeContext.Provider>;
}
