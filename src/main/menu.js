import { Menu, shell } from "electron";
import il8n from "./menuStrings.json";
import { discordURL, githubRepo } from "../shared/links";

const link = (label, url) => ({ label, click: () => shell.openExternal(url) });

// Menú "Ecosystem". Respecto a la antigua se han quitado las entradas sin URL (Nodes, Merchants),
// las de hardware wallet pendientes y el enlace de iOS, que apuntaba a Google Play.
const ecosystem = () => ({
    label: "Ecosystem",
    submenu: [
        link("Website", "https://www.zent.cash/"),
        {
            label: "Wallets",
            submenu: [
                {
                    label: "Desktop Wallet",
                    submenu: [
                        link("Zent Cash Wallet (Official)", "https://github.com/ZentCashFoundation/zentcash-wallet/releases"),
                        link(
                            "Zent Cash Electronic Wallet (Official)",
                            "https://github.com/ZentCashFoundation/zentcash-wallet-electronic/releases"
                        )
                    ]
                },
                {
                    label: "Mobile Wallet",
                    submenu: [
                        link(
                            "Zent Cash Wallet Mobile - Android (Official)",
                            "https://play.google.com/store/apps/details?id=cash.zent.mobileapp"
                        )
                    ]
                },
                {
                    label: "Web Wallet",
                    submenu: [link("Zent Cash Web Wallet (Official)", "https://webwallet.zent.cash/")]
                },
                {
                    label: "Paper Wallet",
                    submenu: [link("Zent Cash Paper Wallet Generator (Official)", "https://paperwallet.zent.cash/")]
                }
            ]
        },
        {
            label: "Explorers",
            submenu: [link("Blocks Explorer (Official)", "https://explorer.zent.cash/")]
        },
        {
            label: "Exchanges",
            submenu: [link("FinexBox", "https://www.finexbox.com/Orders/market/pair/ZTC-BTC.html")]
        },
        {
            label: "Pools",
            submenu: [
                link("Zent Cash Pool (Finland)", "https://pool.zent.cash/"),
                link("SuperBlockchain Pool (Spain)", "https://superblockchain.con-ip.com/ztc/"),
                link("SemiPool (Hong Kong)", "https://webztc.semipool.com/#/dashboard")
            ]
        },
        {
            label: "Social",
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
});

// actions: funciones que implementa main.js (abrir, nueva, restaurar, guardar, bloquear, zoom, etc.)
export const buildMenu = ({ actions, version, productName, isDev }) => {
    const isMac = process.platform === "darwin";

    const appMenu = {
        label: productName,
        submenu: [
            link(`${il8n.about} ${productName}`, `${githubRepo}#readme`),
            { type: "separator" },
            { role: "hide", label: `${il8n.hide} ${productName}` },
            { role: "hideOthers", label: il8n.hide_others },
            { role: "unhide", label: il8n.show_all },
            { type: "separator" },
            { role: "quit", label: il8n.quit }
        ]
    };

    const file = {
        label: il8n.file,
        submenu: [
            { label: il8n.open, accelerator: "CommandOrControl+O", click: actions.open },
            { label: il8n.new, accelerator: "CommandOrControl+N", click: actions.newWallet },
            {
                label: il8n.restore,
                submenu: [
                    { label: il8n.seed, click: actions.restoreSeed },
                    { label: il8n.keys, click: actions.restoreKeys }
                ]
            },
            { label: il8n.save, accelerator: "CommandOrControl+S", click: actions.save },
            { label: il8n.save_copy, click: actions.saveCopy },
            { label: il8n.close, accelerator: "CommandOrControl+W", click: actions.closeWindow }
        ]
    };

    const edit = {
        label: il8n.edit,
        submenu: [
            { role: "undo", label: il8n.undo },
            { role: "redo", label: il8n.redo },
            { type: "separator" },
            { role: "cut", label: il8n.cut },
            { role: "copy", label: il8n.copy },
            { role: "paste", label: il8n.paste },
            { role: "selectAll", label: il8n.select_all }
        ]
    };

    const wallet = {
        label: il8n.wallet,
        submenu: [
            { label: il8n.password, click: actions.password },
            { label: il8n.backup, click: actions.backup },
            { label: il8n.lock, accelerator: "CommandOrControl+L", click: actions.lock }
        ]
    };

    const view = {
        label: il8n.view,
        submenu: [
            ...(isDev
                ? [
                      { role: "reload", label: il8n.reload },
                      { role: "toggleDevTools", label: il8n.toggle_devtools }
                  ]
                : []),
            { role: "togglefullscreen", label: il8n.toggle_fullscreen },
            { label: "Zoom In", accelerator: "CommandOrControl+=", click: actions.zoomIn },
            { label: "Zoom Out", accelerator: "CommandOrControl+-", click: actions.zoomOut },
            { label: "Default Zoom", accelerator: "CommandOrControl+0", click: actions.zoomDefault }
        ]
    };

    const windowMenu = {
        label: il8n.window,
        submenu: [
            { role: "minimize", label: il8n.minimize },
            { role: "close", label: il8n.close },
            ...(isMac ? [{ type: "separator" }, { role: "front", label: il8n.bring_all_front }] : [])
        ]
    };

    const tools = {
        label: il8n.tools,
        submenu: [{ label: il8n.export_csv, click: actions.exportCsv }]
    };

    const help = {
        label: il8n.help,
        submenu: [
            { label: version, enabled: false },
            link(il8n.support, discordURL),
            link(il8n.about, `${githubRepo}#readme`),
            link(il8n.report_bug, `${githubRepo}/issues`),
            link(il8n.feature_request, `${githubRepo}/issues`)
        ]
    };

    const donate = {
        label: "Donate",
        submenu: [{ label: "Donate to the Developers", click: actions.donate }]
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
        ecosystem(),
        donate
    ];

    return Menu.buildFromTemplate(template);
};
