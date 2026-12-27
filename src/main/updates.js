import { app, dialog, shell } from "electron";
import { githubRepo, latestReleaseURL } from "../shared/links";

// "v4.0.1" o "4.0.1" -> [4, 0, 1]; cualquier otra cosa (prerelease, etiquetas raras) -> null
const parseVersion = value => {
    const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(value).trim());
    return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
};

const isNewer = (candidate, current) => {
    for (let i = 0; i < 3; i++) {
        if (candidate[i] !== current[i]) return candidate[i] > current[i];
    }
    return false;
};

// Avisa si hay una versión más nueva publicada en GitHub y ofrece abrir la página de descarga.
// No instala nada por su cuenta: los instaladores no están firmados.
// interactive = true: también informa cuando ya se está en la última versión o si falla la consulta.
// t: traductor del idioma activo (ver strings.js)
export const checkForUpdates = async ({ parent, interactive, t }) => {
    const box = options => {
        const win = parent && !parent.isDestroyed() ? parent : null;
        return win ? dialog.showMessageBox(win, options) : dialog.showMessageBox(options);
    };

    let release;
    try {
        const response = await fetch(latestReleaseURL, {
            headers: { Accept: "application/vnd.github+json" },
            signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
        release = await response.json();
    } catch (err) {
        if (interactive) {
            await box({
                type: "error",
                title: app.getName(),
                message: t("update_check_failed"),
                detail: err.message
            });
        }
        return;
    }

    const latest = parseVersion(release && release.tag_name);
    const current = parseVersion(app.getVersion());
    const url = release && typeof release.html_url === "string" ? release.html_url : "";

    // Solo se abre una página del propio repositorio
    if (!latest || !current || !url.startsWith(`${githubRepo}/`)) {
        if (interactive) {
            await box({ type: "error", title: app.getName(), message: t("update_read_failed") });
        }
        return;
    }

    if (!isNewer(latest, current)) {
        if (interactive) {
            await box({
                type: "info",
                title: app.getName(),
                message: t("update_latest"),
                detail: t("update_version", { version: app.getVersion() })
            });
        }
        return;
    }

    const { response } = await box({
        type: "info",
        title: t("update_available_title"),
        message: t("update_available", { tag: release.tag_name }),
        detail: t("update_running", { version: app.getVersion() }),
        buttons: [t("download"), t("later")],
        defaultId: 0,
        cancelId: 1
    });
    if (response === 0) shell.openExternal(url);
};
