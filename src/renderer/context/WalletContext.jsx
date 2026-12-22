import { createContext, useContext, useEffect, useState } from "react";

const WalletContext = createContext(null);

export const useWallet = () => useContext(WalletContext);

export function WalletProvider({ children }) {
    const [address, setAddress] = useState("");
    const [balance, setBalance] = useState(null);
    const [sync, setSync] = useState(null);
    const [transactions, setTransactions] = useState([]);
    const [nodeFee, setNodeFee] = useState(0);

    useEffect(
        () =>
            window.zent.onEvent((type, data) => {
                if (type === "primaryAddress") setAddress(data);
                if (type === "balance") setBalance(data);
                if (type === "syncStatus") setSync(data);
                if (type === "transactionList") setTransactions(data);
                if (type === "nodeFee") setNodeFee(data);
            }),
        []
    );

    const reset = () => {
        setAddress("");
        setBalance(null);
        setSync(null);
        setTransactions([]);
        setNodeFee(0);
    };

    return (
        <WalletContext.Provider value={{ address, balance, sync, transactions, nodeFee, reset }}>
            {children}
        </WalletContext.Provider>
    );
}
