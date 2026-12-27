import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useMatch, useNavigate } from "react-router-dom";
import il8n from "../i18n";
import { useWallet } from "../context/WalletContext";
import { useConfig } from "../context/ConfigContext";
import { usePrice } from "../context/PriceContext";
import ThemeToggle from "./ThemeToggle";
import logo from "../images/icons/32x32.png";

function NavTab({ to, icon, children }) {
    const active = useMatch(to);
    return (
        <Link className={`navbar-item${active ? " is-active" : ""}`} to={to}>
            <span className="icon">
                <i className={`fas ${icon}`} />
            </span>
            <span>{children}</span>
        </Link>
    );
}

// Marco de las pantallas con la wallet abierta: barra superior, contenido y barra de estado
export default function AppLayout() {
    const navigate = useNavigate();
    const location = useLocation();
    const { balance, sync, reset } = useWallet();
    const { config } = useConfig();
    const { primary } = usePrice();
    const [ready, setReady] = useState(false);
    const [query, setQuery] = useState("");
    const lockRef = useRef(null);

    const search = e => {
        e.preventDefault();
        const term = query.trim();
        if (term !== "") navigate("/search", { state: { query: term } });
    };

    // Comprueba que hay una wallet abierta (por ejemplo tras recargar la ventana en desarrollo).
    // Si la hay, el backend vuelve a enviar su estado.
    useEffect(() => {
        window.zent.wallet.status().then(status => {
            if (status.open) setReady(true);
            else navigate("/", { replace: true });
        });
    }, [navigate]);

    const lock = async () => {
        await window.zent.wallet.close();
        reset();
        navigate("/login");
    };
    lockRef.current = lock;

    // Bloqueo automático por inactividad
    const autoLock = Boolean(config && config.autoLockEnabled);
    const autoLockMinutes = config ? config.autoLockInterval : 0;
    useEffect(() => {
        if (!ready || !autoLock || !(autoLockMinutes >= 1)) return undefined;
        const limit = autoLockMinutes * 60 * 1000;
        const expire = () => lockRef.current();
        let timer = setTimeout(expire, limit);
        const restart = () => {
            clearTimeout(timer);
            timer = setTimeout(expire, limit);
        };
        const events = ["mousemove", "mousedown", "keydown", "wheel", "touchstart"];
        events.forEach(name => window.addEventListener(name, restart, { passive: true }));
        return () => {
            clearTimeout(timer);
            events.forEach(name => window.removeEventListener(name, restart));
        };
    }, [ready, autoLock, autoLockMinutes]);

    if (!ready) return null;

    const known = sync && sync[2] > 0;
    const percent = known ? Math.min(100, Math.floor((sync[0] / sync[2]) * 100)) : 0;
    const synced = known && sync[0] >= sync[2] - 1;

    return (
        <div className="app-shell">
            <nav className="navbar app-navbar" role="navigation">
                <div className="navbar-brand">
                    <span className="navbar-item brand-name">
                        <img src={logo} width={28} height={28} alt="" className="mr-2" />
                        Zent Cash
                    </span>
                </div>
                <div className="navbar-menu is-active">
                    <div className="navbar-start">
                        <NavTab to="/home" icon="fa-wallet">
                            {il8n.wallet}
                        </NavTab>
                        <NavTab to="/send" icon="fa-paper-plane">
                            {il8n.send}
                        </NavTab>
                        <NavTab to="/receive" icon="fa-inbox">
                            {il8n.receive}
                        </NavTab>
                        <NavTab to="/addressbook" icon="fa-address-book">
                            {il8n.nav_address_book}
                        </NavTab>
                        <NavTab to="/settings" icon="fa-cog">
                            {il8n.nav_settings}
                        </NavTab>
                    </div>
                    <div className="navbar-end">
                        <div className="navbar-item">
                            <form onSubmit={search}>
                                <div className="control has-icons-left">
                                    <input
                                        className="input is-small"
                                        style={{ width: "11rem" }}
                                        placeholder={il8n.search_placeholder}
                                        value={query}
                                        onChange={e => setQuery(e.target.value)}
                                    />
                                    <span className="icon is-small is-left">
                                        <i className="fas fa-search" />
                                    </span>
                                </div>
                            </form>
                        </div>
                        <div className="navbar-item">
                            <ThemeToggle />
                        </div>
                        <div className="navbar-item">
                            <button className="button is-small" onClick={lock}>
                                <span className="icon">
                                    <i className="fas fa-lock" />
                                </span>
                                <span>{il8n.back_to_login}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="app-main fadein">
                <div className="container">
                    {/* La clave fuerza a recrear la pantalla en cada navegación, incluso a la misma ruta con otro estado */}
                    <div key={location.key}>
                        <Outlet />
                    </div>
                </div>
            </main>

            <footer className="app-statusbar">
                <span>
                    {il8n.balance_colon} <b>{balance ? primary(balance[0]) : "..."}</b>
                </span>
                <progress className={`progress is-small ${synced ? "is-success" : "is-info"}`} value={percent} max="100" />
                <span>
                    <span className="icon">
                        <i className={`fas ${synced ? "fa-check-circle has-text-success" : "fa-sync fa-spin"}`} />
                    </span>
                    {sync ? `${sync[0]} / ${sync[2]} (${percent}%)` : "..."}
                </span>
            </footer>
        </div>
    );
}
