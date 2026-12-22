"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  MessageSquare,
  KeyRound,
  Send,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";

interface TicketItem {
  id: string;
  category: "DOUBT" | "CLAIM" | "REFUND" | "ACCOUNT_RECOVERY";
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  reply: string | null;
  handledBy: string | null;
  user: { id: string; fullName: string; email: string };
}

interface CustomerItem {
  id: string;
  fullName: string;
  email: string;
}

const CATEGORY_LABEL: Record<TicketItem["category"], string> = {
  DOUBT: "Duda",
  CLAIM: "Reclamo",
  REFUND: "Reembolso",
  ACCOUNT_RECOVERY: "Recuperación de Cuenta",
};

export function SupportWorkspace({
  initialTickets,
  customers,
}: {
  initialTickets: TicketItem[];
  customers: CustomerItem[];
}) {
  const router = useRouter();
  const [tickets, setTickets] = useState(initialTickets);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [statuses, setStatuses] = useState<Record<string, TicketItem["status"]>>({});
  const [passwords, setPasswords] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const handleReply = async (ticketId: string) => {
    const reply = replies[ticketId]?.trim();
    if (!reply) return;

    const status = statuses[ticketId] ?? "RESOLVED";
    const res = await fetch("/api/support/tickets", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId, status, reply }),
    });

    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error ?? "No se pudo responder." });
      return;
    }

    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? { ...t, reply: data.ticket.reply, status: data.ticket.status, handledBy: data.ticket.handledBy }
          : t
      )
    );
    setReplies((prev) => ({ ...prev, [ticketId]: "" }));
    setFeedback({ type: "ok", text: "Respuesta enviada y ticket actualizado." });
    router.refresh();
  };

  const handleResetPassword = async (customerId: string) => {
    const newPassword = passwords[customerId]?.trim();
    if (!newPassword || newPassword.length < 6) {
      setFeedback({ type: "err", text: "La contraseña debe tener al menos 6 caracteres." });
      return;
    }

    const res = await fetch("/api/support/reset-customer-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId, newPassword }),
    });

    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error ?? "Error al cambiar contraseña." });
      return;
    }

    setPasswords((prev) => ({ ...prev, [customerId]: "" }));
    setFeedback({ type: "ok", text: data.message });
  };

  return (
    <div className="space-y-8">
      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${
            feedback.type === "ok"
              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
              : "bg-red-50 text-red-700 ring-1 ring-red-600/20"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <ShieldAlert className="h-4 w-4" />
          )}
          {feedback.text}
        </div>
      )}

      {/* Tickets de Clientes */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
          <MessageSquare className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-bold text-slate-900">
            Tickets de Clientes ({tickets.length})
          </h2>
        </div>

        {tickets.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            No hay dudas, reclamos, reembolsos ni solicitudes de recuperación pendientes.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {tickets.map((t) => (
              <div key={t.id} className="space-y-3 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="mr-2 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                      {CATEGORY_LABEL[t.category]}
                    </span>
                    <span className="font-bold text-slate-900">{t.subject}</span>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Cliente: {t.user.fullName} ({t.user.email})
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    {t.status}
                  </span>
                </div>

                <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                  {t.message}
                </p>

                {t.reply && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                    <span className="font-bold">Respuesta ({t.handledBy ?? "Soporte"}):</span>{" "}
                    {t.reply}
                  </p>
                )}

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={replies[t.id] ?? ""}
                    onChange={(e) =>
                      setReplies((prev) => ({ ...prev, [t.id]: e.target.value }))
                    }
                    placeholder="Escribe una respuesta para el cliente..."
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                  />
                  <select
                    value={statuses[t.id] ?? t.status}
                    onChange={(e) =>
                      setStatuses((prev) => ({
                        ...prev,
                        [t.id]: e.target.value as TicketItem["status"],
                      }))
                    }
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="IN_PROGRESS">En progreso</option>
                    <option value="RESOLVED">Resuelto</option>
                    <option value="OPEN">Abierto</option>
                  </select>
                  <button
                    onClick={() => handleReply(t.id)}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    <Send className="h-3.5 w-3.5" /> Responder
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recuperación de contraseña (solo CUSTOMER) */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-amber-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Recuperación de Contraseña (Solo Clientes)
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Soporte únicamente puede cambiar la contraseña de cuentas con rol CUSTOMER.
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {customers.length === 0 ? (
            <p className="px-6 py-6 text-sm text-slate-500">
              No hay clientes registrados aún.
            </p>
          ) : (
            customers.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">{c.fullName}</p>
                  <p className="text-xs text-slate-500">{c.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    placeholder="Nueva contraseña (mín. 6)"
                    value={passwords[c.id] ?? ""}
                    onChange={(e) =>
                      setPasswords((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    className="w-48 rounded-xl border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-amber-400"
                  />
                  <button
                    onClick={() => handleResetPassword(c.id)}
                    className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    Cambiar clave
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
