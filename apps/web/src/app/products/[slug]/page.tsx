import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  ArrowLeft,
  Store,
  Tag,
  ShieldCheck,
  Truck,
  Star,
  Cpu,
} from "lucide-react";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { ProductReviewsSection } from "@/components/ProductReviewsSection";

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: { select: { name: true, slug: true } },
      vendor: { select: { storeName: true, status: true } },
    },
  });

  if (!product) {
    notFound();
  }

  // Consulta secuencial para cuidar el pool de Amazon RDS
  const reviews = await prisma.review.findMany({
    where: { productId: product.id },
    include: { user: { select: { fullName: true } } },
    orderBy: { createdAt: "desc" },
  });

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
      : 0;

  const formattedReviews = reviews.map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    userName: r.user.fullName,
    createdAt: r.createdAt.toISOString(),
  }));

  const specs = [
    { label: "Categoría", value: product.category.name },
    { label: "Tienda / Vendedor", value: product.vendor.storeName },
    {
      label: "Disponibilidad",
      value: product.stock > 0 ? `${product.stock} unidades` : "Agotado",
    },
    { label: "Código / SKU", value: product.slug.toUpperCase() },
    {
      label: "Etiquetas",
      value: product.tags.length > 0 ? product.tags.join(", ") : "General",
    },
    { label: "Envío", value: "Gratis • Seguimiento en tiempo real" },
    { label: "Garantía", value: "Compra protegida NexoMarket AI" },
  ];

  return (
    <div className="space-y-10">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Link
          href="/"
          className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Volver al catálogo
        </Link>
        <span>/</span>
        <span>{product.category.name}</span>
        <span>/</span>
        <span className="truncate font-semibold text-slate-800">
          {product.title}
        </span>
      </div>

      {/* Layout principal estilo Amazon */}
      <div className="grid gap-8 lg:grid-cols-12">
        <ProductDetailClient
          product={{
            id: product.id,
            title: product.title,
            price: Number(product.price),
            stock: product.stock,
            images: product.images,
          }}
        />

        {/* Columna Central: Título, descripción, tags y vendedor */}
        <div className="space-y-5 lg:col-span-4 lg:order-2">
          <div className="space-y-2 border-b border-slate-200 pb-4">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
              <Tag className="h-3 w-3" /> {product.category.name}
            </span>
            <h1 className="text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
              {product.title}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <a
                href="#resenas"
                className="inline-flex items-center gap-1 font-semibold text-amber-600 hover:underline"
              >
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {reviews.length > 0 ? avgRating.toFixed(1) : "Sin reseñas"} (
                {reviews.length})
              </a>
              <span className="text-slate-300">|</span>
              <span className="inline-flex items-center gap-1 text-slate-600">
                <Store className="h-3.5 w-3.5 text-indigo-600" />
                Vendido por{" "}
                <strong className="text-slate-900">
                  {product.vendor.storeName}
                </strong>
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Acerca de este artículo
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {product.description}
            </p>
          </div>

          {product.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {product.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span className="font-medium text-slate-700">
                Pago seguro y soporte dedicado
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
              <span className="font-medium text-slate-700">
                Seguimiento por código único
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla de Especificaciones Técnicas */}
      <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
          <Cpu className="h-5 w-5 text-indigo-600" />
          <h2 className="text-xl font-extrabold text-slate-900">
            Especificaciones técnicas y detalles
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-slate-100">
              {specs.map((row, idx) => (
                <tr
                  key={row.label}
                  className={idx % 2 === 0 ? "bg-slate-50/60" : "bg-white"}
                >
                  <th className="w-1/3 px-6 py-3.5 font-semibold text-slate-600">
                    {row.label}
                  </th>
                  <td className="px-6 py-3.5 text-slate-900">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Reseñas al final del producto */}
      <ProductReviewsSection
        productId={product.id}
        initialReviews={formattedReviews}
      />
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="animate-pulse space-y-8">
          <div className="h-5 w-64 rounded bg-slate-200" />
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="aspect-square rounded-3xl bg-slate-200 lg:col-span-5" />
            <div className="h-72 rounded-3xl bg-slate-200 lg:col-span-4" />
            <div className="h-64 rounded-3xl bg-slate-200 lg:col-span-3" />
          </div>
          <div className="h-64 rounded-3xl bg-slate-200" />
        </div>
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
