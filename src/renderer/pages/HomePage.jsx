import il8n from "../i18n";
import { useWallet } from "../context/WalletContext";
import { useConfig } from "../context/ConfigContext";
import { atomicToHuman, formatDate } from "../utils/amounts";

export default function HomePage() {
    const { address, balance, transactions } = useWallet();
    const { config } = useConfig();
    const timeZone = config ? config.selectedTimeZone : "local";

    return (
        <div>
            <div className="box">
                <p className="heading">{il8n.balance}</p>
                <p className="title balance-amount">
                    {balance ? `${atomicToHuman(balance[0])} ${il8n.ZTC}` : "..."}
                </p>
                {balance && balance[1] > 0 && (
                    <p className="subtitle is-6">
                        {il8n.unconfirmed}: {atomicToHuman(balance[1])} {il8n.ZTC}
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
            </div>
        </div>
    );
}
