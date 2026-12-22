"use client";

import { useState } from "react";
import { Star, Send, MessageSquareQuote, UserCircle2 } from "lucide-react";
import { useUiFeedback } from "./UiFeedbackProvider";

export interface ProductReviewItem {
  id: string;
  rating: number;
  comment: string;
  userName: string;
  createdAt: string;
}

function StarsRow({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) {
  const cls = size === "md" ? "h-5 w-5" : "h-4 w-4";
  return (
    <div className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${cls} ${
            star <= Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "fill-slate-100 text-slate-300"
          }`}
        />
      ))}
    </div>
  );
}

export function ProductReviewsSection({
  productId,
  initialReviews,
}: {
  productId: string;
  initialReviews: ProductReviewItem[];
}) {
  const { toast } = useUiFeedback();
  const [reviews, setReviews] = useState(initialReviews);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const total = reviews.length;
  const avg =
    total > 0
      ? reviews.reduce((acc, r) => acc + r.rating, 0) / total
      : 0;

  const distribution = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.rating === star).length;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    return { star, count, pct };
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 3) {
      toast("Escribe un comentario de al menos 3 caracteres.", "info");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, rating, comment }),
      });

      const data = await res.json();
      if (res.status === 401) {
        toast("Inicia sesión para publicar tu reseña.", "info");
        return;
      }
      if (!res.ok) {
        toast(data.error ?? "No se pudo publicar tu reseña.", "error");
        return;
      }

      setReviews((prev) => [data.review, ...prev]);
      setComment("");
      setRating(5);
      toast("¡Gracias! Tu reseña fue publicada.", "success");
    } catch {
      toast("Error de conexión al guardar la reseña.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="resenas"
      className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="mb-6 flex items-center gap-2 border-b border-slate-100 pb-4">
        <MessageSquareQuote className="h-5 w-5 text-amber-500" />
        <h2 className="text-2xl font-extrabold text-slate-900">
          Opiniones de clientes
        </h2>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Resumen de calificaciones estilo Amazon */}
        <div className="space-y-4 lg:col-span-4">
          <div className="flex items-center gap-3">
            <span className="text-4xl font-extrabold text-slate-900">
              {total > 0 ? avg.toFixed(1) : "0.0"}
            </span>
            <div>
              <StarsRow rating={avg} size="md" />
              <p className="text-xs font-medium text-slate-500">
                {total} {total === 1 ? "valoración" : "valoraciones"} globales
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {distribution.map((row) => (
              <div key={row.star} className="flex items-center gap-2 text-xs">
                <span className="w-14 shrink-0 font-semibold text-indigo-700">
                  {row.star} {row.star === 1 ? "estrella" : "estrellas"}
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
                <span className="w-9 text-right font-semibold text-slate-600">
                  {row.pct}%
                </span>
              </div>
            ))}
          </div>

          {/* Formulario para dejar reseña */}
          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Escribir una reseña
            </h3>

            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  className="p-0.5 transition hover:scale-110"
                  aria-label={`Calificar con ${star} estrellas`}
                >
                  <Star
                    className={`h-6 w-6 ${
                      star <= (hoverRating || rating)
                        ? "fill-amber-400 text-amber-400"
                        : "fill-white text-slate-300"
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-xs font-semibold text-slate-600">
                {rating}/5
              </span>
            </div>

            <textarea
              required
              minLength={3}
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="¿Qué te pareció este producto? Calidad, envío, empaque..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
            />

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? "Publicando..." : "Publicar reseña"}
            </button>
          </form>
        </div>

        {/* Lista de reseñas */}
        <div className="space-y-4 lg:col-span-8">
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center">
              <p className="text-sm font-medium text-slate-600">
                Aún no hay reseñas para este producto.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                ¡Sé el primero en compartir tu opinión!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {reviews.map((r) => (
                <article key={r.id} className="space-y-2 py-4 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <UserCircle2 className="h-6 w-6 text-slate-400" />
                      <span className="text-sm font-bold text-slate-900">
                        {r.userName}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">
                      {new Date(r.createdAt).toLocaleDateString("es-EC", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StarsRow rating={r.rating} />
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      Compra verificada
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700">
                    {r.comment}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
