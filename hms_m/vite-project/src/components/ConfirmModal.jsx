import React from "react";

export default function ConfirmModal({ open, title, message, onConfirm, onCancel, confirmLabel = "Confirm", cancelLabel = "Cancel" }) {
    if (!open) return null;

    return (
        <div className="modal-overlay">
            <div className="confirm-modal">
                <div className="confirm-modal-icon">?</div>

                {title && <h3>{title}</h3>}

                {message && <p>{message}</p>}

                <div className="confirm-modal-actions">
                    <button type="button" className="secondary-button" onClick={onCancel}>{cancelLabel}</button>
                    <button type="button" className="danger-button" onClick={onConfirm}>{confirmLabel}</button>
                </div>
            </div>
        </div>
    );
}
