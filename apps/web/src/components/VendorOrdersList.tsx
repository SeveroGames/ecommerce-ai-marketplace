"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Receipt, Package, Hash, Store } from "lucide-react";
import { useUiFeedback } from "./UiFeedbackProvider";

type OrderStatus =
  | "PAGADO"
  | "PREPARANDO"
  | "ENVIADO"
  | "EN_CAMINO"
  | "ENTREGADO"
  | "CANCELADO";

export interface VendorSubOrderItem {
  id: string;
  status: OrderStatus;
  subtotal: number;
  createdAt: string;
  storeName?: string;
  items: {
    id: string;
    quantity: number;
    unitPrice: number;
    productTitle: string;
  }[];
  order: {
    orderNumber: string;
    trackingCode: string;
    user: {
      fullName: string;
      email: string;
      shippingFullName: string | null;
      shippingCountry: string | null;
      shippingCity: string | null;
      shippingAddress1: string | null;
      shippingAddress2: string | null;
      billingFullName: string | null;
      billingCedula: string | null;
      billingCountry: string | null;
      billingCity: string | null;
      billingAddress1: string | null;
      billingAddress2: string | null;
    };
  };
}

const STATUS_BADGE: Record<OrderStatus, string> = {
  PAGADO: "bg-blue-50 text-blue-700 ring-blue-600/20",
  PREPARANDO: "bg-amber-50 text-amber-700 ring-amber-600/20",
  ENVIADO: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  EN_CAMINO: "bg-purple-50 text-purple-700 ring-purple-600/20",
  ENTREGADO: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  CANCELADO: "bg-red-50 text-red-700 ring-red-600/20",
};

export function VendorOrdersList({
  initialSubOrders,
}: {
  initialSubOrders: VendorSubOrderItem[];
}) {
  const { toast } = useUiFeedback();
  const router = useRouter();
  const [subOrders, setSubOrders] = useState(initialSubOrders);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Mantiene la lista sincronizada si el servidor devuelve nuevas órdenes
  useEffect(() => {
    setSubOrders(initialSubOrders);
  }, [initialSubOrders]);

  const handleStatusChange = async (subOrderId: string, status: OrderStatus) => {
    setUpdatingId(subOrderId);
    try {
      const res = await fetch("/api/vendor/suborders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subOrderId, status }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "No se pudo actualizar el estado.", "error");
        return;
      }

      setSubOrders((prev) =>
        prev.map((so) => (so.id === subOrderId ? { ...so, status } : so))
      );
      toast(`Pedido actualizado a: ${status.replace("_", " ")}`, "success");
      router.refresh();
    } catch {
      toast("Error de conexión al actualizar el pedido.", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  if (!subOrders || subOrders.length === 0) {
    return (
      <p className="px-6 py-10 text-center text-sm text-slate-500">
        Aún no has recibido órdenes de compra en tu tienda.
      </p>
    );
  }

  return (
    <div className="divide-y divide-slate-200">
      {subOrders.map((so) => {
        const u = so.order.user;
        const badgeClass =
          STATUS_BADGE[so.status] ??
          "bg-slate-100 text-slate-700 ring-slate-300";

        return (
          <div key={so.id} className="space-y-4 p-6">
            {/* Cabecera de la orden + Selector de estado */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-slate-900">
                    <Hash className="h-3.5 w-3.5 text-slate-400" />
                    {so.order.orderNumber}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                    Código: {so.order.trackingCode}
                  </span>
                  {so.storeName && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                      <Store className="h-3 w-3" /> {so.storeName}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${badgeClass}`}
                  >
                    {so.status.replace("_", " ")}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Cliente: {u.fullName} ({u.email}) • Subtotal:{" "}
                  <span className="font-bold text-slate-800">
                    ${Number(so.subtotal).toFixed(2)}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-500">
                  Estado:
                </label>
                <select
                  disabled={updatingId === so.id}
                  value={so.status}
                  onChange={(e) =>
                    handleStatusChange(so.id, e.target.value as OrderStatus)
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 disabled:opacity-50"
                >
                  <option value="PAGADO">PAGADO</option>
                  <option value="PREPARANDO">PREPARANDO</option>
                  <option value="ENVIADO">ENVIADO</option>
                  <option value="EN_CAMINO">EN CAMINO</option>
                  <option value="ENTREGADO">ENTREGADO</option>
                  <option value="CANCELADO">CANCELADO</option>
                </select>
              </div>
            </div>

            {/* Items comprados */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Package className="h-3.5 w-3.5" /> Productos y unidades
              </div>
              {so.items.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No hay ítems detallados para esta orden.
                </p>
              ) : (
                <ul className="divide-y divide-slate-200/60 text-sm">
                  {so.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between py-1.5"
                    >
                      <span className="font-medium text-slate-800">
                        {item.productTitle}{" "}
                        <span className="ml-1 rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-bold text-indigo-700">
                          x{item.quantity} uds.
                        </span>
                      </span>
                      <span className="font-semibold text-slate-900">
                        ${(Number(item.unitPrice) * item.quantity).toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Dirección de Domicilio (Entrega) y Facturación */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200/80 p-4 text-xs">
                <div className="mb-1.5 flex items-center gap-1.5 font-bold text-indigo-700">
                  <MapPin className="h-3.5 w-3.5" /> Dirección de Entrega
                  (Domicilio)
                </div>
                <p className="font-semibold text-slate-900">
                  {u.shippingFullName || u.fullName}
                </p>
                <p className="text-slate-600">
                  {u.shippingAddress1 || "Sin dirección registrada"}
                  {u.shippingAddress2 ? `, ${u.shippingAddress2}` : ""}
                </p>
                <p className="text-slate-500">
                  {[u.shippingCity, u.shippingCountry]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/80 p-4 text-xs">
                <div className="mb-1.5 flex items-center gap-1.5 font-bold text-emerald-700">
                  <Receipt className="h-3.5 w-3.5" /> Dirección de Facturación
                </div>
                <p className="font-semibold text-slate-900">
                  {u.billingFullName || u.fullName}
                  {u.billingCedula && (
                    <span className="ml-2 font-mono text-slate-600">
                      CI/RUC: {u.billingCedula}
                    </span>
                  )}
                </p>
                <p className="text-slate-600">
                  {u.billingAddress1 || "Sin dirección registrada"}
                  {u.billingAddress2 ? `, ${u.billingAddress2}` : ""}
                </p>
                <p className="text-slate-500">
                  {[u.billingCity, u.billingCountry].filter(Boolean).join(", ")}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
