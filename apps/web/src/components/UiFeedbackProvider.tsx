"use client";

import React, { createContext, useContext, useState } from "react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

interface UiFeedbackContextType {
  toast: (message: string, type?: ToastType) => void;
  confirmAction: (options: ConfirmOptions) => Promise<boolean>;
}

const UiFeedbackContext = createContext<UiFeedbackContextType | null>(null);

export function UiFeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    options: ConfirmOptions;
    resolve: (val: boolean) => void;
  } | null>(null);

  const toast = (message: string, type: ToastType = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const confirmAction = (options: ConfirmOptions) =>
    new Promise<boolean>((resolve) => {
      setConfirmState({ options, resolve });
    });

  const handleConfirmClose = (result: boolean) => {
    if (confirmState) {
      confirmState.resolve(result);
      setConfirmState(null);
    }
  };

  return (
    <UiFeedbackContext.Provider value={{ toast, confirmAction }}>
      {children}

      {/* Contenedor de Toasts (esquina superior derecha) */}
      <div className="fixed right-5 top-20 z-[100] flex w-full max-w-sm flex-col gap-2.5 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-xl backdrop-blur-md transition ${
              t.type === "success"
                ? "border-emerald-200 bg-emerald-50/95 text-emerald-900"
                : t.type === "error"
                ? "border-red-200 bg-red-50/95 text-red-900"
                : "border-slate-200 bg-white/95 text-slate-900"
            }`}
          >
            {t.type === "success" && (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            )}
            {t.type === "error" && (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            )}
            {t.type === "info" && (
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
            )}
            <p className="flex-1 leading-snug">{t.message}</p>
            <button
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Modal propio de Confirmación */}
      {confirmState && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  confirmState.options.danger
                    ? "bg-red-100 text-red-600"
                    : "bg-amber-100 text-amber-600"
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {confirmState.options.title}
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  {confirmState.options.message}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                onClick={() => handleConfirmClose(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {confirmState.options.cancelText ?? "Cancelar"}
              </button>
              <button
                onClick={() => handleConfirmClose(true)}
                className={`rounded-xl px-4 py-2 text-sm font-bold text-white shadow-sm transition ${
                  confirmState.options.danger
                    ? "bg-red-600 hover:bg-red-500"
                    : "bg-slate-900 hover:bg-slate-800"
                }`}
              >
                {confirmState.options.confirmText ?? "Confirmar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </UiFeedbackContext.Provider>
  );
}

export function useUiFeedback() {
  const ctx = useContext(UiFeedbackContext);
  if (!ctx) {
    throw new Error("useUiFeedback debe usarse dentro de UiFeedbackProvider");
  }
  return ctx;
}
