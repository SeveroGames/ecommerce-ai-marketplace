"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, Package } from "lucide-react";
import { getLocalTrackingParams, trackProductView } from "@/lib/tracking";

interface RecProduct {
  id: string;
  title: string;
  price: number;
  stock: number;
  images: string[];
  vendorName: string;
}

export function RecommendedProducts() {
  const [products, setProducts] = useState<RecProduct[]>([]);
  const [personalized, setPersonalized] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const qs = getLocalTrackingParams();
    fetch(`/api/recommendations${qs ? `?${qs}` : ""}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.products) return;
        setProducts(data.products);
        setPersonalized(Boolean(data.personalized));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading || products.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-amber-500" />
          <h2 className="text-xl font-extrabold text-slate-900">
            {personalized
              ? "Recomendados según tus búsquedas y clics"
              : "Productos destacados"}
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {products.map((p) => (
          <Link
            key={p.id}
            href={`/products/${p.id}`}
            onClick={() => trackProductView(p.id)}
            className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-300 hover:shadow-md"
          >
            <div className="aspect-square bg-slate-50">
              {p.images?.[0] ? (
                <img
                  src={p.images[0]}
                  alt={p.title}
                  className="h-full w-full object-cover transition group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-300">
                  <Package className="h-10 w-10" />
                </div>
              )}
            </div>
            <div className="space-y-1 p-3">
              <p className="truncate text-sm font-bold text-slate-900">
                {p.title}
              </p>
              <p className="text-[11px] text-slate-500">{p.vendorName}</p>
              <p className="text-base font-extrabold text-indigo-700">
                ${p.price.toFixed(2)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
