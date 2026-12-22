import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { Package, ShoppingBag, Percent, CheckCircle2 } from "lucide-react";
import { VendorAiCopilot } from "@/components/VendorAiCopilot";
import {
  VendorOrdersList,
  type VendorSubOrderItem,
} from "@/components/VendorOrdersList";

function readAddressField(
  obj: unknown,
  key: string,
  fallback: string | null
): string | null {
  if (obj && typeof obj === "object" && key in obj) {
    const val = (obj as Record<string, unknown>)[key];
    if (typeof val === "string" && val.trim().length > 0) return val;
  }
  return fallback;
}

async function VendorContent() {
  const session = await requireRole(
    ["VENDOR", "ADMIN"],
    "VENDOR",
    "/dashboard/vendor"
  );

  // Consultas secuenciales para no saturar el pool de conexiones de Amazon RDS
  const vendor = await prisma.vendor.findFirst({
    where: session.role === "ADMIN" ? {} : { userId: session.userId },
    include: {
      products: { orderBy: { createdAt: "desc" } },
    },
  });

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
  });

  if (!vendor && session.role !== "ADMIN") {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <p className="text-sm font-medium text-slate-600">
          Tu cuenta aún no tiene una tienda asociada.
        </p>
      </div>
    );
  }

  // Si es VENDOR, ve ÚNICAMENTE las sub-órdenes de su tienda.
  // Si es ADMIN, ve TODAS las sub-órdenes de la plataforma sin omitir ninguna.
  const subOrders = await prisma.subOrder.findMany({
    where: session.role === "ADMIN" ? {} : { vendorId: vendor!.id },
    include: {
      vendor: { select: { storeName: true } },
      items: {
        include: {
          product: { select: { title: true } },
        },
      },
      order: {
        select: {
          orderNumber: true,
          trackingCode: true,
          shippingAddress: true,
          user: {
            select: {
              fullName: true,
              email: true,
              shippingFullName: true,
              shippingCountry: true,
              shippingCity: true,
              shippingAddress1: true,
              shippingAddress2: true,
              billingFullName: true,
              billingCedula: true,
              billingCountry: true,
              billingCity: true,
              billingAddress1: true,
              billingAddress2: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const formattedSubOrders: VendorSubOrderItem[] = subOrders.map((so) => {
    const u = so.order.user;
    const sa = so.order.shippingAddress;

    return {
      id: so.id,
      status: so.status,
      subtotal: Number(so.subtotal ?? 0),
      createdAt: so.createdAt.toISOString(),
      storeName: so.vendor?.storeName ?? "Tienda",
      items: (so.items ?? []).map((item) => ({
        id: item.id,
        quantity: item.quantity ?? 1,
        unitPrice: Number(item.unitPrice ?? 0),
        productTitle: item.product?.title ?? "Producto",
      })),
      order: {
        orderNumber: so.order.orderNumber ?? `ORD-${so.id.slice(0, 6)}`,
        trackingCode: so.order.trackingCode ?? "SIN-CODIGO",
        user: {
          fullName: u?.fullName ?? "Cliente",
          email: u?.email ?? "Sin correo",
          shippingFullName:
            readAddressField(sa, "fullName", u?.shippingFullName) ??
            u?.fullName ??
            "Cliente",
          shippingCountry:
            readAddressField(sa, "country", u?.shippingCountry) ?? "Ecuador",
          shippingCity: readAddressField(sa, "city", u?.shippingCity),
          shippingAddress1: readAddressField(
            sa,
            "address1",
            u?.shippingAddress1
          ),
          shippingAddress2: readAddressField(
            sa,
            "address2",
            u?.shippingAddress2
          ),
          billingFullName: u?.billingFullName ?? u?.fullName ?? "Cliente",
          billingCedula: u?.billingCedula ?? null,
          billingCountry: u?.billingCountry ?? "Ecuador",
          billingCity: u?.billingCity ?? null,
          billingAddress1: u?.billingAddress1 ?? null,
          billingAddress2: u?.billingAddress2 ?? null,
        },
      },
    };
  });

  return (
    <div className="space-y-8">
      {/* Banner principal de la tienda */}
      <div className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-indigo-950 to-slate-900 p-7 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />{" "}
              {vendor?.status ?? "ADMIN"}
            </span>
            {session.role === "ADMIN" && (
              <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                Vista Supervisor Global (ADMIN)
              </span>
            )}
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">
            {session.role === "ADMIN"
              ? "Panel Global de Vendedores"
              : vendor!.storeName}
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            {session.role === "ADMIN"
              ? "Supervisando todas las órdenes de compra de la plataforma."
              : vendor!.description}
          </p>
        </div>

        <div className="flex gap-3">
          {vendor && (
            <>
              <div className="rounded-xl bg-white/10 px-4 py-3 text-center backdrop-blur-sm">
                <Percent className="mx-auto h-4 w-4 text-amber-300" />
                <p className="mt-1 text-lg font-bold">
                  {(vendor.commissionRate * 100).toFixed(0)}%
                </p>
                <p className="text-[11px] text-slate-300">Comisión</p>
              </div>
              <div className="rounded-xl bg-white/10 px-4 py-3 text-center backdrop-blur-sm">
                <Package className="mx-auto h-4 w-4 text-sky-300" />
                <p className="mt-1 text-lg font-bold">
                  {vendor.products.length}
                </p>
                <p className="text-[11px] text-slate-300">Productos</p>
              </div>
            </>
          )}
          <div className="rounded-xl bg-white/10 px-4 py-3 text-center backdrop-blur-sm">
            <ShoppingBag className="mx-auto h-4 w-4 text-emerald-300" />
            <p className="mt-1 text-lg font-bold">{formattedSubOrders.length}</p>
            <p className="text-[11px] text-slate-300">Órdenes</p>
          </div>
        </div>
      </div>

      {/* Copiloto IA de Vendedor */}
      {vendor && (
        <VendorAiCopilot vendorId={vendor.id} categories={categories} />
      )}

      {/* Órdenes de compra detalladas con selector de estado */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">
            Órdenes de Compra ({formattedSubOrders.length})
          </h2>
          <p className="text-xs text-slate-500">
            Cada orden muestra los ítems comprados, unidades, direcciones del
            cliente y selector de estado en tiempo real.
          </p>
        </div>
        <VendorOrdersList initialSubOrders={formattedSubOrders} />
      </div>

      {/* Lista de productos de la tienda (con stock actualizado) */}
      {vendor && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-lg font-bold text-slate-900">
              Mis Productos ({vendor.products.length})
            </h2>
          </div>
          {vendor.products.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-slate-500">
              Aún no has publicado productos en tu tienda.
            </p>
          ) : (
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
                      <span
                        className={`font-semibold ${
                          p.stock <= 0 ? "text-red-600" : "text-slate-700"
                        }`}
                      >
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
          )}
        </div>
      )}
    </div>
  );
}

export default function VendorDashboard() {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse space-y-6">
          <div className="h-36 rounded-2xl bg-slate-200" />
          <div className="h-64 rounded-2xl bg-slate-200" />
          <div className="h-64 rounded-2xl bg-slate-200" />
        </div>
      }
    >
      <VendorContent />
    </Suspense>
  );
}
