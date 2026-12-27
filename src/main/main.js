import fs from "fs";
import path from "path";
import { app, BrowserWindow, clipboard, dialog, ipcMain, Menu, Notification, shell, Tray } from "electron";
import {
    loadConfig,
    getConfig,
    setConfig,
    setConfigMany,
    getAddressBook,
    setAddressBook,
    appendLog,
    logsDirectory
} from "./storage";
import { buildMenu } from "./menu";
import { checkForUpdates } from "./updates";
import { makeTranslator, resolveLanguage } from "./strings";
import { coinNameCoingecko, explorerURL, nodeListURL, priceApiLink } from "../shared/links";
import currencies from "../shared/currencies.json";
import iconPng from "../renderer/images/icon.png";
import iconIco from "../renderer/images/icon.ico";
import trayPng from "../renderer/images/icons/64x64.png";

const isDev = process.env.NODE_ENV === "development";
const isMac = process.platform === "darwin";
const devUrl = "http://localhost:1212";

// Traductor de los textos del proceso principal (menú, diálogos, bandeja). Se recalcula en applyLanguage().
let t = makeTranslator("en");

// webpack emite los iconos junto al bundle (dist/main/assets) y aquí llega su ruta relativa
const iconPath = path.join(__dirname, process.platform === "win32" ? iconIco : iconPng);
const trayIconPath = path.join(__dirname, process.platform === "win32" ? iconIco : trayPng);

app.commandLine.appendSwitch("disable-background-timer-throttling");

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();

app.on("second-instance", () => showMainWindow());

let mainWindow = null;
let backendWindow = null;
let tray = null;
let closing = false;
let nextId = 1;
const pending = new Map();
let markReady;
const backendReady = new Promise(resolve => { markReady = resolve; });

function showMainWindow() {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
}

const callBackend = async (method, params) => {
    await backendReady;
    const id = nextId++;
    return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        backendWindow.webContents.send("backend:request", { id, method, params });
    });
};

const fromBackend = e => backendWindow && e.sender === backendWindow.webContents;
const fromMain = e => mainWindow && e.sender === mainWindow.webContents;

// Zent Cash usa 2 decimales
const atomicToHuman = atomic => (atomic / 100).toFixed(2);

const notifyIncoming = ({ amount }) => {
    if (!getConfig().notifications || !Notification.isSupported()) return;
    const notification = new Notification({
        title: app.getName(),
        body: t("notif_received", { amount: atomicToHuman(amount) }),
        icon: iconPath
    });
    notification.on("click", showMainWindow);
    notification.show();
};

ipcMain.on("backend:ready", e => { if (fromBackend(e)) markReady(); });

ipcMain.on("backend:log", (e, line) => {
    if (fromBackend(e)) appendLog(text(line).slice(0, 4000));
});

ipcMain.on("backend:response", (e, { id, result, error }) => {
    if (!fromBackend(e) || !pending.has(id)) return;
    const { resolve, reject } = pending.get(id);
    pending.delete(id);
    if (error) reject(new Error(error)); else resolve(result);
});

ipcMain.on("backend:event", (e, type, data) => {
    if (!fromBackend(e)) return;
    if (type === "incomingTransaction") {
        notifyIncoming(data);
        return;
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("backend:event", type, data);
    }
});

const guard = handler => (e, ...args) => {
    if (!fromMain(e)) throw new Error("Unauthorized sender");
    return handler(e, ...args);
};

// Los argumentos vienen de la interfaz: nunca se confía en su forma ni en sus tipos
const arg = p => (p && typeof p === "object" ? p : {});
const text = v => (v === undefined || v === null ? "" : String(v));

const daemonInfo = () => {
    const { daemonHost, daemonPort, scanCoinbaseTransactions, enableAutoOptimization, logLevel } = getConfig();
    return {
        daemonHost,
        daemonPort,
        options: { scanCoinbaseTransactions, enableAutoOptimization, logLevel }
    };
};

const isInside = (parent, child) => {
    const relative = path.relative(parent, child);
    return relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative);
};

// Pregunta dónde guardar la wallet. La ruta la decide el usuario aquí, no la interfaz
const askSavePath = async () => {
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
        defaultPath: app.getPath("documents"),
        filters: [{ name: t("filter_zent_wallet"), extensions: ["wallet"] }]
    });
    if (canceled || !filePath) return { canceled: true };
    const file = path.extname(filePath) ? filePath : `${filePath}.wallet`;
    // El instalador de Windows borra el directorio de instalación al actualizar
    if (app.isPackaged && isInside(path.dirname(process.execPath), path.resolve(file))) {
        return { installDir: true };
    }
    return { file };
};

const saveThrough = async (method, params) => {
    const picked = await askSavePath();
    if (picked.canceled) return { ok: false, canceled: true };
    if (picked.installDir) return { ok: false, code: "INSTALL_DIR" };
    const result = await callBackend(method, { ...params, ...daemonInfo(), walletFile: picked.file });
    if (result.ok) setConfig("walletFile", picked.file);
    return result;
};

ipcMain.handle("config:get", guard(() => getConfig()));

ipcMain.handle("config:set", guard((_e, key, value) => afterConfigChange(setConfig(String(key), value))));

ipcMain.handle("config:setMany", guard((_e, values) => afterConfigChange(setConfigMany(arg(values)))));

// Precio de la moneda en una divisa (CoinGecko). Se pide aquí, no desde la interfaz, y se cachea un minuto.
const priceCache = new Map();

ipcMain.handle("price:get", guard(async (_e, p) => {
    const ticker = text(arg(p).ticker).toLowerCase();
    if (!currencies.some(c => c.ticker === ticker)) return { ok: false };
    const cached = priceCache.get(ticker);
    if (cached && Date.now() - cached.time < 60 * 1000) return { ok: true, price: cached.price };
    try {
        const response = await fetch(`${priceApiLink}?ids=${coinNameCoingecko}&vs_currencies=${ticker}`, {
            signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) return cached ? { ok: true, price: cached.price } : { ok: false };
        const data = await response.json();
        const price = data && data[coinNameCoingecko] && data[coinNameCoingecko][ticker];
        if (typeof price !== "number" || !Number.isFinite(price)) {
            return cached ? { ok: true, price: cached.price } : { ok: false };
        }
        priceCache.set(ticker, { price, time: Date.now() });
        return { ok: true, price };
    } catch {
        return cached ? { ok: true, price: cached.price } : { ok: false };
    }
}));

ipcMain.handle("addressBook:get", guard(() => getAddressBook()));

ipcMain.handle("addressBook:set", guard((_e, list) => setAddressBook(list)));

ipcMain.handle("clipboard:write", guard((_e, value) => clipboard.writeText(text(value))));

ipcMain.handle("dialog:openWallet", guard(async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
        properties: ["openFile"],
        filters: [
            { name: t("filter_wallet"), extensions: ["wallet"] },
            { name: t("filter_all"), extensions: ["*"] }
        ]
    });
    return canceled ? null : filePaths[0];
}));

ipcMain.handle("wallet:open", guard((_e, p) =>
    callBackend("open", {
        walletFile: getConfig().walletFile,
        password: text(arg(p).password),
        ...daemonInfo()
    })
));

ipcMain.handle("wallet:close", guard(() => callBackend("close")));

ipcMain.handle("wallet:status", guard(() => callBackend("status")));

ipcMain.handle("wallet:prepareTransaction", guard((_e, p) => {
    const q = arg(p);
    return callBackend("prepareTransaction", {
        address: text(q.address).trim(),
        amount: Number(q.amount),
        paymentID: text(q.paymentID).trim(),
        sendAll: q.sendAll === true
    });
}));

ipcMain.handle("wallet:sendPrepared", guard((_e, p) =>
    callBackend("sendPrepared", { hash: text(arg(p).hash) })
));

ipcMain.handle("wallet:cancelPrepared", guard((_e, p) =>
    callBackend("cancelPrepared", { hash: text(arg(p).hash) })
));

ipcMain.handle("wallet:transactions", guard((_e, p) =>
    callBackend("transactions", {
        count: Math.min(Math.max(parseInt(arg(p).count, 10) || 50, 1), 1000)
    })
));

ipcMain.handle("wallet:createIntegratedAddress", guard((_e, p) =>
    callBackend("createIntegratedAddress", { paymentID: text(arg(p).paymentID).trim() })
));

ipcMain.handle("wallet:searchTransactions", guard((_e, p) =>
    callBackend("searchTransactions", { query: text(arg(p).query).trim().slice(0, 128) })
));

ipcMain.handle("wallet:validateAddress", guard((_e, p) =>
    callBackend("validateAddress", {
        address: text(arg(p).address).trim(),
        paymentID: text(arg(p).paymentID).trim()
    })
));

// ---- Ajustes ----

ipcMain.handle("nodes:list", guard(async () => {
    try {
        const response = await fetch(nodeListURL, { signal: AbortSignal.timeout(10000) });
        if (!response.ok) return { ok: false };
        const data = await response.json();
        const nodes = (Array.isArray(data.nodes) ? data.nodes : [])
            .filter(n => n && n.online !== false && typeof n.url === "string" && Number.isInteger(n.port))
            .map(n => ({
                name: String(n.name || n.url),
                host: n.url,
                port: n.port,
                ssl: n.ssl === true,
                fee: Number(n.fee) || 0
            }));
        return { ok: true, nodes };
    } catch {
        return { ok: false };
    }
}));

const validHost = h => typeof h === "string" && h.length > 0 && h.length <= 253 && /^[A-Za-z0-9.-]+$/.test(h);

ipcMain.handle("wallet:nodeInfo", guard(() => callBackend("nodeInfo")));

ipcMain.handle("wallet:changeNode", guard(async (_e, p) => {
    const host = text(arg(p).host).trim();
    const port = Number(arg(p).port);
    if (!validHost(host) || !Number.isInteger(port) || port < 1 || port > 65535) {
        return { ok: false, code: "INVALID_NODE" };
    }
    const result = await callBackend("changeNode", { host, port });
    if (result.ok) {
        setConfig("daemonHost", host);
        setConfig("daemonPort", port);
    }
    return result;
}));

ipcMain.handle("wallet:rescan", guard((_e, p) =>
    callBackend("rescan", { height: text(arg(p).height) })
));

const walletOptions = {
    scanCoinbaseTransactions: "boolean",
    enableAutoOptimization: "boolean",
    logLevel: "string"
};

ipcMain.handle("wallet:setOption", guard(async (_e, p) => {
    const { name, value } = arg(p);
    if (!Object.prototype.hasOwnProperty.call(walletOptions, name) || typeof value !== walletOptions[name]) {
        return { ok: false, error: "Invalid option" };
    }
    const result = await callBackend("setOption", { name, value });
    if (result.ok) setConfig(name, value);
    return result;
}));

ipcMain.handle("wallet:backupKeys", guard((_e, p) =>
    callBackend("backupKeys", { password: text(arg(p).password) })
));

ipcMain.handle("wallet:changePassword", guard((_e, p) =>
    callBackend("changePassword", {
        currentPassword: text(arg(p).currentPassword),
        newPassword: text(arg(p).newPassword)
    })
));

// ---- Crear e importar ----

ipcMain.handle("wallet:generate", guard(() => callBackend("generateWallet", daemonInfo())));

ipcMain.handle("wallet:verifySeed", guard((_e, p) =>
    callBackend("verifySeed", { seed: text(arg(p).seed) })
));

ipcMain.handle("wallet:saveNew", guard((_e, p) =>
    saveThrough("saveNewWallet", { password: text(arg(p).password) })
));

ipcMain.handle("wallet:discardNew", guard(() => callBackend("discardNew")));

ipcMain.handle("wallet:importSeed", guard((_e, p) =>
    saveThrough("importFromSeed", {
        seed: text(arg(p).seed),
        scanHeight: text(arg(p).scanHeight),
        password: text(arg(p).password)
    })
));

ipcMain.handle("wallet:importKeys", guard((_e, p) =>
    saveThrough("importFromKeys", {
        privateSpendKey: text(arg(p).privateSpendKey),
        privateViewKey: text(arg(p).privateViewKey),
        scanHeight: text(arg(p).scanHeight),
        password: text(arg(p).password)
    })
));

// ---- Acciones del menú ----

const notice = (type, message) =>
    dialog.showMessageBox(mainWindow, { type, title: app.getName(), message });

const sendToUi = action => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    showMainWindow();
    mainWindow.webContents.send("menu:action", action);
};

const csvCell = value => {
    const s = value === undefined || value === null ? "" : String(value);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const toCsv = transactions => {
    const rows = [["Date (UTC)", "Block", "Hash", "Amount", "Fee", "Payment ID"]];
    transactions.forEach(tx => {
        rows.push([
            tx.timestamp ? new Date(tx.timestamp * 1000).toISOString() : "",
            tx.blockHeight || "",
            tx.hash,
            atomicToHuman(tx.amount),
            atomicToHuman(tx.fee),
            tx.paymentID || ""
        ]);
    });
    return `${rows.map(row => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
};

const zoom = delta => {
    if (!mainWindow) return;
    const { webContents } = mainWindow;
    webContents.setZoomLevel(delta === 0 ? 0 : webContents.getZoomLevel() + delta);
};

const menuActions = {
    open: () => sendToUi("open"),
    newWallet: () => sendToUi("new"),
    restoreSeed: () => sendToUi("restoreSeed"),
    restoreKeys: () => sendToUi("restoreKeys"),
    lock: () => sendToUi("lock"),
    password: () => sendToUi("password"),
    backup: () => sendToUi("backup"),
    donate: () => sendToUi("donate"),
    checkUpdates: () => checkForUpdates({ parent: mainWindow, interactive: true, t }),
    openLogs: () => shell.openPath(logsDirectory),
    closeWindow: () => mainWindow && mainWindow.close(),
    zoomIn: () => zoom(0.5),
    zoomOut: () => zoom(-0.5),
    zoomDefault: () => zoom(0),

    save: async () => {
        const result = await callBackend("saveNow");
        if (result.ok) await notice("info", t("saved_ok"));
        else await notice("error", result.error || t("not_saved"));
    },

    saveCopy: async () => {
        const { open } = await callBackend("status");
        if (!open) {
            await notice("error", t("open_wallet_first"));
            return;
        }
        const picked = await askSavePath();
        if (picked.canceled) return;
        if (picked.installDir) {
            await notice("error", t("no_save_install_dir"));
            return;
        }
        const result = await callBackend("saveCopy", { walletFile: picked.file });
        if (result.ok) await notice("info", t("copy_saved", { path: picked.file }));
        else await notice("error", t("copy_failed"));
    },

    exportCsv: async () => {
        const result = await callBackend("exportTransactions");
        if (!result.ok) {
            await notice("error", result.error || t("export_failed"));
            return;
        }
        const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
            defaultPath: path.join(app.getPath("documents"), "transactions.csv"),
            filters: [{ name: t("filter_csv"), extensions: ["csv"] }]
        });
        if (canceled || !filePath) return;
        try {
            fs.writeFileSync(filePath, toCsv(result.transactions));
            await notice("info", t("export_ok", { path: filePath }));
        } catch (err) {
            await notice("error", t("export_error", { error: err.message }));
        }
    }
};

// ---- Ventanas ----

const lockDown = (win, allowExternal) => {
    win.webContents.on("will-navigate", e => e.preventDefault());
    win.webContents.setWindowOpenHandler(({ url }) => {
        if (allowExternal && url.startsWith("https://")) shell.openExternal(url);
        return { action: "deny" };
    });
};

// Menú contextual (clic derecho): cortar, copiar, pegar y buscar un hash en el explorador
const attachContextMenu = win => {
    win.webContents.on("context-menu", (_e, params) => {
        const selection = params.selectionText.trim();
        const template = [];
        if (/^[0-9a-fA-F]{64}$/.test(selection)) {
            template.push({
                label: t("ctx_search_hash"),
                click: () =>
                    shell.openExternal(
                        `${explorerURL}/?hash=${encodeURIComponent(selection)}#blockchain_transaction`
                    )
            });
        }
        if (params.isEditable) {
            template.push({ role: "cut" }, { role: "copy" }, { role: "paste" }, { role: "selectAll" });
        } else if (selection) {
            template.push({ role: "copy" });
        }
        if (isDev) {
            template.push(
                { type: "separator" },
                { label: "Inspect element", click: () => win.webContents.inspectElement(params.x, params.y) }
            );
        }
        if (template.length > 0) Menu.buildFromTemplate(template).popup({ window: win });
    });
};

const createBackendWindow = () => {
    backendWindow = new BrowserWindow({
        show: false,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            backgroundThrottling: false
        }
    });
    lockDown(backendWindow, false);
    backendWindow.loadFile(path.join(__dirname, "../backend/backend.html"));
};

const createMainWindow = () => {
    mainWindow = new BrowserWindow({
        title: `${app.getName()} v${app.getVersion()}`,
        width: 1250,
        height: 700,
        minWidth: 900,
        minHeight: 500,
        show: false,
        icon: iconPath,
        backgroundColor: getConfig().darkMode ? "#363636" : "#ffffff",
        webPreferences: {
            preload: path.join(__dirname, "../preload/preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true
        }
    });
    lockDown(mainWindow, true);
    attachContextMenu(mainWindow);
    // Se conserva el título con la versión en vez del <title> de la página
    mainWindow.on("page-title-updated", e => e.preventDefault());
    mainWindow.once("ready-to-show", () => mainWindow.show());

    // Cerrar la ventana la oculta (macOS siempre; Windows y Linux si "close to tray" está activo)
    mainWindow.on("close", e => {
        if (closing) return;
        if (isMac || getConfig().minimizeToTray) {
            e.preventDefault();
            mainWindow.hide();
        }
    });
    mainWindow.on("closed", () => { mainWindow = null; app.quit(); });

    if (isDev) mainWindow.loadURL(devUrl);
    else mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
};

// Menú de la bandeja del sistema (en el idioma activo)
const buildTrayMenu = () =>
    Menu.buildFromTemplate([
        { label: t("tray_show"), click: showMainWindow },
        { label: t("tray_quit"), click: () => app.quit() }
    ]);

const createTray = () => {
    if (isMac) return;
    tray = new Tray(trayIconPath);
    tray.setToolTip(app.getName());
    tray.setContextMenu(buildTrayMenu());
    tray.on("click", showMainWindow);
};

// Calcula el idioma efectivo (config.language o, en automático, el del sistema) y, si ha cambiado,
// reconstruye el menú de la aplicación y el de la bandeja.
let appliedLanguage = null;
const applyLanguage = () => {
    const language = resolveLanguage(getConfig().language, app.getLocale());
    if (language === appliedLanguage) return;
    appliedLanguage = language;
    t = makeTranslator(language);
    Menu.setApplicationMenu(
        buildMenu({
            actions: menuActions,
            version: `v${app.getVersion()}`,
            productName: app.getName(),
            isDev,
            t
        })
    );
    if (tray) tray.setContextMenu(buildTrayMenu());
};

const afterConfigChange = config => {
    applyLanguage();
    return config;
};

// Guarda la wallet antes de salir
app.on("before-quit", async e => {
    if (closing || !backendWindow) return;
    e.preventDefault();
    closing = true;
    try {
        await Promise.race([callBackend("close"), new Promise(r => setTimeout(r, 8000))]);
    } finally {
        app.quit();
    }
});

// macOS: al hacer clic en el icono del dock se vuelve a mostrar la ventana
app.on("activate", showMainWindow);

app.whenReady().then(() => {
    if (!gotLock) return;
    loadConfig();
    applyLanguage();
    createTray();
    createBackendWindow();
    createMainWindow();

    // Aviso silencioso de nuevas versiones unos segundos después de arrancar (no en desarrollo)
    if (!isDev) {
        setTimeout(() => checkForUpdates({ parent: mainWindow, interactive: false, t }), 5000);
    }
});
