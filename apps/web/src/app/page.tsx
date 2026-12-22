"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, ShoppingCart, Sparkles, PackageCheck } from "lucide-react";
import { useCart } from "@/components/CartContext";
import { useUiFeedback } from "@/components/UiFeedbackProvider";
import { RecommendedProducts } from "@/components/RecommendedProducts";
import { trackSearch, trackProductView } from "@/lib/tracking";

interface Product {
  id: string;
  slug: string;
  title: string;
  description: string;
  price: string;
  stock: number;
  images: string[];
  tags: string[];
  vendor: { storeName: string };
  category: { name: string; slug?: string };
}

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [recVersion, setRecVersion] = useState(0);
  const { addItem } = useCart();
  const { toast } = useUiFeedback();

  const fetchProducts = async (search = "") => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/products${search ? `?q=${encodeURIComponent(search)}` : ""}`
      );
      const data = await res.json();
      setProducts(data.products ?? []);
    } catch {
      toast("No se pudieron cargar los productos.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length >= 2) {
      trackSearch(query);
      setRecVersion((v) => v + 1);
    }
    fetchProducts(query);
  };

  const handleAdd = (product: Product) => {
    if (product.stock <= 0) {
      toast("Este producto está agotado.", "info");
      return;
    }
    trackProductView(product.id);
    addItem({
      productId: product.id,
      title: product.title,
      price: Number(product.price),
      image: product.images[0],
      vendorName: product.vendor.storeName,
    });
    setAddedId(product.id);
    setRecVersion((v) => v + 1);
    toast(`"${product.title}" añadido al carrito.`, "success");
    setTimeout(() => setAddedId(null), 1200);
  };

  // Extrae categorías únicas de los productos cargados
  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      const name = p.category?.name ?? "General";
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "ALL") return products;
    return products.filter(
      (p) => (p.category?.name ?? "General") === selectedCategory
    );
  }, [products, selectedCategory]);

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-8 text-white shadow-xl sm:p-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl" />
        <div className="relative max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-xs font-medium text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            Potenciado con Amazon Bedrock • RDS PostgreSQL • EC2
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-tight">
            Encuentra todo para tu setup con{" "}
            <span className="text-amber-400">IA inteligente</span>
          </h1>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            Marketplace multi-vendedor con órdenes divididas automáticas,
            catálogo en tiempo real y recomendaciones personalizadas.
          </p>
          <form onSubmit={handleSearch} className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar teclados, lámparas, audífonos..."
                className="w-full rounded-xl bg-white py-3 pl-10 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 shadow-sm outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-300 active:scale-[0.98]"
            >
              Buscar
            </button>
          </form>
        </div>
      </section>

      {/* Recomendaciones personalizadas según búsquedas y clics */}
      <RecommendedProducts key={recVersion} />

      {/* Filtros por categoría + Grid de Productos */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Catálogo Destacado
            </h2>
            <p className="text-sm text-slate-500">
              Productos verificados de tiendas aprobadas
            </p>
          </div>
          {!loading && (
            <span className="rounded-full bg-slate-200/70 px-3 py-1 text-xs font-semibold text-slate-700">
              {filteredProducts.length} resultado
              {filteredProducts.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {/* Barra de filtros por categoría */}
        {!loading && categories.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("ALL")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                selectedCategory === "ALL"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
              }`}
            >
              Todas ({products.length})
            </button>
            {categories.map(([name, count]) => (
              <button
                key={name}
                type="button"
                onClick={() => setSelectedCategory(name)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  selectedCategory === name
                    ? "bg-amber-400 text-slate-950 shadow-sm"
                    : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                }`}
              >
                {name} ({count})
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="h-44 rounded-xl bg-slate-200" />
                <div className="mt-4 h-4 w-3/4 rounded bg-slate-200" />
                <div className="mt-2 h-3 w-1/2 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-sm font-medium text-slate-600">
              No se encontraron productos para esta búsqueda o categoría.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg"
              >
                <Link
                  href={`/products/${product.slug}`}
                  onClick={() => trackProductView(product.id)}
                  className="relative block overflow-hidden bg-slate-100"
                >
                  <img
                    src={product.images[0]}
                    alt={product.title}
                    className="h-52 w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800 shadow-sm backdrop-blur-sm">
                    {product.category.name}
                  </span>
                </Link>

                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs font-semibold text-indigo-600">
                    {product.vendor.storeName}
                  </p>
                  <Link
                    href={`/products/${product.slug}`}
                    onClick={() => trackProductView(product.id)}
                  >
                    <h3 className="mt-1 line-clamp-2 text-base font-bold leading-snug text-slate-900 transition group-hover:text-indigo-700">
                      {product.title}
                    </h3>
                  </Link>
                  <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-500">
                    {product.description}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div>
                      <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-400">
                        {product.stock > 0 ? `${product.stock} disp.` : "Agotado"}
                      </span>
                      <span className="text-xl font-extrabold text-slate-900">
                        ${Number(product.price).toFixed(2)}
                      </span>
                    </div>
                    <button
                      disabled={product.stock <= 0}
                      onClick={() => handleAdd(product)}
                      className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${
                        addedId === product.id
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-900 text-white hover:bg-slate-800"
                      }`}
                    >
                      {addedId === product.id ? (
                        <>
                          <PackageCheck className="h-3.5 w-3.5" /> Añadido
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="h-3.5 w-3.5" /> Añadir
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
