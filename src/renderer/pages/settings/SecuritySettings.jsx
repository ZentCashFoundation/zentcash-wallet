import { useState } from "react";
import il8n from "../../i18n";
import ConfirmModal from "../../components/ConfirmModal";
import PasswordFields from "../../components/PasswordFields";
import { useConfig } from "../../context/ConfigContext";
import { walletError } from "../../utils/errors";

function ChangePassword() {
    const [current, setCurrent] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    const submit = async e => {
        e.preventDefault();
        setMessage(null);
        if (password !== confirm) {
            setMessage({ type: "danger", text: il8n.change_passwd_passwd_mismatch_message });
            return;
        }
        setBusy(true);
        try {
            const result = await window.zent.wallet.changePassword({
                currentPassword: current,
                newPassword: password
            });
            if (result.ok) {
                setMessage({ type: "success", text: il8n.change_passwd_passwd_change_success_message });
                setCurrent("");
                setPassword("");
                setConfirm("");
            } else if (result.wrongPassword) {
                setMessage({ type: "danger", text: il8n.change_passwd_incorrect_passwd_message });
            } else {
                setMessage({ type: "danger", text: walletError(result) });
            }
        } catch (err) {
            setMessage({ type: "danger", text: String((err && err.message) || err) });
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit}>
            <p className="has-text-weight-bold mb-3">{il8n.change}</p>
            <div className="field">
                <label className="label">{il8n.change_passwd_enter_current_passwd}</label>
                <div className="control">
                    <input
                        className="input"
                        type="password"
                        autoComplete="off"
                        placeholder={il8n.change_passwd_enter_current_passwd_input_placeholder}
                        value={current}
                        onChange={e => setCurrent(e.target.value)}
                    />
                </div>
            </div>
            <PasswordFields password={password} confirm={confirm} onPassword={setPassword} onConfirm={setConfirm} />
            {message && <div className={`notification is-${message.type}`}>{message.text}</div>}
            <button type="submit" className={`button is-warning${busy ? " is-loading" : ""}`} disabled={busy}>
                <span className="icon">
                    <i className="fas fa-shield-alt" />
                </span>
                <span>{il8n.change}</span>
            </button>
        </form>
    );
}

function Backup() {
    const [asking, setAsking] = useState(false);
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [keys, setKeys] = useState(null);

    const close = () => {
        setAsking(false);
        setPassword("");
        setError("");
        setKeys(null);
    };

    const reveal = async () => {
        setBusy(true);
        setError("");
        try {
            const result = await window.zent.wallet.backupKeys({ password });
            if (result.ok) setKeys(result);
            else if (result.wrongPassword) setError(il8n.change_passwd_incorrect_passwd_title);
            else setError(walletError(result));
        } catch (err) {
            setError(String((err && err.message) || err));
        } finally {
            setBusy(false);
        }
    };

    const field = (label, value) => (
        <div className="field">
            <label className="label">{label}</label>
            <textarea className="textarea is-family-monospace" rows={value.length > 100 ? 3 : 2} readOnly value={value} />
        </div>
    );

    return (
        <div>
            <button className="button is-danger" onClick={() => setAsking(true)}>
                <span className="icon">
                    <i className="fas fa-key" />
                </span>
                <span>Backup Wallet Keys/Seed</span>
            </button>

            {asking && !keys && (
                <ConfirmModal
                    title="Enter your wallet password"
                    busy={busy}
                    confirmLabel="Show keys"
                    onConfirm={reveal}
                    onCancel={close}
                >
                    <div className="field">
                        <input
                            className={`input${error ? " is-danger" : ""}`}
                            type="password"
                            autoFocus
                            autoComplete="off"
                            placeholder={il8n.password_input_placeholder}
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && reveal()}
                        />
                        {error && <p className="help is-danger">{error}</p>}
                    </div>
                </ConfirmModal>
            )}

            {keys && (
                <ConfirmModal title="Wallet keys" confirmLabel={il8n.ok} onConfirm={close}>
                    <p className="mb-3" style={{ whiteSpace: "pre-line" }}>
                        {il8n.please_save_your_keys}
                    </p>
                    {field(il8n.receiving_address, keys.address)}
                    {keys.seed && field(il8n.mnemonic_seed, keys.seed)}
                    {field(il8n.private_spend_key, keys.privateSpendKey)}
                    {field(il8n.private_view_key, keys.privateViewKey)}
                </ConfirmModal>
            )}
        </div>
    );
}

export default function SecuritySettings() {
    const { config, update } = useConfig();
    if (!config) return null;

    const changeInterval = e => {
        const minutes = Number(e.target.value);
        if (Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440) update("autoLockInterval", minutes);
    };

    return (
        <div>
            <div className="field">
                <label className="checkbox">
                    <input
                        type="checkbox"
                        checked={config.autoLockEnabled}
                        onChange={e => update("autoLockEnabled", e.target.checked)}
                    />{" "}
                    Lock the wallet after a period of inactivity
                </label>
            </div>
            <div className="field">
                <label className="label">Autolock time interval (minutes)</label>
                <div className="control">
                    <input
                        className="input"
                        style={{ maxWidth: 120 }}
                        type="number"
                        min={1}
                        max={1440}
                        defaultValue={config.autoLockInterval}
                        onChange={changeInterval}
                        disabled={!config.autoLockEnabled}
                    />
                </div>
            </div>

            <hr />
            <ChangePassword />
            <hr />
            <Backup />
        </div>
    );
}
