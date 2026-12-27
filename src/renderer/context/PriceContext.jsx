import { createContext, useContext, useEffect, useState } from "react";
import { useConfig } from "./ConfigContext";
import { atomicToHuman } from "../utils/amounts";

const PriceContext = createContext({
    price: null,
    primary: atomic => atomicToHuman(atomic),
    secondary: () => null,
    fiat: () => null,
    toggle: () => {},
    canToggle: false
});

export const usePrice = () => useContext(PriceContext);

// Precio de la moneda en la divisa elegida, que se refresca cada minuto, y formato de importes.
// "primary" es la forma en que el usuario quiere ver los importes (ZTC o divisa) y "secondary" la otra.
export function PriceProvider({ children }) {
    const { config, update } = useConfig();
    const [price, setPrice] = useState(null);
    const ticker = config ? config.selectedFiat : null;

    useEffect(() => {
        if (!ticker) return undefined;
        let active = true;
        const load = () =>
            window.zent.price
                .get(ticker)
                .then(result => {
                    if (active) setPrice(result.ok ? result.price : null);
                })
                .catch(() => {});
        setPrice(null);
        load();
        const timer = setInterval(load, 60 * 1000);
        return () => {
            active = false;
            clearInterval(timer);
        };
    }, [ticker]);

    const fiat = atomic => {
        if (price === null || !config) return null;
        const digits = config.fiatDecimals;
        const text = (price * (atomic / 100)).toLocaleString("en-US", {
            minimumFractionDigits: digits,
            maximumFractionDigits: digits
        });
        return config.symbolLocation === "suffix" ? `${text}${config.fiatSymbol}` : `${config.fiatSymbol}${text}`;
    };

    const ztc = atomic => `${atomicToHuman(atomic)} ZTC`;

    const showFiat = Boolean(config) && config.displayCurrency === "fiat" && price !== null;
    const primary = atomic => (showFiat ? fiat(atomic) : ztc(atomic));
    const secondary = atomic => (showFiat ? ztc(atomic) : fiat(atomic));

    const toggle = () => {
        if (config && price !== null) update("displayCurrency", config.displayCurrency === "fiat" ? "ZTC" : "fiat");
    };

    return (
        <PriceContext.Provider value={{ price, primary, secondary, fiat, toggle, canToggle: price !== null }}>
            {children}
        </PriceContext.Provider>
    );
}
