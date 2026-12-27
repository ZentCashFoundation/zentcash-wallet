import { useMemo } from "react";
import il8n, { languageCodes, languageNames } from "../../i18n";
import { useConfig } from "../../context/ConfigContext";
import { useTheme } from "../../context/ThemeContext";
import currencies from "../../../shared/currencies.json";

export default function DisplaySettings() {
    const { config, update, updateMany } = useConfig();
    const { dark, toggle } = useTheme();

    // Zonas horarias IANA que conoce el motor de Chromium de Electron
    const zones = useMemo(() => {
        try {
            return Intl.supportedValuesOf("timeZone");
        } catch {
            return [];
        }
    }, []);

    if (!config) return null;

    const changeFiat = e => {
        const currency = currencies.find(c => c.ticker === e.target.value);
        if (currency) {
            updateMany({
                selectedFiat: currency.ticker,
                fiatSymbol: currency.symbol,
                symbolLocation: currency.symbolLocation,
                fiatDecimals: currency.decimals
            });
        }
    };

    return (
        <div>
            <div className="field">
                <label className="label">{il8n.language}</label>
                <div className="select is-fullwidth">
                    <select value={config.language} onChange={e => update("language", e.target.value)}>
                        <option value="auto">{il8n.language_auto}</option>
                        {languageCodes.map(code => (
                            <option key={code} value={code}>
                                {languageNames[code]}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="field mt-5">
                <label className="checkbox">
                    <input type="checkbox" checked={dark} onChange={toggle} /> {il8n.enable_dark_mode}
                </label>
            </div>

            <div className="field mt-5">
                <label className="label">{il8n.alt_currency}</label>
                <div className="select is-fullwidth">
                    <select value={config.selectedFiat} onChange={changeFiat}>
                        {currencies.map(currency => (
                            <option key={currency.ticker} value={currency.ticker}>
                                {currency.symbol} {currency.ticker.toUpperCase()} - {currency.coinName}
                            </option>
                        ))}
                    </select>
                </div>
                <p className="help">{il8n.alt_currency_help}</p>
            </div>

            <div className="field mt-5">
                <label className="label">{il8n.time_zone}</label>
                <div className="select is-fullwidth">
                    <select value={config.selectedTimeZone} onChange={e => update("selectedTimeZone", e.target.value)}>
                        <option value="local">{il8n.time_zone_local}</option>
                        {zones.map(zone => (
                            <option key={zone} value={zone}>
                                {zone}
                            </option>
                        ))}
                    </select>
                </div>
                <p className="help">{il8n.time_zone_help}</p>
            </div>
        </div>
    );
}
