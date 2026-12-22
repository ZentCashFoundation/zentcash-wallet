import { useState } from "react";
import il8n from "../../i18n";
import ConfirmModal from "../../components/ConfirmModal";
import { useConfig } from "../../context/ConfigContext";
import { walletError } from "../../utils/errors";

const logLevels = ["TRACE", "DEBUG", "INFO", "WARNING", "ERROR", "DISABLED"];

export default function WalletSettings() {
    const { config, refresh } = useConfig();
    const [height, setHeight] = useState("");
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    if (!config) return null;

    const heightValid = /^\d+$/.test(height.trim());

    const setOption = async (name, value) => {
        setMessage(null);
        try {
            const result = await window.zent.wallet.setOption({ name, value });
            if (!result.ok) setMessage({ type: "danger", text: result.error });
        } catch (err) {
            setMessage({ type: "danger", text: String((err && err.message) || err) });
        }
        await refresh();
    };

    const rescan = async () => {
        setBusy(true);
        try {
            const result = await window.zent.wallet.rescan({ height: height.trim() });
            setConfirming(false);
            if (result.ok) {
                setMessage({ type: "success", text: `${il8n.syncing_again_from} ${height.trim()}` });
                setHeight("");
            } else {
                setMessage({ type: "danger", text: walletError(result) });
            }
        } catch (err) {
            setConfirming(false);
            setMessage({ type: "danger", text: String((err && err.message) || err) });
        } finally {
            setBusy(false);
        }
    };

    return (
        <div>
            <div className="field">
                <label className="label">{il8n.rescan_wallet}</label>
                <div className="field has-addons">
                    <div className="control is-expanded">
                        <input
                            className="input"
                            inputMode="numeric"
                            placeholder="Enter a height to scan from..."
                            value={height}
                            onChange={e => setHeight(e.target.value)}
                        />
                    </div>
                    <div className="control">
                        <button
                            className="button is-danger"
                            onClick={() => setConfirming(true)}
                            disabled={!heightValid || busy}
                        >
                            <span className="icon">
                                <i className="fas fa-undo" />
                            </span>
                            <span>{il8n.rescan}</span>
                        </button>
                    </div>
                </div>
                <p className="help">{il8n.rescan_wallet_help}</p>
            </div>

            <div className="field mt-5">
                <label className="checkbox">
                    <input
                        type="checkbox"
                        checked={config.scanCoinbaseTransactions}
                        onChange={e => setOption("scanCoinbaseTransactions", e.target.checked)}
                    />{" "}
                    Scan coinbase transactions
                </label>
                <p className="help">Turn on if you have solo mined.</p>
            </div>

            <div className="field">
                <label className="checkbox">
                    <input
                        type="checkbox"
                        checked={config.enableAutoOptimization}
                        onChange={e => setOption("enableAutoOptimization", e.target.checked)}
                    />{" "}
                    Enable auto optimization
                </label>
            </div>

            <div className="field mt-5">
                <label className="label">WalletBackend log level</label>
                <div className="select">
                    <select value={config.logLevel} onChange={e => setOption("logLevel", e.target.value)}>
                        {logLevels.map(level => (
                            <option key={level} value={level}>
                                {level}
                            </option>
                        ))}
                    </select>
                </div>
                <p className="help">Useful for debugging.</p>
            </div>

            {message && <div className={`notification is-${message.type} mt-4`}>{message.text}</div>}

            {confirming && (
                <ConfirmModal
                    title="Rescan Warning!"
                    danger
                    busy={busy}
                    confirmLabel={il8n.ok}
                    cancelLabel="Nevermind"
                    onConfirm={rescan}
                    onCancel={() => setConfirming(false)}
                >
                    <p>
                        {il8n.about_to_rescan_beginning} {height.trim()}
                        {il8n.about_to_rescan_end_2}
                    </p>
                </ConfirmModal>
            )}
        </div>
    );
}
