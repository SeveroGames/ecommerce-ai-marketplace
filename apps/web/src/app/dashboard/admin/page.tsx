import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { Users, Store, Package, DollarSign, Clock } from "lucide-react";
import { AdminUsersPanel } from "@/components/AdminUsersPanel";

async function AdminContent() {
  await requireRole(["ADMIN"], "ADMIN", "/dashboard/admin");

  // Consultas secuenciales para no saturar el pool de conexiones de Amazon RDS
  const usersCount = await prisma.user.count();
  const pendingCount = await prisma.user.count({
    where: { accountStatus: "PENDING" },
  });
  const vendorsCount = await prisma.vendor.count();
  const productsCount = await prisma.product.count();
  const orders = await prisma.order.findMany({
    include: { user: true, subOrders: true },
    orderBy: { createdAt: "desc" },
    take: 15,
  });

  const gmv = orders.reduce((sum, o) => sum + Number(o.totalAmount), 0);

  const stats = [
    {
      label: "Usuarios Totales",
      value: usersCount,
      icon: Users,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Solicitudes Pendientes",
      value: pendingCount,
      icon: Clock,
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "Vendedores",
      value: vendorsCount,
      icon: Store,
      color: "text-indigo-600 bg-indigo-50",
    },
    {
      label: "Productos",
      value: productsCount,
      icon: Package,
      color: "text-slate-700 bg-slate-100",
    },
    {
      label: "GMV Reciente",
      value: `$${gmv.toFixed(2)}`,
      icon: DollarSign,
      color: "text-emerald-600 bg-emerald-50",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          Panel de Administración
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Control global de usuarios, contraseñas, solicitudes pendientes y órdenes.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {s.label}
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                  {s.value}
                </p>
              </div>
              <div className={`rounded-xl p-2.5 ${s.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Solicitudes pendientes + Crear/Editar usuarios + Cambiar contraseñas */}
      <AdminUsersPanel />

      {/* Últimas órdenes globales */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            Últimas Órdenes Globales
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Orden</th>
                <th className="px-6 py-3.5">Cliente</th>
                <th className="px-6 py-3.5">Sub-órdenes</th>
                <th className="px-6 py-3.5">Total</th>
                <th className="px-6 py-3.5">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-8 text-center text-sm text-slate-500"
                  >
                    Aún no hay órdenes registradas.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="transition hover:bg-slate-50/80">
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-700">
                      #{o.id.slice(0, 8)}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900">
                      {o.user.email}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {o.subOrders.length} vendedor(es)
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-900">
                      ${Number(o.totalAmount).toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                        {o.status}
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

export default function AdminDashboard() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-slate-200" />
            ))}
          </div>
          <div className="h-80 rounded-2xl bg-slate-200" />
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
