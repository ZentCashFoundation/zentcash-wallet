import { Menu, shell } from "electron";
import { discordURL, githubRepo } from "../shared/links";

const link = (label, url) => ({ label, click: () => shell.openExternal(url) });

// Menú "Ecosystem". Respecto a la antigua se han quitado las entradas sin URL (Nodes, Merchants),
// las de hardware wallet pendientes y el enlace de iOS, que apuntaba a Google Play.
// Los nombres propios (carteras, pools, redes) no se traducen; sí las categorías.
const ecosystem = t => {
    const official = name => `${name} (${t("official")})`;
    return {
        label: t("ecosystem"),
        submenu: [
            link(t("website"), "https://www.zent.cash/"),
            {
                label: t("wallets"),
                submenu: [
                    {
                        label: t("desktop_wallet"),
                        submenu: [
                            link(
                                official("Zent Cash Wallet"),
                                "https://github.com/ZentCashFoundation/zentcash-wallet/releases"
                            ),
                            link(
                                official("Zent Cash Electronic Wallet"),
                                "https://github.com/ZentCashFoundation/zentcash-wallet-electronic/releases"
                            )
                        ]
                    },
                    {
                        label: t("mobile_wallet"),
                        submenu: [
                            link(
                                official("Zent Cash Wallet Mobile - Android"),
                                "https://play.google.com/store/apps/details?id=cash.zent.mobileapp"
                            )
                        ]
                    },
                    {
                        label: t("web_wallet"),
                        submenu: [link(official("Zent Cash Web Wallet"), "https://webwallet.zent.cash/")]
                    },
                    {
                        label: t("paper_wallet"),
                        submenu: [
                            link(official("Zent Cash Paper Wallet Generator"), "https://paperwallet.zent.cash/")
                        ]
                    }
                ]
            },
            {
                label: t("explorers"),
                submenu: [link(official("Blocks Explorer"), "https://explorer.zent.cash/")]
            },
            {
                label: t("exchanges"),
                submenu: [link("FinexBox", "https://www.finexbox.com/Orders/market/pair/ZTC-BTC.html")]
            },
            {
                label: t("pools"),
                submenu: [
                    link("Zent Cash Pool (Finland)", "https://pool.zent.cash/"),
                    link("SuperBlockchain Pool (Spain)", "https://superblockchain.con-ip.com/ztc/"),
                    link("SemiPool (Hong Kong)", "https://webztc.semipool.com/#/dashboard")
                ]
            },
            {
                label: t("social"),
                submenu: [
                    link("Facebook", "https://www.facebook.com/zent.cash.1"),
                    link("Twitter", "https://twitter.com/ZentCash"),
                    link("Youtube", "https://www.youtube.com/channel/UCRF0KXM-0UbovyGLpusYjVA"),
                    link("Telegram", "https://t.me/zentcash_eng"),
                    link("Discord", discordURL),
                    link("Reddit", "https://www.reddit.com/r/ZentCash/"),
                    link("Github", "https://github.com/ZentCashFoundation")
                ]
            }
        ]
    };
};

// actions: funciones que implementa main.js (abrir, nueva, restaurar, guardar, bloquear, zoom, etc.)
// t: traductor del idioma activo (ver strings.js)
export const buildMenu = ({ actions, version, productName, isDev, t }) => {
    const isMac = process.platform === "darwin";

    const appMenu = {
        label: productName,
        submenu: [
            link(`${t("about")} ${productName}`, `${githubRepo}#readme`),
            { type: "separator" },
            { role: "hide", label: `${t("hide")} ${productName}` },
            { role: "hideOthers", label: t("hide_others") },
            { role: "unhide", label: t("show_all") },
            { type: "separator" },
            { role: "quit", label: t("quit") }
        ]
    };

    const file = {
        label: t("file"),
        submenu: [
            { label: t("open"), accelerator: "CommandOrControl+O", click: actions.open },
            { label: t("new"), accelerator: "CommandOrControl+N", click: actions.newWallet },
            {
                label: t("restore"),
                submenu: [
                    { label: t("seed"), click: actions.restoreSeed },
                    { label: t("keys"), click: actions.restoreKeys }
                ]
            },
            { label: t("save"), accelerator: "CommandOrControl+S", click: actions.save },
            { label: t("save_copy"), click: actions.saveCopy },
            { label: t("close"), accelerator: "CommandOrControl+W", click: actions.closeWindow }
        ]
    };

    const edit = {
        label: t("edit"),
        submenu: [
            { role: "undo", label: t("undo") },
            { role: "redo", label: t("redo") },
            { type: "separator" },
            { role: "cut", label: t("cut") },
            { role: "copy", label: t("copy") },
            { role: "paste", label: t("paste") },
            { role: "selectAll", label: t("select_all") }
        ]
    };

    const wallet = {
        label: t("wallet"),
        submenu: [
            { label: t("password"), click: actions.password },
            { label: t("backup"), click: actions.backup },
            { label: t("lock"), accelerator: "CommandOrControl+L", click: actions.lock }
        ]
    };

    const view = {
        label: t("view"),
        submenu: [
            ...(isDev
                ? [
                      { role: "reload", label: t("reload") },
                      { role: "toggleDevTools", label: t("toggle_devtools") }
                  ]
                : []),
            { role: "togglefullscreen", label: t("toggle_fullscreen") },
            { label: t("zoom_in"), accelerator: "CommandOrControl+=", click: actions.zoomIn },
            { label: t("zoom_out"), accelerator: "CommandOrControl+-", click: actions.zoomOut },
            { label: t("zoom_default"), accelerator: "CommandOrControl+0", click: actions.zoomDefault }
        ]
    };

    const windowMenu = {
        label: t("window"),
        submenu: [
            { role: "minimize", label: t("minimize") },
            { role: "close", label: t("close") },
            ...(isMac ? [{ type: "separator" }, { role: "front", label: t("bring_all_front") }] : [])
        ]
    };

    const tools = {
        label: t("tools"),
        submenu: [{ label: t("export_csv"), click: actions.exportCsv }]
    };

    const help = {
        label: t("help"),
        submenu: [
            { label: version, enabled: false },
            { label: t("check_updates"), click: actions.checkUpdates },
            { label: t("open_logs"), click: actions.openLogs },
            link(t("support"), discordURL),
            link(t("about"), `${githubRepo}#readme`),
            link(t("report_bug"), `${githubRepo}/issues`),
            link(t("feature_request"), `${githubRepo}/issues`)
        ]
    };

    const donate = {
        label: t("donate"),
        submenu: [{ label: t("donate_developers"), click: actions.donate }]
    };

    const template = [
        ...(isMac ? [appMenu] : []),
        file,
        edit,
        wallet,
        view,
        windowMenu,
        tools,
        help,
        ecosystem(t),
        donate
    ];

    return Menu.buildFromTemplate(template);
};
