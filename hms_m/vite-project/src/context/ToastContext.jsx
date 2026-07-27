import React, { createContext, useContext, useState, useCallback } from "react";

const ToastContext = createContext(null);

function ToastItem({ toast, onClose }) {
    return (
        <div className={`toast-item toast-${toast.type || "info"}`}>
            <div className="toast-message">{toast.message}</div>
            <button className="toast-close" onClick={() => onClose(toast.id)} aria-label="Close">×</button>
        </div>
    );
}

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const showToast = useCallback((message, type = "info", timeout = 4000) => {
        const id = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        const toast = { id, message, type };

        setToasts((t) => [toast, ...t]);

        if (timeout > 0) {
            setTimeout(() => {
                setToasts((t) => t.filter((x) => x.id !== id));
            }, timeout);
        }

        return id;
    }, []);

    const removeToast = useCallback((id) => {
        setToasts((t) => t.filter((x) => x.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ showToast, removeToast }}>
            {children}

            <div className="toast-container" aria-live="polite">
                {toasts.map((toast) => (
                    <ToastItem key={toast.id} toast={toast} onClose={removeToast} />
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error("useToast must be used within a ToastProvider");
    }
    return ctx.showToast;
}
