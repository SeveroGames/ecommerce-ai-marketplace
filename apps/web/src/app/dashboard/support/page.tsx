import { prisma } from "@/lib/prisma";
import { Headphones } from "lucide-react";

export default async function SupportDashboard() {
  const subOrders = await prisma.subOrder.findMany({
    include: { vendor: true, order: { include: { user: true } } },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
          <Headphones className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Panel de Soporte
          </h1>
          <p className="text-sm text-slate-500">
            Vista de solo lectura para seguimiento de órdenes y atención a
            clientes.
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Sub-Orden</th>
                <th className="px-6 py-3.5">Cliente</th>
                <th className="px-6 py-3.5">Tienda</th>
                <th className="px-6 py-3.5">Monto</th>
                <th className="px-6 py-3.5">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-8 text-center text-sm text-slate-500"
                  >
                    No hay sub-órdenes para mostrar.
                  </td>
                </tr>
              ) : (
                subOrders.map((so) => (
                  <tr key={so.id} className="transition hover:bg-slate-50/80">
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-700">
                      #{so.id.slice(0, 8)}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900">
                      {so.order.user.email}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {so.vendor.storeName}
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-900">
                      ${Number(so.subtotal).toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {so.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
