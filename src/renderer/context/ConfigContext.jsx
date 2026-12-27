import { createContext, useCallback, useContext, useEffect, useState } from "react";

const ConfigContext = createContext({
    config: null,
    update: async () => {},
    updateMany: async () => {},
    refresh: async () => {}
});

export const useConfig = () => useContext(ConfigContext);

// Copia en la interfaz de config.json (la fuente de verdad es el proceso principal)
export function ConfigProvider({ children }) {
    const [config, setConfig] = useState(null);

    const refresh = useCallback(async () => {
        const current = await window.zent.config.get();
        setConfig(current);
        return current;
    }, []);

    useEffect(() => {
        // Si falla, config queda en null y cada pantalla ya lo contempla; Entry muestra el error al usuario
        refresh().catch(() => {});
    }, [refresh]);

    const update = async (key, value) => {
        const next = await window.zent.config.set(key, value);
        setConfig(next);
        return next;
    };

    const updateMany = async values => {
        const next = await window.zent.config.setMany(values);
        setConfig(next);
        return next;
    };

    return <ConfigContext.Provider value={{ config, update, updateMany, refresh }}>{children}</ConfigContext.Provider>;
}
