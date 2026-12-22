import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import {
  ShoppingBag,
  Package,
  Headphones,
  Hash,
  UserCircle2,
  Store,
} from "lucide-react";
import {
  CustomerSupportTickets,
  type CustomerTicketItem,
} from "@/components/CustomerSupportTickets";

const STATUS_STYLE: Record<string, string> = {
  PAGADO: "bg-blue-50 text-blue-700 ring-blue-600/20",
  PREPARANDO: "bg-amber-50 text-amber-700 ring-amber-600/20",
  ENVIADO: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  EN_CAMINO: "bg-purple-50 text-purple-700 ring-purple-600/20",
  ENTREGADO: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  CANCELADO: "bg-red-50 text-red-700 ring-red-600/20",
};

async function CustomerContent() {
  const session = await requireRole(
    ["CUSTOMER", "ADMIN"],
    "CUSTOMER",
    "/dashboard/customer"
  );

  const [orders, tickets] = await Promise.all([
    prisma.order.findMany({
      where: { userId: session.userId },
      include: {
        subOrders: {
          include: {
            vendor: { select: { storeName: true } },
            items: { include: { product: { select: { title: true } } } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.supportTicket.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const activeOrdersCount = orders.filter(
    (o) => o.status !== "ENTREGADO" && o.status !== "CANCELADO"
  ).length;
  const openTicketsCount = tickets.filter((t) => t.status !== "RESOLVED").length;

  const formattedTickets: CustomerTicketItem[] = tickets.map((t) => ({
    id: t.id,
    category: t.category,
    subject: t.subject,
    message: t.message,
    status: t.status,
    reply: t.reply,
    handledBy: t.handledBy,
    createdAt: t.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-8">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-slate-950 to-slate-800 p-7 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-amber-300">
            Mi Cuenta
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
            Hola, {session.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Consulta el estado de tus pedidos en tiempo real, códigos de seguimiento y soporte.
          </p>
        </div>

        <Link
          href="/profile"
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
        >
          <UserCircle2 className="h-4 w-4" /> Direcciones y Pago
        </Link>
      </div>

      {/* KPIs Personales */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pedidos Totales
            </p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {orders.length}
            </p>
          </div>
          <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
            <ShoppingBag className="h-6 w-6" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pedidos en Curso
            </p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {activeOrdersCount}
            </p>
          </div>
          <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
            <Package className="h-6 w-6" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Tickets Abiertos
            </p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {openTicketsCount}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
            <Headphones className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Mis Pedidos */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            Mis Pedidos ({orders.length})
          </h2>
        </div>

        {orders.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm text-slate-500">
              Aún no has realizado ningún pedido.
            </p>
            <Link
              href="/"
              className="mt-3 inline-flex rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              Explorar catálogo
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {orders.map((order) => (
              <div key={order.id} className="space-y-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-slate-900">
                      <Hash className="h-3.5 w-3.5 text-slate-400" />
                      {order.orderNumber}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                      Código: {order.trackingCode}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${
                        STATUS_STYLE[order.status] ??
                        "bg-slate-100 text-slate-700 ring-slate-300"
                      }`}
                    >
                      {order.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900">
                    Total: ${Number(order.totalAmount).toFixed(2)}
                  </p>
                </div>

                {/* Detalle por vendedor (sub-órdenes) */}
                <div className="space-y-2.5">
                  {order.subOrders.map((so) => (
                    <div
                      key={so.id}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4"
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                          <Store className="h-3.5 w-3.5 text-indigo-600" />
                          {so.vendor.storeName}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${
                            STATUS_STYLE[so.status] ??
                            "bg-slate-100 text-slate-700 ring-slate-300"
                          }`}
                        >
                          Estado: {so.status.replace("_", " ")}
                        </span>
                      </div>

                      <ul className="divide-y divide-slate-200/60 text-sm">
                        {so.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between py-1.5"
                          >
                            <span className="text-slate-800">
                              {item.product.title}{" "}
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
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tickets de Soporte */}
      <CustomerSupportTickets initialTickets={formattedTickets} />
    </div>
  );
}

export default function CustomerDashboard() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse space-y-6">
          <div className="h-32 rounded-2xl bg-slate-200" />
          <div className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-slate-200" />
            ))}
          </div>
          <div className="h-64 rounded-2xl bg-slate-200" />
        </div>
      }
    >
      <CustomerContent />
    </Suspense>
  );
}
