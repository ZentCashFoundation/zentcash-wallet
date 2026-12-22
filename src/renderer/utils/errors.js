import il8n from "../i18n";

// Convierte el resultado de un fallo del backend en un mensaje para mostrar
export const walletError = result => {
    switch (result && result.code) {
        case "INSTALL_DIR":
            return il8n.no_saving_in_install_dir;
        case "SAVE_FAILED":
            return il8n.not_saved_successfully;
        case "INVALID_HEIGHT":
            return il8n.please_enter_valid_height;
        case "SEED_MISMATCH":
            return "The seed you input did not match the seed of the new wallet. Try again.";
        default:
            return (result && result.error) || il8n.import_import_wallet_error_message;
    }
};
