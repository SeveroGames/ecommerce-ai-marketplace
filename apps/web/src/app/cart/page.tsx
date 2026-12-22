"use client";

import { useState } from "react";
import { Trash2, CheckCircle2 } from "lucide-react";
import { useCart } from "@/components/CartContext";

export default function CartPage() {
  const { items, removeItem, clearCart, totalPrice } = useCart();
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [city, setCity] = useState("Ambato");
  const [address, setAddress] = useState("Av. Cevallos 123");

  const handleCheckout = async () => {
    setStatus("loading");
    setMessage("");
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userEmail: "cliente@nexomarket.ai",
        shippingAddress: { fullName: "Andrés Cliente", city, address },
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setStatus("error");
      setMessage(data.error ?? "No se pudo procesar la orden");
      return;
    }

    setStatus("success");
    setMessage(
      `Orden #${data.order.id.slice(0, 8)} creada y dividida en ${data.order.subOrders.length} sub-orden(es) por vendedor.`
    );
    clearCart();
  };

  if (status === "success") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="mt-3 text-xl font-bold text-emerald-900">¡Compra Confirmada!</h1>
        <p className="mt-2 text-sm text-emerald-700">{message}</p>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <h1 className="text-2xl font-bold">Tu Carrito Multi-Vendedor</h1>
        {items.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
            Tu carrito está vacío. Añade productos desde el catálogo.
          </p>
        ) : (
          items.map((item) => (
            <div
              key={item.productId}
              className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4"
            >
              <img src={item.image} alt={item.title} className="h-20 w-20 rounded-lg object-cover" />
              <div className="flex-1">
                <p className="text-xs font-medium text-indigo-600">{item.vendorName}</p>
                <h3 className="font-semibold">{item.title}</h3>
                <p className="text-sm text-slate-600">
                  {item.quantity} × ${item.price.toFixed(2)}
                </p>
              </div>
              <button
                onClick={() => removeItem(item.productId)}
                className="rounded-lg p-2 text-red-500 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold">Resumen de Orden</h2>
        <div className="space-y-2 text-sm">
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Ciudad"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Dirección de envío"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </div>
        <div className="flex justify-between border-t pt-4 text-lg font-bold">
          <span>Total</span>
          <span>${totalPrice.toFixed(2)}</span>
        </div>
        {status === "error" && <p className="text-xs text-red-600">{message}</p>}
        <button
          disabled={items.length === 0 || status === "loading"}
          onClick={handleCheckout}
          className="w-full rounded-lg bg-amber-400 py-2.5 font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
        >
          {status === "loading" ? "Procesando en RDS..." : "Finalizar Compra"}
        </button>
      </div>
    </div>
  );
}
