import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import il8n from "../i18n";

export default function StartupPage() {
    const navigate = useNavigate();

    const openExisting = async () => {
        const file = await window.zent.dialogs.openWallet();
        if (file) {
            await window.zent.config.set("walletFile", file);
            navigate("/login");
        }
    };

    return (
        <Layout title={il8n.welcome_to_proton}>
            <button className="button is-large is-fullwidth mb-4" onClick={openExisting}>
                {il8n.open_existing_wallet}
            </button>
            <button className="button is-large is-fullwidth mb-4" onClick={() => navigate("/new")}>
                {il8n.create_new_wallet}
            </button>
            <p className="has-text-centered mb-2">{il8n.import_keys_seed}</p>
            <div className="buttons is-centered">
                <button className="button is-large" onClick={() => navigate("/import/seed")}>
                    {il8n.seed_short}
                </button>
                <button className="button is-large" onClick={() => navigate("/import/keys")}>
                    {il8n.keys_short}
                </button>
            </div>
        </Layout>
    );
}
