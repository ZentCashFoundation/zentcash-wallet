import il8n from "../i18n";
import { useTheme } from "../context/ThemeContext";

export default function ThemeToggle({ className = "" }) {
    const { dark, toggle } = useTheme();
    const label = dark ? il8n.enable_light_mode : il8n.enable_dark_mode;
    return (
        <button type="button" className={`button is-small ${className}`} onClick={toggle} title={label} aria-label={label}>
            <span className="icon">
                <i className={`fas ${dark ? "fa-sun" : "fa-moon"}`} />
            </span>
        </button>
    );
}
