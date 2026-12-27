import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Route, Routes, useNavigate } from "react-router-dom";
import "bulma/css/bulma.min.css";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "source-code-pro/source-code-pro.css";
import "./styles/theme.css";
import { ConfigProvider } from "./context/ConfigContext";
import { I18nProvider } from "./context/I18nContext";
import il8n from "./i18n";
import { PriceProvider } from "./context/PriceContext";
import { ThemeProvider } from "./context/ThemeContext";
import { WalletProvider } from "./context/WalletContext";
import StartupPage from "./pages/StartupPage";
import LoginPage from "./pages/LoginPage";
import NewWalletPage from "./pages/NewWalletPage";
import ImportPage from "./pages/ImportPage";
import HomePage from "./pages/HomePage";
import SendPage from "./pages/SendPage";
import ReceivePage from "./pages/ReceivePage";
import AddressBookPage from "./pages/AddressBookPage";
import SettingsPage from "./pages/SettingsPage";
import SearchPage from "./pages/SearchPage";
import AppLayout from "./components/AppLayout";
import Layout from "./components/Layout";
import MenuActions from "./components/MenuActions";

// Primera pantalla: login si ya hay una wallet configurada, si no, primer arranque
function Entry() {
    const navigate = useNavigate();
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        window.zent.config
            .get()
            .then(config => {
                if (active) navigate(config.walletFile ? "/login" : "/startup", { replace: true });
            })
            .catch(err => {
                if (active) setError(String((err && err.message) || err));
            });
        return () => {
            active = false;
        };
    }, [navigate]);

    return (
        <Layout>
            {error ? (
                <p className="help is-danger">
                    {il8n.config_load_error} {error}
                </p>
            ) : (
                <p className="has-text-centered">{il8n.loading_config}</p>
            )}
        </Layout>
    );
}

function App() {
    return (
        <HashRouter>
            <ConfigProvider>
                <PriceProvider>
                    <ThemeProvider>
                        <WalletProvider>
                            <I18nProvider>
                            <MenuActions />
                            <Routes>
                                <Route path="/" element={<Entry />} />
                                <Route path="/startup" element={<StartupPage />} />
                                <Route path="/login" element={<LoginPage />} />
                                <Route path="/new" element={<NewWalletPage />} />
                                <Route path="/import/seed" element={<ImportPage mode="seed" />} />
                                <Route path="/import/keys" element={<ImportPage mode="keys" />} />
                                <Route element={<AppLayout />}>
                                    <Route path="/home" element={<HomePage />} />
                                    <Route path="/send" element={<SendPage />} />
                                    <Route path="/receive" element={<ReceivePage />} />
                                    <Route path="/addressbook" element={<AddressBookPage />} />
                                    <Route path="/settings" element={<SettingsPage />} />
                                    <Route path="/search" element={<SearchPage />} />
                                </Route>
                            </Routes>
                            </I18nProvider>
                        </WalletProvider>
                    </ThemeProvider>
                </PriceProvider>
            </ConfigProvider>
        </HashRouter>
    );
}

createRoot(document.getElementById("root")).render(<App />);
