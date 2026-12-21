import { useState, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { CheckCircle, AlertCircle, Info, X } from "lucide-react";
import { ToastContext } from "./ToastContext";
import "./Toast.scss";

const ICONS = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (message, type = "info", duration = 3500) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => {
          dismiss(id);
        }, duration);
      }
      return id;
    },
    [dismiss],
  );

  const toast = useMemo(
    () => ({
      show,
      success: (msg, duration) => show(msg, "success", duration),
      error: (msg, duration) => show(msg, "error", duration),
      info: (msg, duration) => show(msg, "info", duration),
      dismiss,
    }),
    [show, dismiss],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {typeof document !== "undefined" &&
        createPortal(
          <div className="toast-viewport" aria-live="polite" aria-atomic="true">
            {toasts.map((item) => {
              const Icon = ICONS[item.type] || Info;
              return (
                <div
                  key={item.id}
                  className={`toast-item toast-item--${item.type}`}
                  role="status"
                >
                  <Icon size={18} className="toast-item__icon" />
                  <span className="toast-item__message">{item.message}</span>
                  <button
                    type="button"
                    className="toast-item__close"
                    onClick={() => dismiss(item.id)}
                    aria-label="Dismiss notification"
                  >
                    <X size={15} />
                  </button>
                </div>
              );
            })}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
};
