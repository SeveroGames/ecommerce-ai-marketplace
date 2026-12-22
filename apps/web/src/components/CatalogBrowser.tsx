"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Package, Store, Tag } from "lucide-react";

export interface CatalogProduct {
  id: string;
  title: string;
  slug: string;
  price: number;
  stock: number;
  images: string[];
  category: { name: string; slug: string };
  vendor: { storeName: string };
}

export function CatalogBrowser({
  products,
  categories,
}: {
  products: CatalogProduct[];
  categories: { name: string; slug: string }[];
}) {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat =
        selectedCategory === "ALL" || p.category.slug === selectedCategory;
      const matchText =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.name.toLowerCase().includes(q) ||
        p.vendor.storeName.toLowerCase().includes(q);
      return matchCat && matchText;
    });
  }, [products, selectedCategory, query]);

  return (
    <div className="space-y-6">
      {/* Buscador y filtros por categoría */}
      <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar productos, categorías o tiendas..."
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-amber-400 focus:bg-white focus:ring-2 focus:ring-amber-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("ALL")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              selectedCategory === "ALL"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Todas ({products.length})
          </button>
          {categories.map((cat) => {
            const count = products.filter(
              (p) => p.category.slug === cat.slug
            ).length;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  selectedCategory === cat.slug
                    ? "bg-amber-400 text-slate-950"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Grilla de productos */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No hay productos que coincidan con tu filtro.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((p) => (
            <Link
              key={p.id}
              href={`/products/${p.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md"
            >
              <div className="aspect-square overflow-hidden bg-slate-50">
                {p.images[0] ? (
                  <img
                    src={p.images[0]}
                    alt={p.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-300">
                    <Package className="h-10 w-10" />
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col gap-2 p-4">
                <span className="inline-flex w-fit items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                  <Tag className="h-3 w-3" /> {p.category.name}
                </span>

                <h3 className="line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-indigo-700">
                  {p.title}
                </h3>

                <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Store className="h-3 w-3" /> {p.vendor.storeName}
                </p>

                <div className="mt-auto flex items-baseline justify-between pt-2">
                  <span className="text-lg font-extrabold text-slate-900">
                    ${p.price.toFixed(2)}
                  </span>
                  <span
                    className={`text-[11px] font-semibold ${
                      p.stock > 0 ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {p.stock > 0 ? `${p.stock} disp.` : "Agotado"}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
