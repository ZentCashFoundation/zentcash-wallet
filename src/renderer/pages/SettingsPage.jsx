import { useState } from "react";
import { useLocation } from "react-router-dom";
import NodeSettings from "./settings/NodeSettings";
import WalletSettings from "./settings/WalletSettings";
import DisplaySettings from "./settings/DisplaySettings";
import SecuritySettings from "./settings/SecuritySettings";
import PlatformSettings from "./settings/PlatformSettings";

const platformNames = { win32: "Windows", darwin: "macOS", linux: "Linux" };

const tabs = [
    { id: "node", label: "Node", icon: "fa-network-wired", Component: NodeSettings },
    { id: "wallet", label: "Wallet", icon: "fa-wallet", Component: WalletSettings },
    { id: "display", label: "Display", icon: "fa-desktop", Component: DisplaySettings },
    { id: "security", label: "Security", icon: "fa-shield-alt", Component: SecuritySettings },
    {
        id: "platform",
        label: platformNames[window.zent.platform] || "System",
        icon: "fa-laptop",
        Component: PlatformSettings
    }
];

export default function SettingsPage() {
    // Desde el menú de la aplicación se puede abrir directamente una pestaña (p. ej. Wallet > Backup)
    const { state } = useLocation();
    const [active, setActive] = useState(tabs.some(tab => tab.id === (state && state.tab)) ? state.tab : "node");
    const { Component } = tabs.find(tab => tab.id === active);

    return (
        <div className="columns">
            <div className="column is-one-quarter">
                <aside className="menu">
                    <p className="menu-label">Settings</p>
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
                                    <span>{tab.label}</span>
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
