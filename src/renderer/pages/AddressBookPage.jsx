import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import il8n from "../i18n";
import ConfirmModal from "../components/ConfirmModal";

const emptyForm = { name: "", address: "", paymentID: "" };

export default function AddressBookPage() {
    const navigate = useNavigate();
    const [contacts, setContacts] = useState([]);
    const [filter, setFilter] = useState("");
    // editing: null (cerrado) | { index: número | null (nuevo), ...campos }
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        window.zent.addressBook.get().then(setContacts);
    }, []);

    const persist = async list => {
        const saved = await window.zent.addressBook.set(list);
        setContacts(saved);
    };

    const startNew = () => {
        setError("");
        setEditing({ index: null, ...emptyForm });
    };

    const startEdit = index => {
        setError("");
        setEditing({ index, ...contacts[index] });
    };

    const change = key => e => setEditing(f => ({ ...f, [key]: e.target.value }));

    const save = async () => {
        const name = editing.name.trim();
        const address = editing.address.trim();
        const paymentID = editing.paymentID.trim();
        if (name === "" || address === "") {
            setError("A name and an address are required.");
            return;
        }
        if (contacts.some((c, i) => i !== editing.index && c.name.toLowerCase() === name.toLowerCase())) {
            setError("There is already a contact with that name.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            const valid = await window.zent.wallet.validateAddress({ address, paymentID });
            if (!valid.ok) {
                setError(valid.error);
                return;
            }
            const contact = { name, address, paymentID };
            const list = editing.index === null
                ? [...contacts, contact]
                : contacts.map((c, i) => (i === editing.index ? contact : c));
            await persist(list);
            setEditing(null);
        } catch (err) {
            setError(String((err && err.message) || err));
        } finally {
            setBusy(false);
        }
    };

    const remove = async () => {
        setBusy(true);
        try {
            await persist(contacts.filter((_c, i) => i !== deleting));
            setDeleting(null);
        } finally {
            setBusy(false);
        }
    };

    const rows = contacts
        .map((contact, index) => ({ contact, index }))
        .filter(({ contact }) => {
            const term = filter.trim().toLowerCase();
            return term === "" || contact.name.toLowerCase().includes(term) || contact.address.toLowerCase().includes(term);
        })
        .sort((a, b) => a.contact.name.localeCompare(b.contact.name));

    return (
        <div className="box">
            <div className="field has-addons">
                <div className="control is-expanded has-icons-left">
                    <input
                        className="input"
                        placeholder="Search contacts..."
                        value={filter}
                        onChange={e => setFilter(e.target.value)}
                    />
                    <span className="icon is-small is-left">
                        <i className="fas fa-search" />
                    </span>
                </div>
                <div className="control">
                    <button className="button is-success" onClick={startNew}>
                        <span className="icon">
                            <i className="fas fa-plus" />
                        </span>
                        <span>Add contact</span>
                    </button>
                </div>
            </div>

            <div style={{ overflowX: "auto" }}>
                <table className="table is-fullwidth is-striped is-hoverable">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>{il8n.receiving_address}</th>
                            <th>{il8n.payment_id}</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(({ contact, index }) => (
                            <tr key={`${contact.name}-${index}`}>
                                <td>{contact.name}</td>
                                <td className="is-family-monospace">
                                    <span className="tx-hash" title={contact.address}>
                                        {contact.address}
                                    </span>
                                </td>
                                <td className="is-family-monospace">
                                    <span className="tx-hash" title={contact.paymentID}>
                                        {contact.paymentID || "-"}
                                    </span>
                                </td>
                                <td style={{ whiteSpace: "nowrap" }}>
                                    <div className="buttons are-small is-right">
                                        <button
                                            className="button is-success"
                                            title={il8n.send}
                                            onClick={() =>
                                                navigate("/send", {
                                                    state: { address: contact.address, paymentID: contact.paymentID }
                                                })
                                            }
                                        >
                                            <span className="icon">
                                                <i className="fas fa-paper-plane" />
                                            </span>
                                        </button>
                                        <button className="button" title="Edit" onClick={() => startEdit(index)}>
                                            <span className="icon">
                                                <i className="fas fa-pen" />
                                            </span>
                                        </button>
                                        <button className="button is-danger" title="Delete" onClick={() => setDeleting(index)}>
                                            <span className="icon">
                                                <i className="fas fa-trash" />
                                            </span>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {rows.length === 0 && (
                            <tr>
                                <td colSpan={4} className="has-text-centered">
                                    -
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {editing && (
                <ConfirmModal
                    title={editing.index === null ? "Add contact" : "Edit contact"}
                    busy={busy}
                    confirmLabel={il8n.ok}
                    onConfirm={save}
                    onCancel={() => setEditing(null)}
                >
                    <div className="field">
                        <label className="label">Name</label>
                        <input className="input" autoFocus value={editing.name} onChange={change("name")} />
                    </div>
                    <div className="field">
                        <label className="label">{il8n.receiving_address}</label>
                        <input className="input is-family-monospace" value={editing.address} onChange={change("address")} />
                    </div>
                    <div className="field">
                        <label className="label">{il8n.payment_id}</label>
                        <input
                            className="input is-family-monospace"
                            placeholder={il8n.payment_id_input_placeholder}
                            value={editing.paymentID}
                            onChange={change("paymentID")}
                        />
                    </div>
                    {error && <p className="help is-danger">{error}</p>}
                </ConfirmModal>
            )}

            {deleting !== null && (
                <ConfirmModal
                    title="Delete contact"
                    danger
                    busy={busy}
                    confirmLabel="Delete"
                    onConfirm={remove}
                    onCancel={() => setDeleting(null)}
                >
                    <p>
                        Delete <b>{contacts[deleting] && contacts[deleting].name}</b> from your address book?
                    </p>
                </ConfirmModal>
            )}
        </div>
    );
}
