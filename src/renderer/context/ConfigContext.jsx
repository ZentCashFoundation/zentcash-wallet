import { createContext, useCallback, useContext, useEffect, useState } from "react";

const ConfigContext = createContext({ config: null, update: async () => {}, refresh: async () => {} });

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
        refresh();
    }, [refresh]);

    const update = async (key, value) => {
        const next = await window.zent.config.set(key, value);
        setConfig(next);
        return next;
    };

    return <ConfigContext.Provider value={{ config, update, refresh }}>{children}</ConfigContext.Provider>;
}
