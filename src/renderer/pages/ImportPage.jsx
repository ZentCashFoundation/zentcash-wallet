import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import PasswordFields from "../components/PasswordFields";
import il8n from "../i18n";
import { walletError } from "../utils/errors";

// mode: "seed" | "keys"
export default function ImportPage({ mode }) {
    const navigate = useNavigate();
    const [seed, setSeed] = useState("");
    const [privateSpendKey, setPrivateSpendKey] = useState("");
    const [privateViewKey, setPrivateViewKey] = useState("");
    const [scanHeight, setScanHeight] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const submit = async e => {
        e.preventDefault();
        if (password !== confirm) {
            setError(il8n.change_passwd_passwd_mismatch_title);
            return;
        }
        setBusy(true);
        setError("");
        try {
            const result =
                mode === "seed"
                    ? await window.zent.wallet.importSeed({ seed, scanHeight, password })
                    : await window.zent.wallet.importKeys({
                          privateSpendKey,
                          privateViewKey,
                          scanHeight,
                          password
                      });
            if (result.ok) navigate("/home");
            else if (!result.canceled) setError(walletError(result));
        } catch (err) {
            setError(String((err && err.message) || err));
        } finally {
            setBusy(false);
        }
    };

    const ready =
        mode === "seed" ? seed.trim() !== "" : privateSpendKey.trim() !== "" && privateViewKey.trim() !== "";

    return (
        <Layout title={il8n.import_keys_seed}>
            <form onSubmit={submit}>
                {mode === "seed" ? (
                    <div className="field">
                        <label className="label">{il8n.mnemonic_seed}</label>
                        <div className="control">
                            <textarea
                                className="textarea"
                                autoComplete="off"
                                placeholder={il8n.mnemonic_seed_input_placeholder}
                                value={seed}
                                onChange={e => setSeed(e.target.value)}
                            />
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="field">
                            <label className="label">{il8n.private_spend_key}</label>
                            <div className="control">
                                <input
                                    className="input"
                                    autoComplete="off"
                                    placeholder={il8n.private_spend_key_input_placeholder}
                                    value={privateSpendKey}
                                    onChange={e => setPrivateSpendKey(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="field">
                            <label className="label">{il8n.private_view_key}</label>
                            <div className="control">
                                <input
                                    className="input"
                                    autoComplete="off"
                                    placeholder={il8n.private_view_key_input_placeholder}
                                    value={privateViewKey}
                                    onChange={e => setPrivateViewKey(e.target.value)}
                                />
                            </div>
                        </div>
                    </>
                )}

                <div className="field">
                    <label className="label">{il8n.scan_height}</label>
                    <div className="control">
                        <input
                            className="input"
                            inputMode="numeric"
                            placeholder={il8n.scan_height_input_placeholder}
                            value={scanHeight}
                            onChange={e => setScanHeight(e.target.value)}
                        />
                    </div>
                </div>

                <PasswordFields
                    password={password}
                    confirm={confirm}
                    onPassword={setPassword}
                    onConfirm={setConfirm}
                />

                {error && <p className="help is-danger mb-3">{error}</p>}

                <div className="buttons is-right mt-4">
                    <button type="button" className="button" onClick={() => navigate("/startup")} disabled={busy}>
                        {il8n.back}
                    </button>
                    <button
                        type="submit"
                        className={`button is-primary${busy ? " is-loading" : ""}`}
                        disabled={busy || !ready}
                    >
                        {il8n.import}
                    </button>
                </div>
            </form>
        </Layout>
    );
}
