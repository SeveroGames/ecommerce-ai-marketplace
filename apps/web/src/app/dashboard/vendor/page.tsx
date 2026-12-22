import { prisma } from "@/lib/prisma";
import { Package, ShoppingBag, Percent, CheckCircle2 } from "lucide-react";

export default async function VendorDashboard() {
  const vendor = await prisma.vendor.findFirst({
    include: {
      products: true,
      subOrders: { include: { items: true }, orderBy: { createdAt: "desc" } },
    },
  });

  if (!vendor) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <p className="text-sm font-medium text-slate-600">
          No hay tiendas registradas aún.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-indigo-950 to-slate-900 p-7 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> {vendor.status}
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
            {vendor.storeName}
          </h1>
          <p className="mt-1 text-sm text-slate-300">{vendor.description}</p>
        </div>

        <div className="flex gap-3">
          <div className="rounded-xl bg-white/10 px-4 py-3 text-center backdrop-blur-sm">
            <Percent className="mx-auto h-4 w-4 text-amber-300" />
            <p className="mt-1 text-lg font-bold">
              {(vendor.commissionRate * 100).toFixed(0)}%
            </p>
            <p className="text-[11px] text-slate-300">Comisión</p>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-3 text-center backdrop-blur-sm">
            <Package className="mx-auto h-4 w-4 text-sky-300" />
            <p className="mt-1 text-lg font-bold">{vendor.products.length}</p>
            <p className="text-[11px] text-slate-300">Productos</p>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-3 text-center backdrop-blur-sm">
            <ShoppingBag className="mx-auto h-4 w-4 text-emerald-300" />
            <p className="mt-1 text-lg font-bold">{vendor.subOrders.length}</p>
            <p className="text-[11px] text-slate-300">Órdenes</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-lg font-bold text-slate-900">
              Mis Productos ({vendor.products.length})
            </h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {vendor.products.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {p.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    Stock disponible:{" "}
                    <span className="font-semibold text-slate-700">
                      {p.stock} uds.
                    </span>
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-slate-100 px-3 py-1 text-sm font-extrabold text-slate-900">
                  ${Number(p.price).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-lg font-bold text-slate-900">
              Sub-órdenes Recibidas ({vendor.subOrders.length})
            </h2>
          </div>
          {vendor.subOrders.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-slate-500">
              Aún no has recibido sub-órdenes.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {vendor.subOrders.map((so) => (
                <li
                  key={so.id}
                  className="flex items-center justify-between px-6 py-4 transition hover:bg-slate-50"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-slate-700">
                      #{so.id.slice(0, 8)}
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      Subtotal: ${Number(so.subtotal).toFixed(2)}
                    </p>
                  </div>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
                    {so.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
