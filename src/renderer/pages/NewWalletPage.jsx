import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import PasswordFields from "../components/PasswordFields";
import il8n from "../i18n";
import { walletError } from "../utils/errors";

const steps = ["generate", "secure", "backup", "verify"];

export default function NewWalletPage() {
    const navigate = useNavigate();
    const [step, setStep] = useState("generate");
    const [wallet, setWallet] = useState(null);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [confirmSeed, setConfirmSeed] = useState("");
    const [copied, setCopied] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let active = true;
        window.zent.wallet
            .generate()
            .then(result => {
                if (!active) return;
                if (result.ok) setWallet(result);
                else setError(walletError(result));
            })
            .catch(err => active && setError(String((err && err.message) || err)));
        return () => {
            active = false;
            window.zent.wallet.discardNew();
        };
    }, []);

    const index = steps.indexOf(step);
    const next = () => setStep(steps[index + 1]);
    const back = () => (index === 0 ? navigate("/startup") : setStep(steps[index - 1]));
    const canContinue = step === "generate" ? Boolean(wallet) : step === "secure" ? password === confirmPassword : true;

    const copySeed = async () => {
        await window.zent.clipboard.write(wallet.seed);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    const finish = async () => {
        setBusy(true);
        setError("");
        try {
            const verified = await window.zent.wallet.verifySeed({ seed: confirmSeed });
            if (!verified.ok) {
                setError(walletError(verified));
                return;
            }
            const saved = await window.zent.wallet.saveNew({ password });
            if (saved.ok) navigate("/home");
            else if (!saved.canceled) setError(walletError(saved));
        } catch (err) {
            setError(String((err && err.message) || err));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Layout title={il8n.create_new_wallet}>
            {step === "generate" && (
                <div className="content">
                    <p>{il8n.created_successfully}</p>
                    <p>
                        <b>{il8n.receiving_address}:</b>
                    </p>
                    <p style={{ wordBreak: "break-all", fontFamily: "monospace" }}>
                        {wallet ? wallet.address : "..."}
                    </p>
                </div>
            )}

            {step === "secure" && (
                <PasswordFields
                    password={password}
                    confirm={confirmPassword}
                    onPassword={setPassword}
                    onConfirm={setConfirmPassword}
                />
            )}

            {step === "backup" && wallet && (
                <div className="content">
                    <p>
                        <b>{il8n.mnemonic_seed_colon}</b>
                    </p>
                    <div className="notification" style={{ wordBreak: "break-word", fontFamily: "monospace" }}>
                        {wallet.seed}
                    </div>
                    <p style={{ whiteSpace: "pre-line" }}>{il8n.please_save_your_keys}</p>
                    <button className="button" onClick={copySeed}>
                        {copied ? il8n.copied : il8n.copy_to_clipboard}
                    </button>
                </div>
            )}

            {step === "verify" && (
                <div className="field">
                    <label className="label">{il8n.mnemonic_seed}</label>
                    <div className="control">
                        <textarea
                            className="textarea"
                            autoComplete="off"
                            placeholder={il8n.mnemonic_seed_input_placeholder}
                            value={confirmSeed}
                            onChange={e => setConfirmSeed(e.target.value)}
                        />
                    </div>
                </div>
            )}

            {error && <p className="help is-danger mb-3">{error}</p>}

            <div className="buttons is-right mt-4">
                <button className="button" onClick={back} disabled={busy}>
                    {il8n.back}
                </button>
                {step !== "verify" ? (
                    <button className="button is-primary" onClick={next} disabled={!canContinue}>
                        {il8n.next}
                    </button>
                ) : (
                    <button
                        className={`button is-primary${busy ? " is-loading" : ""}`}
                        onClick={finish}
                        disabled={busy || confirmSeed.trim() === ""}
                    >
                        {il8n.import}
                    </button>
                )}
            </div>
        </Layout>
    );
}
