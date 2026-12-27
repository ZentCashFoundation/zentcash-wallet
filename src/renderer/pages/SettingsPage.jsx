import { useState } from "react";
import { useLocation } from "react-router-dom";
import il8n from "../i18n";
import NodeSettings from "./settings/NodeSettings";
import WalletSettings from "./settings/WalletSettings";
import DisplaySettings from "./settings/DisplaySettings";
import SecuritySettings from "./settings/SecuritySettings";
import PlatformSettings from "./settings/PlatformSettings";

const platformNames = { win32: "Windows", darwin: "macOS", linux: "Linux" };

// labelKey: clave de traducción (se lee al renderizar para seguir el idioma activo)
const tabs = [
    { id: "node", labelKey: "settings_node", icon: "fa-network-wired", Component: NodeSettings },
    { id: "wallet", labelKey: "settings_wallet", icon: "fa-wallet", Component: WalletSettings },
    { id: "display", labelKey: "settings_display", icon: "fa-desktop", Component: DisplaySettings },
    { id: "security", labelKey: "settings_security", icon: "fa-shield-alt", Component: SecuritySettings },
    { id: "platform", labelKey: null, icon: "fa-laptop", Component: PlatformSettings }
];

export default function SettingsPage() {
    // Desde el menú de la aplicación se puede abrir directamente una pestaña (p. ej. Wallet > Backup)
    const { state } = useLocation();
    const [active, setActive] = useState(tabs.some(tab => tab.id === (state && state.tab)) ? state.tab : "node");
    const { Component } = tabs.find(tab => tab.id === active);

    const label = tab => (tab.labelKey ? il8n[tab.labelKey] : platformNames[window.zent.platform] || il8n.platform_system);

    return (
        <div className="columns">
            <div className="column is-one-quarter">
                <aside className="menu">
                    <p className="menu-label">{il8n.settings}</p>
                    <ul className="menu-list">
                        {tabs.map(tab => (
                            <li key={tab.id}>
                                <a
                                    className={`menu-link${active === tab.id ? " is-active" : ""}`}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => setActive(tab.id)}
                                    onKeyDown={e => e.key === "Enter" && setActive(tab.id)}
                                >
                                    <span className="icon">
                                        <i className={`fas ${tab.icon}`} />
                                    </span>
                                    <span>{label(tab)}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </aside>
            </div>
            <div className="column">
                <div className="box">
                    <Component />
                </div>
            </div>
        </div>
    );
}
