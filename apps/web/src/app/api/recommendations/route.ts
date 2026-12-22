import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const ML_SERVICE_URL = process.env.ML_SERVICE_URL ?? "http://3.145.13.25:8000";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");

    const products = await prisma.product.findMany({
      where: { isActive: true, isApproved: true },
      include: {
        vendor: { select: { storeName: true } },
        category: { select: { name: true } },
      },
    });

    if (!productId || products.length <= 1) {
      return NextResponse.json({
        recommendations: products.slice(0, 4),
        engine: "rds-default",
      });
    }

    try {
      const res = await fetch(`${ML_SERVICE_URL}/recommend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: productId,
          candidates: products.map((p) => ({
            id: p.id,
            title: p.title,
            tags: p.tags,
          })),
          top_k: 4,
        }),
        signal: AbortSignal.timeout(3000),
      });

      if (res.ok) {
        const data = await res.json();
        const ids = new Set(
          (data.recommendations ?? []).map((r: { id: string }) => r.id)
        );
        const recommended = products.filter((p) => ids.has(p.id));
        if (recommended.length > 0) {
          return NextResponse.json({
            recommendations: recommended,
            engine: "ec2-fastapi-redis",
          });
        }
      }
    } catch {
      // Si la instancia EC2 está detenida, respondemos sin romper la UX
    }

    return NextResponse.json({
      recommendations: products.filter((p) => p.id !== productId).slice(0, 4),
      engine: "rds-fallback",
    });
  } catch (error) {
    console.error("GET /api/recommendations error:", error);
    return NextResponse.json(
      { error: "Error obteniendo recomendaciones." },
      { status: 500 }
    );
  }
}
