import il8n from "../../i18n";
import { useConfig } from "../../context/ConfigContext";

export default function PlatformSettings() {
    const { config, update } = useConfig();
    if (!config) return null;

    const isMac = window.zent.platform === "darwin";

    return (
        <div>
            {!isMac && (
                <div className="field">
                    <label className="checkbox">
                        <input
                            type="checkbox"
                            checked={config.minimizeToTray}
                            onChange={e => update("minimizeToTray", e.target.checked)}
                        />{" "}
                        {config.minimizeToTray ? il8n.disable_close_to_tray : il8n.enable_close_to_tray}
                    </label>
                    <p className="help">Closing the window keeps the wallet running in the system tray.</p>
                </div>
            )}

            <div className="field">
                <label className="checkbox">
                    <input
                        type="checkbox"
                        checked={config.notifications}
                        onChange={e => update("notifications", e.target.checked)}
                    />{" "}
                    Notifications when you receive funds
                </label>
            </div>
        </div>
    );
}
