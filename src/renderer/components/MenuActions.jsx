import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "../context/WalletContext";
import donateInfo from "../donateInfo.json";

// Recibe las acciones del menú de la aplicación (que vive en el proceso principal) y navega
export default function MenuActions() {
    const navigate = useNavigate();
    const { reset } = useWallet();

    useEffect(
        () =>
            window.zent.onMenu(async action => {
                const closeWallet = async () => {
                    await window.zent.wallet.close();
                    reset();
                };

                switch (action) {
                    case "open": {
                        const file = await window.zent.dialogs.openWallet();
                        if (!file) return;
                        await closeWallet();
                        await window.zent.config.set("walletFile", file);
                        navigate("/login");
                        break;
                    }
                    case "new":
                        await closeWallet();
                        navigate("/new");
                        break;
                    case "restoreSeed":
                        await closeWallet();
                        navigate("/import/seed");
                        break;
                    case "restoreKeys":
                        await closeWallet();
                        navigate("/import/keys");
                        break;
                    case "lock":
                        await closeWallet();
                        navigate("/");
                        break;
                    case "password":
                    case "backup":
                        navigate("/settings", { state: { tab: "security" } });
                        break;
                    case "donate":
                        // La donación es una transacción normal con la dirección de los desarrolladores
                        navigate("/send", { state: { address: donateInfo.address, paymentID: donateInfo.paymentID } });
                        break;
                    default:
                        break;
                }
            }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [navigate]
    );

    return null;
}
