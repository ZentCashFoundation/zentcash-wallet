import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import il8n from "../i18n";

export default function LoginPage() {
    const navigate = useNavigate();
    const [walletFile, setWalletFile] = useState("");
    const [password, setPassword] = useState("");
    const [wrongPassword, setWrongPassword] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        window.zent.config.get().then(config => setWalletFile(config.walletFile));
    }, []);

    const submit = async e => {
        e.preventDefault();
        setBusy(true);
        setWrongPassword(false);
        setError("");
        try {
            const result = await window.zent.wallet.open({ password });
            if (result.ok) {
                setPassword("");
                navigate("/home");
            } else if (result.wrongPassword) {
                setWrongPassword(true);
            } else {
                setError(`${il8n.error_opening_wallet} ${result.error || ""}`.trim());
            }
        } catch (err) {
            setError(String((err && err.message) || err));
        } finally {
            setBusy(false);
        }
    };

    const differentWallet = async () => {
        const file = await window.zent.dialogs.openWallet();
        if (file) {
            await window.zent.config.set("walletFile", file);
            setWalletFile(file);
            setWrongPassword(false);
            setError("");
        }
    };

    return (
        <Layout>
            <form onSubmit={submit}>
                <div className="field">
                    <label className="label">{il8n.password}</label>
                    <div className="control">
                        <input
                            className={`input is-large${wrongPassword ? " is-danger" : ""}`}
                            type="password"
                            autoFocus
                            autoComplete="off"
                            placeholder={il8n.password_input_placeholder}
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                        />
                    </div>
                    {wrongPassword && (
                        <p className="help is-danger">{il8n.change_passwd_incorrect_passwd_title}</p>
                    )}
                    <p className="help">
                        {il8n.attempting_login_to}
                        <b>{walletFile}</b>
                    </p>
                </div>
                {error && <p className="help is-danger mb-3">{error}</p>}
                <div className="buttons is-right">
                    <button type="button" className="button" onClick={differentWallet} disabled={busy}>
                        {il8n.different_wallet}
                    </button>
                    <button
                        type="submit"
                        className={`button is-success is-large${busy ? " is-loading" : ""}`}
                        disabled={busy}
                    >
                        {il8n.login}
                    </button>
                </div>
            </form>
        </Layout>
    );
}
