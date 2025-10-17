"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";

type ToastType = "success" | "error" | "info" | "warning";

interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextValue {
  toasts: Toast[];
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  hideToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback(
    (message: string, type: ToastType = "info", duration = 5000) => {
      const id = Math.random().toString(36).substring(7);

      // Ensure message is always human readable
      let messageStr: string;
      if (typeof message === "string") {
        messageStr = message;
      } else if (message && typeof message === "object") {
        messageStr =
          (typeof (message as any).message === "string" && (message as any).message) ||
          (typeof (message as any).error === "string" && (message as any).error) ||
          JSON.stringify(message);
      } else {
        messageStr = String(message);
      }

      const toast: Toast = { id, message: messageStr, type, duration };

      setToasts((prev) => [...prev, toast]);

      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
      }
    },
    []
  );

  const hideToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, showToast, hideToast }}>
      {children}
      <ToastContainer toasts={toasts} onClose={hideToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}

function ToastContainer({
  toasts,
  onClose,
}: {
  toasts: Toast[];
  onClose: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-6 left-1/2 z-[120] flex w-full max-w-md -translate-x-1/2 flex-col gap-3 px-4 sm:px-0">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onClose={onClose} />
      ))}
    </div>
  );
}

function ToastItem({
  toast,
  onClose,
}: {
  toast: Toast;
  onClose: (id: string) => void;
}) {
  const typeStyles = {
    success: "bg-emerald-500/90 border-emerald-400 text-white",
    error: "bg-rose-500/95 border-rose-400 text-white",
    warning: "bg-amber-400/95 border-amber-300 text-slate-900",
    info: "bg-blue-500/90 border-blue-400 text-white",
  };

  const icons = {
    success: "✓",
    error: "✕",
    warning: "⚠",
    info: "ℹ",
  };

  return (
    <div
      className={`${typeStyles[toast.type]} backdrop-blur border shadow-[0_20px_45px_rgba(15,23,42,0.25)] rounded-2xl px-5 py-4 animate-in slide-in-from-top`}
    >
      <div className="flex items-start gap-3">
        <div className="text-lg">{icons[toast.type]}</div>
        <div className="text-sm leading-snug">{toast.message}</div>
        <button
          onClick={() => onClose(toast.id)}
          className="ml-2 text-base opacity-70 transition hover:opacity-100"
          aria-label="Close notification"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
