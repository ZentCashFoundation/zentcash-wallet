export default function ConfirmModal({
    title,
    children,
    confirmLabel = "OK",
    cancelLabel = "Cancel",
    danger = false,
    busy = false,
    onConfirm,
    onCancel
}) {
    return (
        <div className="modal is-active">
            <div className="modal-background" onClick={busy ? undefined : onCancel} />
            <div className="modal-card">
                <header className="modal-card-head">
                    <p className="modal-card-title">{title}</p>
                </header>
                <section className="modal-card-body">{children}</section>
                <footer className="modal-card-foot">
                    {onConfirm && (
                        <button
                            className={`button ${danger ? "is-danger" : "is-success"}${busy ? " is-loading" : ""}`}
                            onClick={onConfirm}
                            disabled={busy}
                        >
                            {confirmLabel}
                        </button>
                    )}
                    {onCancel && (
                        <button className="button" onClick={onCancel} disabled={busy}>
                            {cancelLabel}
                        </button>
                    )}
                </footer>
            </div>
        </div>
    );
}
