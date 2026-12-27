import donateInfo from "../donateInfo.json";
import il8n from "../i18n";
import { discordURL, githubRepo } from "../../shared/links";

// Índice de la búsqueda global. Cada entrada lleva a una ruta (con estado opcional) o a un enlace externo.
// Es el settings.json de la billetera antigua adaptado a las pestañas de la nueva.
// Los textos se leen al llamar a la función, no al importar el módulo, para que sigan el idioma activo.
// "keywords" son palabras clave en inglés que también encuentran la entrada.
const entries = [
    { id: "node_settings", keywords: "", to: "/settings", state: { tab: "node" } },
    { id: "remote_node", keywords: "", to: "/settings", state: { tab: "node" } },
    { id: "wallet_settings", keywords: "", to: "/settings", state: { tab: "wallet" } },
    { id: "rescan", keywords: "", to: "/settings", state: { tab: "wallet" } },
    { id: "coinbase", keywords: "", to: "/settings", state: { tab: "wallet" } },
    { id: "loglevel", keywords: "", to: "/settings", state: { tab: "wallet" } },
    { id: "display_settings", keywords: "", to: "/settings", state: { tab: "display" } },
    { id: "currency", keywords: "fiat price", to: "/settings", state: { tab: "display" } },
    { id: "darkmode", keywords: "theme", to: "/settings", state: { tab: "display" } },
    { id: "language", keywords: "idioma sprache langue", to: "/settings", state: { tab: "display" } },
    { id: "security_settings", keywords: "", to: "/settings", state: { tab: "security" } },
    { id: "autolock_interval", keywords: "", to: "/settings", state: { tab: "security" } },
    { id: "autolock_toggle", keywords: "", to: "/settings", state: { tab: "security" } },
    { id: "password", keywords: "change password", to: "/settings", state: { tab: "security" } },
    { id: "backup", keywords: "key seed back up paper wallet", to: "/settings", state: { tab: "security" } },
    { id: "os_settings", keywords: "windows macos linux", to: "/settings", state: { tab: "platform" } },
    { id: "tray", keywords: "", to: "/settings", state: { tab: "platform" } },
    { id: "notifications", keywords: "", to: "/settings", state: { tab: "platform" } },
    { id: "addressbook", keywords: "contacts", to: "/addressbook" },
    { id: "support", keywords: "help", href: discordURL },
    { id: "about", keywords: "", href: `${githubRepo}#readme` },
    { id: "bug", keywords: "error", href: `${githubRepo}/issues` },
    { id: "feature", keywords: "", href: `${githubRepo}/issues` },
    {
        id: "donate",
        keywords: "donate developer",
        to: "/send",
        state: { address: donateInfo.address, paymentID: donateInfo.paymentID }
    }
];

export const searchIndex = () =>
    entries.map(entry => ({
        ...entry,
        name: il8n[`search_${entry.id}_name`],
        description: il8n[`search_${entry.id}_desc`]
    }));

export const searchSettings = query => {
    const term = query.trim().toLowerCase();
    if (term === "") return [];
    return searchIndex().filter(entry =>
        [entry.name, entry.description, entry.keywords].some(value => value.toLowerCase().includes(term))
    );
};
