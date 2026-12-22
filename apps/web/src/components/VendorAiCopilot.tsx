"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2, PlusCircle, CheckCircle2 } from "lucide-react";

interface Category {
  id: string;
  name: string;
}

interface VendorAiCopilotProps {
  vendorId: string;
  categories: Category[];
}

export function VendorAiCopilot({ vendorId, categories }: VendorAiCopilotProps) {
  const router = useRouter();

  const [productName, setProductName] = useState("");
  const [keywords, setKeywords] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [imageUrl, setImageUrl] = useState("");

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [source, setSource] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const handleGenerate = async () => {
    if (productName.trim().length < 3) {
      setFeedback({ type: "err", text: "Escribe al menos 3 caracteres en el nombre del producto." });
      return;
    }

    setGenerating(true);
    setFeedback(null);
    setSource(null);

    try {
      const res = await fetch("/api/ai/vendor-copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productName, keywords }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error ?? "No se pudo generar el contenido." });
        return;
      }

      setTitle(data.title ?? productName);
      setDescription(data.description ?? "");
      setTagsText(Array.isArray(data.tags) ? data.tags.join(", ") : "");
      setSource(data.source ?? "amazon-bedrock");
    } catch {
      setFeedback({ type: "err", text: "Error de conexión con el Copiloto IA." });
    } finally {
      setGenerating(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const parsedTags = tagsText
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendorId,
          categoryId,
          title: title.trim() || productName.trim(),
          description: description.trim(),
          price: Number(price),
          stock: Number(stock),
          imageUrl: imageUrl.trim() || undefined,
          tags: parsedTags,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error ?? "Verifica los campos del producto." });
        return;
      }

      setFeedback({ type: "ok", text: "Producto publicado correctamente en Amazon RDS." });
      setProductName("");
      setKeywords("");
      setTitle("");
      setDescription("");
      setTagsText("");
      setPrice("");
      setStock("10");
      setImageUrl("");
      setSource(null);
      router.refresh();
    } catch {
      setFeedback({ type: "err", text: "Error al publicar el producto." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-indigo-200/80 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 bg-gradient-to-r from-indigo-50 to-slate-50 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Copiloto IA de Vendedor
            </h2>
            <p className="text-xs text-slate-500">
              Genera título SEO, descripción persuasiva y tags con Amazon Bedrock
            </p>
          </div>
        </div>
        {source && (
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
            Motor: {source}
          </span>
        )}
      </div>

      <form onSubmit={handlePublish} className="space-y-5 p-6">
        {/* Fila 1: Inputs para IA */}
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nombre base del producto
            </label>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Ej: Silla Ergonómica Mesh"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Palabras clave (opcional)
            </label>
            <input
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="Ej: oficina, lumbar, transpirable"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-60"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Generando...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" /> Generar con IA (Bedrock)
                </>
              )}
            </button>
          </div>
        </div>

        {/* Fila 2: Resultado editable */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Título optimizado SEO
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Se autocompletará al usar el Copiloto IA..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Descripción persuasiva
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descripción optimizada para conversión..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tags (separados por coma)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="ergonomia, oficina, silla, mesh"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              URL de imagen (opcional)
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        {/* Fila 3: Precio, Stock, Categoría y Publicar */}
        <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Precio (USD)
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="89.99"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Stock inicial
            </label>
            <input
              type="number"
              min="0"
              required
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Categoría
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving || categories.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
            >
              <PlusCircle className="h-4 w-4" />
              {saving ? "Publicando..." : "Publicar Producto"}
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold ${
              feedback.type === "ok"
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                : "bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20"
            }`}
          >
            {feedback.type === "ok" && <CheckCircle2 className="h-4 w-4" />}
            {feedback.text}
          </div>
        )}
      </form>
    </section>
  );
}
