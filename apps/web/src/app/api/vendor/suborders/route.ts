import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

const updateStatusSchema = z.object({
  subOrderId: z.string().uuid(),
  status: z.enum([
    "PAGADO",
    "PREPARANDO",
    "ENVIADO",
    "EN_CAMINO",
    "ENTREGADO",
    "CANCELADO",
  ]),
});

export async function PATCH(req: NextRequest) {
  try {
    const token = req.cookies.get("id_token")?.value;
    if (!token) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const session = await verifySession(token);
    if (!session || (session.role !== "VENDOR" && session.role !== "ADMIN")) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = updateStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
    }

    const subOrder = await prisma.subOrder.findUnique({
      where: { id: parsed.data.subOrderId },
      include: { vendor: { select: { userId: true } } },
    });

    if (!subOrder) {
      return NextResponse.json(
        { error: "Sub-orden no encontrada" },
        { status: 404 }
      );
    }

    if (session.role === "VENDOR" && subOrder.vendor.userId !== session.userId) {
      return NextResponse.json(
        { error: "No tienes permiso para modificar esta orden." },
        { status: 403 }
      );
    }

    const updated = await prisma.subOrder.update({
      where: { id: subOrder.id },
      data: { status: parsed.data.status },
    });

    return NextResponse.json({ subOrder: updated });
  } catch (error) {
    console.error("PATCH /api/vendor/suborders error:", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el estado de la orden." },
      { status: 500 }
    );
  }
}
