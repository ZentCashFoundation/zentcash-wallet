import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import il8n, { fmt } from "../i18n";
import { useWallet } from "../context/WalletContext";
import { usePrice } from "../context/PriceContext";
import { atomicToHuman, humanToAtomic, isValidAmountInput, randomPaymentID } from "../utils/amounts";

export default function SendPage() {
    const { balance, sync, nodeFee } = useWallet();
    const notSynced = Boolean(sync) && sync[2] > 0 && sync[0] < sync[2] - 1;
    const { fiat } = usePrice();
    // La libreta de direcciones puede abrir esta pantalla con el contacto ya rellenado
    const { state: prefill } = useLocation();
    const [contacts, setContacts] = useState([]);
    const [address, setAddress] = useState((prefill && prefill.address) || "");
    const [amount, setAmount] = useState("");
    const [paymentID, setPaymentID] = useState((prefill && prefill.paymentID) || "");
    const [sendAll, setSendAll] = useState(false);
    const [busy, setBusy] = useState(false);
    const [prepared, setPrepared] = useState(null);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        window.zent.addressBook.get().then(setContacts);
    }, []);

    const clear = () => {
        setAddress("");
        setAmount("");
        setPaymentID("");
        setSendAll(false);
    };

    const pickContact = e => {
        const contact = contacts[Number(e.target.value)];
        if (contact) {
            setAddress(contact.address);
            setPaymentID(contact.paymentID || "");
        }
    };

    const changeAmount = e => {
        let value = e.target.value;
        if (value === ".") value = "0.";
        if (isValidAmountInput(value)) setAmount(value);
    };

    const fail = text => setMessage({ type: "danger", text });

    const prepare = async e => {
        e.preventDefault();
        setMessage(null);
        const atomic = sendAll ? 0 : humanToAtomic(amount);
        if (address.trim() === "" || (!sendAll && atomic <= 0)) return;

        if (balance && !sendAll) {
            if (atomic > balance[0] + balance[1]) {
                fail(il8n.err_not_enough_funds);
                return;
            }
            if (atomic > balance[0]) {
                fail(il8n.err_not_enough_unlocked);
                return;
            }
        }

        setBusy(true);
        try {
            const result = await window.zent.wallet.prepareTransaction({
                address,
                amount: atomic,
                paymentID,
                sendAll
            });
            if (result.ok) setPrepared(result);
            else fail(result.error);
        } catch (err) {
            fail(String((err && err.message) || err));
        } finally {
            setBusy(false);
        }
    };

    const confirm = async () => {
        setBusy(true);
        try {
            const result = await window.zent.wallet.sendPrepared({ hash: prepared.hash });
            setPrepared(null);
            if (result.ok) {
                setMessage({ type: "success", text: `${il8n.send_tx_complete}${result.hash}` });
                clear();
            } else {
                fail(result.error);
            }
        } catch (err) {
            setPrepared(null);
            fail(String((err && err.message) || err));
        } finally {
            setBusy(false);
        }
    };

    const cancel = async () => {
        const { hash } = prepared;
        setPrepared(null);
        await window.zent.wallet.cancelPrepared({ hash });
    };

    return (
        <div className="box">
            {notSynced && (
                <div className="notification is-warning">
                    {fmt(il8n.sync_warning, { current: sync[0], network: sync[2] })}
                </div>
            )}
            <form onSubmit={prepare}>
                {contacts.length > 0 && (
                    <div className="field">
                        <div className="select is-fullwidth">
                            <select defaultValue="" onChange={pickContact}>
                                <option value="" disabled>
                                    {il8n.choose_contact}
                                </option>
                                {contacts.map((c, i) => (
                                    <option key={`${c.address}-${i}`} value={i}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                )}

                <div className="field">
                    <label className="label">{il8n.send_to_address}</label>
                    <div className="control">
                        <input
                            className="input is-medium"
                            autoComplete="off"
                            placeholder={il8n.send_to_address_input_placeholder}
                            value={address}
                            onChange={e => setAddress(e.target.value)}
                        />
                    </div>
                </div>

                <div className="field">
                    <label className="label">{il8n.amount_to_send}</label>
                    <div className="control">
                        <input
                            className="input is-medium"
                            autoComplete="off"
                            placeholder={sendAll ? il8n.sending_entire_balance : il8n.amount_example}
                            value={amount}
                            onChange={changeAmount}
                            disabled={sendAll}
                        />
                    </div>
                    <label className="checkbox mt-2">
                        <input
                            type="checkbox"
                            checked={sendAll}
                            onChange={e => {
                                setSendAll(e.target.checked);
                                setAmount("");
                            }}
                        />{" "}
                        {il8n.send_all}
                    </label>
                    {!sendAll && amount !== "" && fiat(humanToAtomic(amount)) && (
                        <p className="help">≈ {fiat(humanToAtomic(amount))}</p>
                    )}
                    {nodeFee > 0 && (
                        <p className="help">
                            {il8n.node_fee} {atomicToHuman(nodeFee)} {il8n.ZTC}
                        </p>
                    )}
                </div>

                <div className="field">
                    <label className="label">{il8n.payment_id}</label>
                    <div className="control">
                        <input
                            className="input is-medium"
                            autoComplete="off"
                            placeholder={il8n.payment_id_input_placeholder}
                            value={paymentID}
                            onChange={e => setPaymentID(e.target.value)}
                        />
                    </div>
                    <a className="link-action" role="button" tabIndex={0} onClick={() => setPaymentID(randomPaymentID())}>
                        {il8n.generate_payment_id}
                    </a>
                </div>

                {message && <div className={`notification is-${message.type}`} style={{ wordBreak: "break-all" }}>{message.text}</div>}

                <div className="buttons">
                    <button type="submit" className={`button is-success is-medium${busy ? " is-loading" : ""}`} disabled={busy}>
                        <span className="icon">
                            <i className="fas fa-paper-plane" />
                        </span>
                        <span>{il8n.send}</span>
                    </button>
                    <button type="button" className="button is-medium" onClick={clear} disabled={busy}>
                        <span className="icon">
                            <i className="fas fa-eraser" />
                        </span>
                        <span>{il8n.clear}</span>
                    </button>
                </div>
            </form>

            {prepared && (
                <div className="modal is-active">
                    <div className="modal-background" />
                    <div className="modal-card">
                        <header className="modal-card-head">
                            <p className="modal-card-title">{il8n.title_please_confirm_transaction}</p>
                        </header>
                        <section className="modal-card-body">
                            <p className="mb-3" style={{ wordBreak: "break-all" }}>
                                <b>{il8n.send_to_colon}</b>
                                <br />
                                {prepared.address}
                            </p>
                            <p className="mb-3">
                                <b>{il8n.total_with_fees}:</b>
                                <br />
                                {atomicToHuman(prepared.amount + prepared.fee + prepared.nodeFee)} {il8n.ZTC}
                            </p>
                            <p className="mb-3">
                                <b>{il8n.fee_colon}</b>
                                <br />
                                {atomicToHuman(prepared.fee + prepared.nodeFee)} {il8n.ZTC}
                                {prepared.nodeFee > 0 &&
                                    ` (${il8n.includes_network_fee} ${atomicToHuman(prepared.nodeFee)} ${il8n.ZTC})`}
                            </p>
                            {prepared.paymentID !== "" && (
                                <p style={{ wordBreak: "break-all" }}>
                                    <b>{il8n.payment_id}:</b>
                                    <br />
                                    {prepared.paymentID}
                                </p>
                            )}
                        </section>
                        <footer className="modal-card-foot">
                            <button className={`button is-success${busy ? " is-loading" : ""}`} onClick={confirm} disabled={busy}>
                                {il8n.send_it}
                            </button>
                            <button className="button" onClick={cancel} disabled={busy}>
                                {il8n.wait_a_minute}
                            </button>
                        </footer>
                    </div>
                </div>
            )}
        </div>
    );
}
