import { useMemo } from "react";
import il8n from "../../i18n";
import { useConfig } from "../../context/ConfigContext";
import { useTheme } from "../../context/ThemeContext";

export default function DisplaySettings() {
    const { config, update } = useConfig();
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

    return (
        <div>
            <div className="field">
                <label className="checkbox">
                    <input type="checkbox" checked={dark} onChange={toggle} /> {il8n.enable_dark_mode}
                </label>
            </div>

            <div className="field mt-5">
                <label className="label">Time zone</label>
                <div className="select is-fullwidth">
                    <select value={config.selectedTimeZone} onChange={e => update("selectedTimeZone", e.target.value)}>
                        <option value="local">Local (system)</option>
                        {zones.map(zone => (
                            <option key={zone} value={zone}>
                                {zone}
                            </option>
                        ))}
                    </select>
                </div>
                <p className="help">Used for the dates in your transaction history.</p>
            </div>
        </div>
    );
}
