import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

const eventSchema = z.object({
  type: z.enum(["SEARCH", "VIEW_PRODUCT", "ADD_TO_CART"]),
  query: z.string().max(120).optional(),
  productId: z.string().uuid().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Evento inválido." }, { status: 400 });
    }

    const token = req.cookies.get("id_token")?.value;
    const session = token ? await verifySession(token) : null;

    const { type, query, productId } = parsed.data;

    if (type === "SEARCH" && !query?.trim()) {
      return NextResponse.json({ ok: true });
    }

    if ((type === "VIEW_PRODUCT" || type === "ADD_TO_CART") && !productId) {
      return NextResponse.json({ error: "Falta productId." }, { status: 400 });
    }

    await prisma.userEvent.create({
      data: {
        userId: session?.userId ?? null,
        type,
        query: query?.trim().toLowerCase() ?? null,
        productId: productId ?? null,
      },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("POST /api/events error:", error);
    return NextResponse.json({ error: "No se pudo registrar el evento." }, { status: 500 });
  }
}
