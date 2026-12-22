import ThemeToggle from "./ThemeToggle";
import logo from "../images/icons/64x64.png";

// Marco de las pantallas previas a abrir la wallet: tarjeta centrada y botón de tema
export default function Layout({ title, wide, children }) {
    return (
        <div className="auth-wrap fadein">
            <ThemeToggle className="theme-toggle" />
            <div className="auth-card" style={{ maxWidth: wide ? 900 : 560 }}>
                <p className="has-text-centered mb-3">
                    <img src={logo} width={64} height={64} alt="Zent Cash" />
                </p>
                {title && <h1 className="title has-text-centered">{title}</h1>}
                <div className="box">{children}</div>
            </div>
        </div>
    );
}
