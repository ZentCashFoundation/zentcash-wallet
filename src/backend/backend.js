import { ipcRenderer } from "electron";
import {
    Daemon,
    LogLevel,
    WalletBackend,
    WalletErrorCode,
    createIntegratedAddress,
    validateAddresses,
    validatePaymentID
} from "zentcash-wallet-backend";
import Configure from "./configure";

let wallet = null;
let daemon = null;
let walletFile = "";
let walletPassword = "";
let saveTimer = null;
let lastTxCount = 50;

// Wallet recién creada que aún no se ha guardado en disco
let pendingWallet = null;
let pendingDaemon = null;

const emit = (type, data) => ipcRenderer.send("backend:event", type, data);

const save = () => (wallet ? wallet.saveWalletToFile(walletFile, walletPassword) : false);

const makeDaemon = (host, port) => new Daemon(host, Number(port));

const cleanSeed = seed => String(seed || "").trim().replace(/\s+/g, " ");

// "" -> 0; número entero >= 0 -> número; cualquier otra cosa -> null
const parseHeight = value => {
    if (value === undefined || value === null || String(value).trim() === "") return 0;
    const height = Number(value);
    return Number.isInteger(height) && height >= 0 ? height : null;
};

const failure = error => ({ ok: false, error: error.customMessage || error.toString() });

const noWallet = () => ({ ok: false, error: "No wallet is open" });

// Opciones de la wallet que se guardan en config.json y se aplican al abrirla
const logLevels = ["TRACE", "DEBUG", "INFO", "WARNING", "ERROR", "DISABLED"];

const applyOption = (target, name, value) => {
    if (name === "scanCoinbaseTransactions") target.scanCoinbaseTransactions(Boolean(value));
    else if (name === "enableAutoOptimization") target.enableAutoOptimization(Boolean(value));
    else if (name === "logLevel" && logLevels.includes(value)) target.setLogLevel(LogLevel[value]);
    else return false;
    return true;
};

const connectionInfo = () => {
    const info = wallet.getDaemonConnectionInfo();
    return { host: info.host, port: info.port, ssl: info.ssl };
};

// Transacciones más recientes primero, con el balance que tenía la wallet tras cada una
const formatTransactions = count => {
    const raw = wallet.getTransactions(0, count, true);
    const [unlocked, locked] = wallet.getBalance();
    let balance = unlocked + locked;
    return raw.map(tx => {
        const amount = tx.totalAmount();
        const item = {
            timestamp: tx.timestamp,
            hash: tx.hash,
            amount,
            balance,
            blockHeight: tx.blockHeight,
            paymentID: tx.paymentID,
            fee: tx.fee,
            unlockTime: tx.unlockTime
        };
        balance -= amount;
        return item;
    });
};

const emitTransactions = () => emit("transactionList", formatTransactions(lastTxCount));

// Envía a la interfaz todo el estado actual de la wallet abierta
const emitState = async () => {
    emit("primaryAddress", wallet.getPrimaryAddress());
    emit("syncStatus", wallet.getSyncStatus());
    emit("balance", await wallet.getBalance());
    emitTransactions();
    emit("nodeFee", wallet.getNodeFee()[1]);
};

const attach = async () => {
    wallet.on("heightchange", async (walletBlocks, localDaemonBlocks, networkBlocks) => {
        emit("syncStatus", [walletBlocks, localDaemonBlocks, networkBlocks]);
        if (networkBlocks !== 0 && walletBlocks !== 0 && networkBlocks - walletBlocks < 40) {
            emit("balance", await wallet.getBalance());
        }
    });
    wallet.on("transaction", async () => {
        emitTransactions();
        emit("balance", await wallet.getBalance());
    });
    wallet.on("incomingtx", tx => {
        const [walletBlocks, , networkBlocks] = wallet.getSyncStatus();
        // Durante la sincronización o un reescaneo se encuentran transacciones antiguas: no se notifican
        if (networkBlocks === 0 || networkBlocks - walletBlocks > 40) return;
        emit("incomingTransaction", { hash: tx.hash, amount: tx.totalAmount() });
    });

    await emitState();
    await wallet.start();
    // El fee del nodo solo se conoce una vez conectado
    emit("nodeFee", wallet.getNodeFee()[1]);
    saveTimer = setInterval(save, 5 * 60 * 1000);
};

// Guarda una wallet creada/importada en disco y la abre desde ese fichero
const persistAndOpen = async (created, error, params) => {
    if (error) return failure(error);
    if (!created.saveWalletToFile(params.walletFile, params.password)) {
        return { ok: false, code: "SAVE_FAILED" };
    }
    return handlers.open(params);
};

const handlers = {
    async open({ walletFile: file, password, daemonHost, daemonPort, options = {} }) {
        if (!file) return { ok: false, error: "No wallet file selected" };
        if (wallet) await handlers.close();
        const newDaemon = makeDaemon(daemonHost, daemonPort);
        const [opened, error] = WalletBackend.openWalletFromFile(newDaemon, file, password, Configure);
        if (error) {
            return {
                ok: false,
                wrongPassword: error.errorCode === WalletErrorCode.WRONG_PASSWORD,
                error: error.toString()
            };
        }
        Object.keys(options).forEach(name => applyOption(opened, name, options[name]));
        // Los mensajes del backend se guardan en ~/.zentcashwallet/logs (solo salen si el nivel de log no es DISABLED)
        opened.setLoggerCallback(prettyMessage => ipcRenderer.send("backend:log", prettyMessage));
        wallet = opened;
        daemon = newDaemon;
        walletFile = file;
        walletPassword = password;
        await attach();
        return { ok: true };
    },

    async close() {
        if (!wallet) return { ok: true };
        clearInterval(saveTimer);
        save();
        await wallet.stop();
        wallet = null;
        daemon = null;
        walletFile = "";
        walletPassword = "";
        return { ok: true };
    },

    // La interfaz lo usa al cargar: indica si hay wallet abierta y reenvía su estado
    async status() {
        if (!wallet) return { open: false };
        await emitState();
        return { open: true };
    },

    async generateWallet({ daemonHost, daemonPort }) {
        pendingDaemon = makeDaemon(daemonHost, daemonPort);
        pendingWallet = WalletBackend.createWallet(pendingDaemon, Configure);
        const [seed, error] = pendingWallet.getMnemonicSeed();
        if (error) {
            pendingWallet = null;
            pendingDaemon = null;
            return failure(error);
        }
        return { ok: true, address: pendingWallet.getPrimaryAddress(), seed };
    },

    async verifySeed({ seed }) {
        if (!pendingWallet) return { ok: false, error: "No wallet is being created" };
        const [confirm, error] = WalletBackend.importWalletFromSeed(pendingDaemon, 0, cleanSeed(seed), Configure);
        if (error) return failure(error);
        return confirm.getPrimaryAddress() === pendingWallet.getPrimaryAddress()
            ? { ok: true }
            : { ok: false, code: "SEED_MISMATCH" };
    },

    async saveNewWallet(params) {
        if (!pendingWallet) return { ok: false, error: "No wallet is being created" };
        const result = await persistAndOpen(pendingWallet, undefined, params);
        if (result.ok) {
            pendingWallet = null;
            pendingDaemon = null;
        }
        return result;
    },

    async discardNew() {
        pendingWallet = null;
        pendingDaemon = null;
        return { ok: true };
    },

    async importFromSeed(params) {
        const height = parseHeight(params.scanHeight);
        if (height === null) return { ok: false, code: "INVALID_HEIGHT" };
        const [created, error] = WalletBackend.importWalletFromSeed(
            makeDaemon(params.daemonHost, params.daemonPort),
            height,
            cleanSeed(params.seed),
            Configure
        );
        return persistAndOpen(created, error, params);
    },

    async importFromKeys(params) {
        const height = parseHeight(params.scanHeight);
        if (height === null) return { ok: false, code: "INVALID_HEIGHT" };
        const [created, error] = WalletBackend.importWalletFromKeys(
            makeDaemon(params.daemonHost, params.daemonPort),
            height,
            String(params.privateViewKey || "").trim(),
            String(params.privateSpendKey || "").trim(),
            Configure
        );
        return persistAndOpen(created, error, params);
    },

    // Prepara una transacción sin enviarla, para que el usuario la confirme
    async prepareTransaction({ address, amount, paymentID, sendAll }) {
        if (!wallet) return noWallet();
        if (!address) return { ok: false, error: "No address" };
        if (!sendAll && !(Number.isSafeInteger(amount) && amount > 0)) {
            return { ok: false, error: "Invalid amount" };
        }

        const [unlockedBalance] = wallet.getBalance();
        const networkHeight = daemon.getNetworkBlockCount();
        const nodeFee = wallet.getNodeFee()[1];
        const perByteFee = networkHeight >= Configure.feePerByteHeight;
        let txFee = Configure.minimumFee;

        // Con sendAll el importe del destino no importa: lo calcula la librería
        const destinationAmount = sendAll
            ? (perByteFee ? 1 : unlockedBalance - nodeFee - txFee)
            : amount;

        const result = await wallet.sendTransactionAdvanced(
            [[address, destinationAmount]], // destinations
            undefined, // mixin
            perByteFee ? undefined : { isFixedFee: true, fixedFee: txFee }, // fee
            paymentID, // paymentID
            undefined, // subwalletsToTakeFrom
            undefined, // changeAddress
            false, // relayToNetwork
            sendAll // sendAll
        );

        if (!result.success) return { ok: false, error: result.error.toString() };

        let actualAmount = amount;
        if (perByteFee) txFee = result.fee;

        if (sendAll) {
            // Se suma lo que consume la transacción preparada, porque el balance pudo cambiar
            let sum = 0;
            for (const input of result.preparedTransaction.inputs) {
                sum += input.input.amount;
            }
            actualAmount = sum - txFee - nodeFee;
        }

        return {
            ok: true,
            hash: result.transactionHash,
            address,
            paymentID,
            amount: actualAmount,
            fee: txFee,
            nodeFee
        };
    },

    async sendPrepared({ hash }) {
        if (!wallet) return noWallet();
        const result = await wallet.sendPreparedTransaction(hash);
        if (result.success) {
            emitTransactions();
            return { ok: true, hash: result.transactionHash, fee: result.fee };
        }
        wallet.deletePreparedTransaction(hash);
        return { ok: false, error: result.error.toString() };
    },

    async cancelPrepared({ hash }) {
        if (wallet) wallet.deletePreparedTransaction(hash);
        return { ok: true };
    },

    async transactions({ count }) {
        if (!wallet) return noWallet();
        lastTxCount = count;
        // El historial se reenvía a la interfaz con el nuevo tamaño y se mantiene en los siguientes eventos
        emitTransactions();
        return { ok: true };
    },

    // Búsqueda por altura de bloque, hash o payment ID (sin distinguir mayúsculas)
    async searchTransactions({ query }) {
        if (!wallet) return noWallet();
        const term = String(query || "").trim().toUpperCase();
        if (term === "") return { ok: true, transactions: [] };
        const total = wallet.getNumTransactions(undefined, true);
        const transactions = wallet
            .getTransactions(0, total, true)
            .filter(tx => [tx.blockHeight, tx.hash, tx.paymentID].some(v => String(v).toUpperCase().includes(term)))
            .slice(0, 200)
            .map(tx => ({
                timestamp: tx.timestamp,
                blockHeight: tx.blockHeight,
                hash: tx.hash,
                amount: tx.totalAmount(),
                fee: tx.fee,
                paymentID: tx.paymentID
            }));
        return { ok: true, transactions };
    },

    async createIntegratedAddress({ paymentID }) {
        if (!wallet) return noWallet();
        const error = validatePaymentID(paymentID);
        if (error.errorCode !== WalletErrorCode.SUCCESS) return { ok: false, error: error.toString() };
        return { ok: true, address: createIntegratedAddress(wallet.getPrimaryAddress(), paymentID, Configure) };
    },

    async validateAddress({ address, paymentID = "" }) {
        const addressError = validateAddresses([address], true, Configure);
        if (addressError.errorCode !== WalletErrorCode.SUCCESS) return { ok: false, error: addressError.toString() };
        if (paymentID !== "") {
            const idError = validatePaymentID(paymentID);
            if (idError.errorCode !== WalletErrorCode.SUCCESS) return { ok: false, error: idError.toString() };
        }
        return { ok: true };
    },

    // ---- Archivo y exportación ----

    async saveNow() {
        if (!wallet) return noWallet();
        return save() ? { ok: true } : { ok: false, code: "SAVE_FAILED" };
    },

    // Guarda una copia cifrada con la contraseña actual, sin cambiar la wallet abierta
    async saveCopy({ walletFile: file }) {
        if (!wallet) return noWallet();
        return wallet.saveWalletToFile(file, walletPassword) ? { ok: true } : { ok: false, code: "SAVE_FAILED" };
    },

    async exportTransactions() {
        if (!wallet) return noWallet();
        const total = wallet.getNumTransactions(undefined, true);
        const transactions = wallet.getTransactions(0, total, true).map(tx => ({
            timestamp: tx.timestamp,
            blockHeight: tx.blockHeight,
            hash: tx.hash,
            amount: tx.totalAmount(),
            fee: tx.fee,
            paymentID: tx.paymentID
        }));
        return { ok: true, transactions };
    },

    // ---- Ajustes ----

    async nodeInfo() {
        if (!wallet) return noWallet();
        return { ok: true, ...connectionInfo(), nodeFee: wallet.getNodeFee()[1] };
    },

    async changeNode({ host, port }) {
        if (!wallet) return noWallet();
        const newDaemon = makeDaemon(host, port);
        await wallet.swapNode(newDaemon);
        daemon = newDaemon;
        emit("nodeFee", wallet.getNodeFee()[1]);
        return { ok: true, ...connectionInfo(), nodeFee: wallet.getNodeFee()[1] };
    },

    // Borra el historial y vuelve a escanear desde la altura indicada
    async rescan({ height }) {
        if (!wallet) return noWallet();
        const scanHeight = parseHeight(height);
        if (scanHeight === null) return { ok: false, code: "INVALID_HEIGHT" };
        await wallet.reset(scanHeight);
        await emitState();
        return { ok: true };
    },

    async setOption({ name, value }) {
        if (!wallet) return noWallet();
        return applyOption(wallet, name, value) ? { ok: true } : { ok: false, error: "Unknown option" };
    },

    async backupKeys({ password }) {
        if (!wallet) return noWallet();
        if (password !== walletPassword) return { ok: false, wrongPassword: true };
        const [privateSpendKey, privateViewKey] = wallet.getPrimaryAddressPrivateKeys();
        // Las wallets importadas con claves no tienen semilla mnemónica
        const [seed] = wallet.getMnemonicSeed();
        return {
            ok: true,
            address: wallet.getPrimaryAddress(),
            privateSpendKey,
            privateViewKey,
            seed: seed || ""
        };
    },

    async changePassword({ currentPassword, newPassword }) {
        if (!wallet) return noWallet();
        if (currentPassword !== walletPassword) return { ok: false, wrongPassword: true };
        if (!wallet.saveWalletToFile(walletFile, newPassword)) return { ok: false, code: "SAVE_FAILED" };
        walletPassword = newPassword;
        return { ok: true };
    }
};

ipcRenderer.on("backend:request", async (_event, { id, method, params }) => {
    try {
        if (!Object.prototype.hasOwnProperty.call(handlers, method)) {
            throw new Error(`Unknown method: ${method}`);
        }
        ipcRenderer.send("backend:response", { id, result: await handlers[method](params) });
    } catch (err) {
        ipcRenderer.send("backend:response", { id, error: String((err && err.message) || err) });
    }
});

ipcRenderer.send("backend:ready");
