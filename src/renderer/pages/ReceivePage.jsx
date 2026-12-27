import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import il8n from "../i18n";
import { useWallet } from "../context/WalletContext";
import { randomPaymentID } from "../utils/amounts";

export default function ReceivePage() {
    const { address } = useWallet();
    const [integrated, setIntegrated] = useState("");
    const [paymentID, setPaymentID] = useState("");
    const [highlight, setHighlight] = useState("");
    const [copied, setCopied] = useState(false);

    const current = integrated || address;

    const integrate = async id => {
        const value = id || randomPaymentID();
        try {
            const result = await window.zent.wallet.createIntegratedAddress({ paymentID: value });
            if (result.ok) {
                setIntegrated(result.address);
                setPaymentID(value);
                setHighlight("is-success");
            } else {
                setHighlight("is-danger");
            }
        } catch {
            setHighlight("is-danger");
        }
    };

    const reset = () => {
        setIntegrated("");
        setPaymentID("");
        setHighlight("");
    };

    const copy = async () => {
        await window.zent.clipboard.write(current);
        setCopied(true);
        setTimeout(() => setCopied(false), 1000);
    };

    const submitID = e => {
        e.preventDefault();
        integrate(paymentID);
    };

    return (
        <div className="columns">
            <div className="column is-three-quarters">
                <div className="box">
                    <div className="field">
                        <label className="label">{il8n.receiving_address}</label>
                        <textarea
                            className="textarea is-family-monospace"
                            rows={4}
                            style={{ resize: "none" }}
                            value={current}
                            readOnly
                        />
                    </div>
                    <div className="buttons">
                        <button className="button is-success" onClick={copy}>
                            <span className="icon">
                                <i className="fas fa-clipboard" />
                            </span>
                            <span>{copied ? il8n.copied : il8n.copy_to_clipboard}</span>
                        </button>
                        <button className="button is-warning" onClick={() => integrate()}>
                            <span className="icon">
                                <i className="fas fa-user" />
                            </span>
                            <span>{il8n.create_integrated_address}</span>
                        </button>
                        <button className="button" onClick={reset}>
                            <span className="icon">
                                <i className="fas fa-undo" />
                            </span>
                            <span>{il8n.reset}</span>
                        </button>
                    </div>

                    {integrated && (
                        <form onSubmit={submitID}>
                            <p className="help">{il8n.payment_id_used}</p>
                            <div className="field has-addons">
                                <div className="control is-expanded">
                                    <input
                                        className={`input is-family-monospace ${highlight}`}
                                        value={paymentID}
                                        onChange={e => {
                                            setPaymentID(e.target.value);
                                            setHighlight("");
                                        }}
                                    />
                                </div>
                                <div className="control">
                                    <button type="submit" className="button is-success">
                                        {il8n.change_btn}
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}
                </div>
            </div>
            <div className="column">
                <div className="box has-text-centered">
                    <p className="has-text-weight-bold mb-2">{il8n.qr_code}</p>
                    {current && <QRCodeSVG value={current} size={200} bgColor="#ffffff" />}
                </div>
            </div>
        </div>
    );
}
