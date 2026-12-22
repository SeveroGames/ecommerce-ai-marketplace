"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquarePlus, Send, CheckCircle2, Clock } from "lucide-react";
import { useUiFeedback } from "./UiFeedbackProvider";

export interface CustomerTicketItem {
  id: string;
  category: "DOUBT" | "CLAIM" | "REFUND" | "ACCOUNT_RECOVERY";
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  reply: string | null;
  handledBy: string | null;
  createdAt: string;
}

const CATEGORY_LABELS: Record<CustomerTicketItem["category"], string> = {
  DOUBT: "Duda",
  CLAIM: "Reclamo",
  REFUND: "Reembolso",
  ACCOUNT_RECOVERY: "Recuperación de Cuenta",
};

const STATUS_BADGE: Record<CustomerTicketItem["status"], string> = {
  OPEN: "bg-amber-50 text-amber-700 ring-amber-600/20",
  IN_PROGRESS: "bg-blue-50 text-blue-700 ring-blue-600/20",
  RESOLVED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};

export function CustomerSupportTickets({
  initialTickets,
}: {
  initialTickets: CustomerTicketItem[];
}) {
  const { toast } = useUiFeedback();
  const router = useRouter();
  const [tickets, setTickets] = useState(initialTickets);
  const [category, setCategory] = useState<CustomerTicketItem["category"]>("DOUBT");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, subject, message }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "No se pudo enviar tu solicitud.", "error");
        return;
      }

      const newTicket: CustomerTicketItem = {
        id: data.ticket.id,
        category: data.ticket.category,
        subject: data.ticket.subject,
        message: data.ticket.message,
        status: data.ticket.status,
        reply: null,
        handledBy: null,
        createdAt: new Date().toISOString(),
      };

      setTickets((prev) => [newTicket, ...prev]);
      setSubject("");
      setMessage("");
      toast("Tu solicitud fue enviada al equipo de Soporte.", "success");
      router.refresh();
    } catch {
      toast("Error de conexión al enviar tu solicitud.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Formulario para abrir un nuevo ticket */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
          <MessageSquarePlus className="h-5 w-5 text-indigo-600" />
          <h2 className="text-lg font-bold text-slate-900">
            Contactar a Soporte
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tipo de solicitud
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as CustomerTicketItem["category"])
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
              >
                <option value="DOUBT">Duda</option>
                <option value="CLAIM">Reclamo</option>
                <option value="REFUND">Reembolso</option>
                <option value="ACCOUNT_RECOVERY">Recuperación de cuenta</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Asunto
              </label>
              <input
                required
                minLength={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ej: Estado de mi pedido ORD-2026-..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Mensaje detallado
            </label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe tu duda, reclamo, reembolso o solicitud..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Enviando..." : "Enviar solicitud"}
            </button>
          </div>
        </form>
      </section>

      {/* Historial de tickets */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            Mis Solicitudes a Soporte ({tickets.length})
          </h2>
        </div>

        {tickets.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            Aún no has enviado ninguna solicitud a soporte.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {tickets.map((t) => (
              <div key={t.id} className="space-y-2.5 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="mr-2 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                      {CATEGORY_LABELS[t.category]}
                    </span>
                    <span className="font-bold text-slate-900">{t.subject}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${STATUS_BADGE[t.status]}`}
                  >
                    {t.status === "RESOLVED" ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {t.status}
                  </span>
                </div>

                <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                  {t.message}
                </p>

                {t.reply && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                    <span className="font-bold">
                      Respuesta ({t.handledBy ?? "Soporte"}):
                    </span>{" "}
                    {t.reply}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
