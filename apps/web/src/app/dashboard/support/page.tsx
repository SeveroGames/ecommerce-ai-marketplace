import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { Headphones } from "lucide-react";
import { SupportWorkspace } from "@/components/SupportWorkspace";

async function SupportContent() {
  const session = await requireRole(
    ["SUPPORT", "ADMIN"],
    "SUPPORT",
    "/dashboard/support"
  );

  // Consultas secuenciales para no saturar el pool de conexiones de Amazon RDS
  const tickets = await prisma.supportTicket.findMany({
    include: {
      user: { select: { id: true, fullName: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    select: { id: true, fullName: true, email: true },
    orderBy: { createdAt: "desc" },
  });

  const subOrders = await prisma.subOrder.findMany({
    include: {
      vendor: { select: { storeName: true } },
      order: { include: { user: { select: { fullName: true, email: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
            <Headphones className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Panel de Soporte
            </h1>
            <p className="text-sm text-slate-500">
              Sesión activa:{" "}
              <span className="font-semibold text-slate-700">
                {session.fullName}
              </span>{" "}
              • Atención a clientes y recuperación de cuentas
            </p>
          </div>
        </div>
        {session.role === "ADMIN" && (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
            Vista Supervisor (ADMIN)
          </span>
        )}
      </div>

      {/* Tickets + Restablecimiento de contraseña solo para CUSTOMER */}
      <SupportWorkspace initialTickets={tickets} customers={customers} />

      {/* Órdenes en solo lectura */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            Seguimiento de Sub-órdenes (Solo Lectura)
          </h2>
        </div>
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
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-900">
                        {so.order.user.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {so.order.user.email}
                      </p>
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

export default function SupportDashboard() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse space-y-6">
          <div className="h-16 rounded-2xl bg-slate-200" />
          <div className="h-72 rounded-2xl bg-slate-200" />
        </div>
      }
    >
      <SupportContent />
    </Suspense>
  );
}
