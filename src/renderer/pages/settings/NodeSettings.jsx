import { useEffect, useState } from "react";
import il8n, { fmt } from "../../i18n";
import { useConfig } from "../../context/ConfigContext";
import { useWallet } from "../../context/WalletContext";
import { atomicToHuman } from "../../utils/amounts";

export default function NodeSettings() {
    const { nodeFee } = useWallet();
    const { refresh } = useConfig();
    const [connection, setConnection] = useState("");
    const [info, setInfo] = useState(null);
    const [nodes, setNodes] = useState([]);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        window.zent.wallet.nodeInfo().then(result => {
            if (result.ok) {
                setInfo(result);
                setConnection(`${result.host}:${result.port}`);
            }
        });
        window.zent.nodes.list().then(result => {
            if (result.ok) setNodes(result.nodes);
        });
    }, []);

    const pickNode = e => {
        const node = nodes[Number(e.target.value)];
        if (node) setConnection(`${node.host}:${node.port}`);
    };

    const connect = async e => {
        e.preventDefault();
        setMessage(null);
        const [host, port] = connection.trim().split(":");
        setBusy(true);
        try {
            const result = await window.zent.wallet.changeNode({ host, port: Number(port) });
            if (result.ok) {
                setInfo(result);
                setConnection(`${result.host}:${result.port}`);
                await refresh();
                setMessage({ type: "success", text: fmt(il8n.connected_to, { node: `${result.host}:${result.port}` }) });
            } else {
                setMessage({
                    type: "danger",
                    text: result.code === "INVALID_NODE" ? il8n.invalid_node : result.error
                });
            }
        } catch (err) {
            setMessage({ type: "danger", text: String((err && err.message) || err) });
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={connect}>
            <div className="field">
                <label className="label">{il8n.connected_node}</label>
                <div className="field has-addons">
                    <div className="control is-expanded has-icons-left">
                        <input
                            className="input"
                            autoComplete="off"
                            value={connection}
                            onChange={e => setConnection(e.target.value)}
                            disabled={busy}
                        />
                        {info && info.ssl !== undefined && (
                            <span className="icon is-small is-left">
                                <i className={`fas ${info.ssl ? "fa-lock" : "fa-unlock"}`} />
                            </span>
                        )}
                    </div>
                    <div className="control">
                        <button type="submit" className={`button is-success${busy ? " is-loading" : ""}`} disabled={busy}>
                            <span className="icon">
                                <i className="fas fa-network-wired" />
                            </span>
                            <span>{il8n.connect}</span>
                        </button>
                    </div>
                </div>
                <p className="help">
                    {il8n.node_fee} {atomicToHuman(nodeFee)} {il8n.ZTC}
                </p>
            </div>

            {nodes.length > 0 && (
                <div className="field">
                    <label className="label">{il8n.select_a_node}</label>
                    <div className="select is-fullwidth">
                        <select defaultValue="" onChange={pickNode} disabled={busy}>
                            <option value="" disabled>
                                {il8n.find_node}
                            </option>
                            {nodes.map((n, i) => (
                                <option key={`${n.host}:${n.port}`} value={i}>
                                    {n.name} ({n.host}:{n.port})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            {message && <div className={`notification is-${message.type}`}>{message.text}</div>}
        </form>
    );
}
