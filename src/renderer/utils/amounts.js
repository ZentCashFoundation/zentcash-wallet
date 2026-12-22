// Zent Cash usa 2 decimales (ver src/backend/configure.js)
const DECIMALS = 2;
const FACTOR = 10 ** DECIMALS;

// Texto aceptable mientras el usuario escribe: dígitos y, como mucho, 2 decimales
export const isValidAmountInput = value => /^\d*(\.(\d\d?)?)?$/.test(value);

// "12.3" -> 1230 (unidades atómicas). Se hace con enteros para evitar errores de coma flotante
export const humanToAtomic = value => {
    const [whole = "", fraction = ""] = String(value).split(".");
    return Number(whole || "0") * FACTOR + Number(`${fraction}00`.slice(0, DECIMALS));
};

// 1230 -> "12.30"
export const atomicToHuman = atomic => (atomic / FACTOR).toFixed(DECIMALS);

export const randomPaymentID = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, "0")).join("");

// Fecha en formato AAAA-MM-DD HH:mm, en la zona horaria elegida ("local" = la del sistema)
export const formatDate = (timestamp, timeZone) => {
    const options = {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    };
    const date = new Date(timestamp * 1000);
    try {
        if (timeZone && timeZone !== "local") options.timeZone = timeZone;
        return date.toLocaleString("sv-SE", options);
    } catch {
        // Zona horaria no válida: se usa la del sistema
        delete options.timeZone;
        return date.toLocaleString("sv-SE", options);
    }
};
