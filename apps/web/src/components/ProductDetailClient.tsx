"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Zap,
  Package,
  Plus,
  Minus,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { useCart } from "./CartContext";
import { useUiFeedback } from "./UiFeedbackProvider";

export function ProductDetailClient({
  product,
}: {
  product: {
    id: string;
    title: string;
    price: number;
    stock: number;
    images: string[];
  };
}) {
  const { addItem } = useCart();
  const { toast } = useUiFeedback();
  const router = useRouter();

  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const mainImage = product.images[selectedImage] ?? null;
  const inStock = product.stock > 0;

  const handleAddToCart = () => {
    if (!inStock) return;
    addItem(
      {
        productId: product.id,
        title: product.title,
        price: product.price,
        image: mainImage ?? "",
      },
      quantity
    );
    toast(`Se agregó ${quantity} ud(s). de "${product.title}" al carrito.`, "success");
  };

  const handleBuyNow = () => {
    if (!inStock) return;
    addItem(
      {
        productId: product.id,
        title: product.title,
        price: product.price,
        image: mainImage ?? "",
      },
      quantity
    );
    router.push("/cart");
  };

  return (
    <div className="contents">
      {/* Galería de imágenes */}
      <div className="space-y-3 lg:col-span-5">
        <div className="aspect-square overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          {mainImage ? (
            <img
              src={mainImage}
              alt={product.title}
              className="h-full w-full object-contain p-4"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-300">
              <Package className="h-20 w-20" />
            </div>
          )}
        </div>

        {product.images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {product.images.map((img, idx) => (
              <button
                key={img + idx}
                type="button"
                onClick={() => setSelectedImage(idx)}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition ${
                  idx === selectedImage
                    ? "border-amber-400 shadow-sm"
                    : "border-slate-200 hover:border-slate-400"
                }`}
              >
                <img
                  src={img}
                  alt={`${product.title} ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Caja de compra (derecha) */}
      <div className="lg:col-span-3">
        <div className="sticky top-24 space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-3xl font-extrabold text-slate-900">
              ${product.price.toFixed(2)}
            </p>
            <p className="mt-1 text-xs font-medium text-emerald-700">
              Envío gratis en todo el país
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-sm font-bold">
            {inStock ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span className="text-emerald-700">
                  En stock ({product.stock} uds.)
                </span>
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4 text-red-600" />
                <span className="text-red-700">Agotado</span>
              </>
            )}
          </div>

          {inStock && (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <span className="text-xs font-semibold text-slate-600">
                Cantidad:
              </span>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="rounded-lg border border-slate-200 bg-white p-1 text-slate-700 hover:bg-slate-100"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[1.5rem] text-center text-sm font-bold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(product.stock, q + 1))
                  }
                  className="rounded-lg border border-slate-200 bg-white p-1 text-slate-700 hover:bg-slate-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              disabled={!inStock}
              onClick={handleAddToCart}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
            >
              <ShoppingCart className="h-4 w-4" /> Agregar al carrito
            </button>
            <button
              disabled={!inStock}
              onClick={handleBuyNow}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-extrabold text-white transition hover:bg-orange-400 disabled:opacity-50"
            >
              <Zap className="h-4 w-4" /> Comprar ahora
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
