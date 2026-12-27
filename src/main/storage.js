import fs from "fs";
import os from "os";
import path from "path";
import { nativeTheme } from "electron";
import defaultConfig from "./defaultConfig.json";

// Misma ubicación y formato que la billetera antigua, para conservar los datos de los usuarios
export const programDirectory = path.join(os.homedir(), ".zentcashwallet");
export const logsDirectory = path.join(programDirectory, "logs");

const configPath = path.join(programDirectory, "config.json");
const logPath = path.join(logsDirectory, "walletbackend.log");
const maxLogSize = 5 * 1024 * 1024;
let logSize = null;
const addressBookPath = path.join(programDirectory, "addressBook.json");

let config = { ...defaultConfig };

const writeJson = (file, data) => {
    // Escribir a un temporal y renombrar evita dejar el fichero a medias si algo falla
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 4));
    fs.renameSync(tmp, file);
};

const loadJson = file => {
    if (!fs.existsSync(file)) return { exists: false };
    try {
        return { exists: true, data: JSON.parse(fs.readFileSync(file, "utf8")) };
    } catch {
        return { exists: true, invalid: true };
    }
};

const backupInvalid = file => {
    fs.copyFileSync(file, file.replace(/\.json$/, ".notvalid.json"));
};

// Añade una línea al log del backend. Al pasar de 5 MB se conserva solo el anterior (walletbackend.log.1).
// Un fallo al registrar nunca debe afectar a la wallet.
export const appendLog = line => {
    try {
        if (logSize === null) logSize = fs.existsSync(logPath) ? fs.statSync(logPath).size : 0;
        if (logSize > maxLogSize) {
            fs.renameSync(logPath, `${logPath}.1`);
            logSize = 0;
        }
        const entry = `${line}\n`;
        fs.appendFileSync(logPath, entry);
        logSize += Buffer.byteLength(entry);
    } catch {
        // sin acción
    }
};

export const loadConfig = () => {
    fs.mkdirSync(logsDirectory, { recursive: true });

    const { exists, data, invalid } = loadJson(configPath);
    if (invalid) backupInvalid(configPath);

    config = { ...defaultConfig };
    if (!exists || invalid) {
        config.darkMode = nativeTheme.shouldUseDarkColors;
    }

    if (data && typeof data === "object" && !Array.isArray(data)) {
        Object.keys(defaultConfig).forEach(key => {
            if (typeof data[key] === typeof defaultConfig[key]) {
                config[key] = data[key];
            }
        });
    }

    writeJson(configPath, config);
    return { ...config };
};

export const getConfig = () => ({ ...config });

const validate = (key, value) => {
    if (!Object.prototype.hasOwnProperty.call(defaultConfig, key)) {
        throw new Error(`Unknown config key: ${key}`);
    }
    if (typeof value !== typeof defaultConfig[key]) {
        throw new Error(`Invalid type for config key: ${key}`);
    }
    if (typeof value === "number" && !Number.isFinite(value)) {
        throw new Error(`Invalid number for config key: ${key}`);
    }
};

export const setConfig = (key, value) => {
    validate(key, value);
    config = { ...config, [key]: value };
    writeJson(configPath, config);
    return { ...config };
};

// Valida todos los valores antes de guardar ninguno y escribe el fichero una sola vez
export const setConfigMany = values => {
    Object.keys(values).forEach(key => validate(key, values[key]));
    config = { ...config, ...values };
    writeJson(configPath, config);
    return { ...config };
};

const isContact = c =>
    c !== null &&
    typeof c === "object" &&
    typeof c.name === "string" &&
    typeof c.address === "string" &&
    (c.paymentID === undefined || typeof c.paymentID === "string");

export const getAddressBook = () => {
    const { exists, data, invalid } = loadJson(addressBookPath);
    if (!exists) {
        writeJson(addressBookPath, []);
        return [];
    }
    if (invalid || !Array.isArray(data)) {
        backupInvalid(addressBookPath);
        writeJson(addressBookPath, []);
        return [];
    }
    return data
        .filter(isContact)
        .map(({ name, address, paymentID }) => ({ name, address, paymentID: paymentID || "" }));
};

export const setAddressBook = list => {
    if (!Array.isArray(list) || !list.every(isContact)) {
        throw new Error("Invalid address book");
    }
    const clean = list.map(({ name, address, paymentID }) => ({
        name,
        address,
        paymentID: paymentID || ""
    }));
    writeJson(addressBookPath, clean);
    return clean;
};
