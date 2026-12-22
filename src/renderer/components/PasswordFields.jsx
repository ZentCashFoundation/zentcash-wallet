import il8n from "../i18n";

export default function PasswordFields({ password, confirm, onPassword, onConfirm }) {
    const mismatch = confirm !== "" && password !== confirm;
    return (
        <>
            <div className="field">
                <label className="label">{il8n.change_passwd_enter_new_passwd}</label>
                <div className="control">
                    <input
                        className="input"
                        type="password"
                        autoComplete="off"
                        placeholder={il8n.change_passwd_enter_new_passwd_input_placeholder}
                        value={password}
                        onChange={e => onPassword(e.target.value)}
                    />
                </div>
            </div>
            <div className="field">
                <label className="label">{il8n.change_passwd_confirm_new_passwd}</label>
                <div className="control">
                    <input
                        className={`input${mismatch ? " is-danger" : ""}`}
                        type="password"
                        autoComplete="off"
                        placeholder={il8n.change_passwd_confirm_new_passwd_input_placeholder}
                        value={confirm}
                        onChange={e => onConfirm(e.target.value)}
                    />
                </div>
                {mismatch && <p className="help is-danger">{il8n.change_passwd_passwd_mismatch_title}</p>}
            </div>
        </>
    );
}
