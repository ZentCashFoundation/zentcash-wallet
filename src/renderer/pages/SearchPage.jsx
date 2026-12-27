import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import il8n from "../i18n";
import { useConfig } from "../context/ConfigContext";
import { searchSettings } from "../constants/searchIndex";
import { explorerURL } from "../../shared/links";
import { atomicToHuman, formatDate } from "../utils/amounts";

export default function SearchPage() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const { config } = useConfig();
    const query = ((state && state.query) || "").trim();
    const timeZone = config ? config.selectedTimeZone : "local";

    const [contacts, setContacts] = useState([]);
    const [transactions, setTransactions] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        const term = query.toLowerCase();

        window.zent.addressBook.get().then(list => {
            if (!active) return;
            setContacts(
                list.filter(c =>
                    [c.name, c.address, c.paymentID].some(value => String(value || "").toLowerCase().includes(term))
                )
            );
        });

        window.zent.wallet
            .searchTransactions({ query })
            .then(result => {
                if (!active) return;
                if (result.ok) setTransactions(result.transactions);
                else setError(result.error || il8n.search_failed);
            })
            .catch(err => active && setError(String((err && err.message) || err)));

        return () => {
            active = false;
        };
    }, [query]);

    const settings = searchSettings(query);
    const explorerLink = `${explorerURL}/?hash=${encodeURIComponent(query)}#blockchain_transaction`;

    return (
        <div>
            <h2 className="title is-5">
                {il8n.results_for} <b>{query}</b>
            </h2>

            <div className="box">
                <p className="heading">{il8n.settings_and_help}</p>
                {settings.length === 0 && <p>-</p>}
                {settings.map(entry => (
                    <p key={entry.name} className="mb-2">
                        {entry.href ? (
                            <a href={entry.href} target="_blank" rel="noreferrer">
                                <b>{entry.name}</b>
                            </a>
                        ) : (
                            <Link to={entry.to} state={entry.state}>
                                <b>{entry.name}</b>
                            </Link>
                        )}{" "}
                        - {entry.description}
                    </p>
                ))}
            </div>

            <div className="box">
                <p className="heading">{il8n.contacts}</p>
                {contacts.length === 0 && <p>-</p>}
                {contacts.map((contact, index) => (
                    <p key={`${contact.address}-${index}`} className="mb-2">
                        <b>{contact.name}</b> <span className="is-family-monospace is-size-7">{contact.address}</span>{" "}
                        <button
                            className="button is-small is-success"
                            onClick={() =>
                                navigate("/send", { state: { address: contact.address, paymentID: contact.paymentID } })
                            }
                        >
                            {il8n.send}
                        </button>
                    </p>
                ))}
            </div>

            <div className="box" style={{ overflowX: "auto" }}>
                <p className="heading">{il8n.transactions}</p>
                {error && <p className="help is-danger">{error}</p>}
                {transactions === null && !error && <p>...</p>}
                {transactions && transactions.length === 0 && <p>-</p>}
                {transactions && transactions.length > 0 && (
                    <table className="table is-fullwidth is-striped is-hoverable">
                        <thead>
                            <tr>
                                <th>{il8n.date}</th>
                                <th>{il8n.amount}</th>
                                <th>{il8n.block}</th>
                                <th>{il8n.hash}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {transactions.map(tx => (
                                <tr key={tx.hash}>
                                    <td>{tx.timestamp ? formatDate(tx.timestamp, timeZone) : il8n.unconfirmed}</td>
                                    <td className={tx.amount < 0 ? "has-text-danger" : "has-text-success"}>
                                        {tx.amount > 0 ? "+" : ""}
                                        {atomicToHuman(tx.amount)}
                                    </td>
                                    <td>{tx.blockHeight || "-"}</td>
                                    <td className="is-family-monospace">
                                        <span className="tx-hash" title={tx.hash}>
                                            {tx.hash}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                <p className="mt-3">
                    <a href={explorerLink} target="_blank" rel="noreferrer">
                        {il8n.explorer_search}
                    </a>
                </p>
            </div>
        </div>
    );
}
