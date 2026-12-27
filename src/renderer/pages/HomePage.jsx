import il8n from "../i18n";
import { useState } from "react";
import { useWallet } from "../context/WalletContext";
import { useConfig } from "../context/ConfigContext";
import { usePrice } from "../context/PriceContext";
import { atomicToHuman, formatDate } from "../utils/amounts";

export default function HomePage() {
    const { address, balance, transactions } = useWallet();
    const { config } = useConfig();
    const { primary, secondary, toggle, canToggle } = usePrice();
    const timeZone = config ? config.selectedTimeZone : "local";
    // Cuántas transacciones se piden al backend (50 por defecto, máximo 1000); el backend recuerda el último valor
    const [count, setCount] = useState(() => Math.max(50, transactions.length));

    const loadMore = async next => {
        setCount(next);
        await window.zent.wallet.transactions({ count: next });
    };

    return (
        <div>
            <div className="box">
                <p className="heading">{il8n.balance}</p>
                <p
                    className="title balance-amount"
                    style={canToggle ? { cursor: "pointer" } : undefined}
                    title={canToggle ? il8n.switch_currency_hint : undefined}
                    onClick={toggle}
                >
                    {balance ? primary(balance[0]) : "..."}
                </p>
                {balance && secondary(balance[0]) && <p className="subtitle is-6">≈ {secondary(balance[0])}</p>}
                {balance && balance[1] > 0 && (
                    <p className="subtitle is-6">
                        {il8n.unconfirmed}: {primary(balance[1])}
                    </p>
                )}
                <p className="is-size-7" style={{ wordBreak: "break-all" }}>
                    {address}
                </p>
            </div>

            <div className="box" style={{ overflowX: "auto" }}>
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
                        {transactions.length === 0 && (
                            <tr>
                                <td colSpan={4} className="has-text-centered">
                                    -
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
                {transactions.length >= count && count < 1000 && (
                    <div className="buttons is-centered">
                        <button className="button" onClick={() => loadMore(count + 50)}>
                            {il8n.load_more}
                        </button>
                        <button className="button" onClick={() => loadMore(1000)}>
                            {il8n.show_all}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
