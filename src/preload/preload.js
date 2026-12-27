const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("zent", {
    platform: process.platform,
    onMenu: callback => {
        const handler = (_e, action) => callback(action);
        ipcRenderer.on("menu:action", handler);
        return () => ipcRenderer.removeListener("menu:action", handler);
    },
    config: {
        get: () => ipcRenderer.invoke("config:get"),
        set: (key, value) => ipcRenderer.invoke("config:set", key, value),
        setMany: values => ipcRenderer.invoke("config:setMany", values)
    },
    price: { get: ticker => ipcRenderer.invoke("price:get", { ticker }) },
    addressBook: {
        get: () => ipcRenderer.invoke("addressBook:get"),
        set: list => ipcRenderer.invoke("addressBook:set", list)
    },
    clipboard: { write: text => ipcRenderer.invoke("clipboard:write", text) },
    nodes: { list: () => ipcRenderer.invoke("nodes:list") },
    dialogs: { openWallet: () => ipcRenderer.invoke("dialog:openWallet") },
    wallet: {
        open: params => ipcRenderer.invoke("wallet:open", params),
        close: () => ipcRenderer.invoke("wallet:close"),
        status: () => ipcRenderer.invoke("wallet:status"),
        prepareTransaction: params => ipcRenderer.invoke("wallet:prepareTransaction", params),
        sendPrepared: params => ipcRenderer.invoke("wallet:sendPrepared", params),
        cancelPrepared: params => ipcRenderer.invoke("wallet:cancelPrepared", params),
        transactions: params => ipcRenderer.invoke("wallet:transactions", params),
        createIntegratedAddress: params => ipcRenderer.invoke("wallet:createIntegratedAddress", params),
        searchTransactions: params => ipcRenderer.invoke("wallet:searchTransactions", params),
        validateAddress: params => ipcRenderer.invoke("wallet:validateAddress", params),
        nodeInfo: () => ipcRenderer.invoke("wallet:nodeInfo"),
        changeNode: params => ipcRenderer.invoke("wallet:changeNode", params),
        rescan: params => ipcRenderer.invoke("wallet:rescan", params),
        setOption: params => ipcRenderer.invoke("wallet:setOption", params),
        backupKeys: params => ipcRenderer.invoke("wallet:backupKeys", params),
        changePassword: params => ipcRenderer.invoke("wallet:changePassword", params),
        generate: () => ipcRenderer.invoke("wallet:generate"),
        verifySeed: params => ipcRenderer.invoke("wallet:verifySeed", params),
        saveNew: params => ipcRenderer.invoke("wallet:saveNew", params),
        discardNew: () => ipcRenderer.invoke("wallet:discardNew"),
        importSeed: params => ipcRenderer.invoke("wallet:importSeed", params),
        importKeys: params => ipcRenderer.invoke("wallet:importKeys", params)
    },
    onEvent: callback => {
        const handler = (_e, type, data) => callback(type, data);
        ipcRenderer.on("backend:event", handler);
        return () => ipcRenderer.removeListener("backend:event", handler);
    }
});
