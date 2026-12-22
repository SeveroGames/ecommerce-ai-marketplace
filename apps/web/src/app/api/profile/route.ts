import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import { isEcuadorCountry } from "@/lib/shipping";

const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  // Dirección de entrega
  shippingFullName: z.string().max(120).optional().nullable(),
  shippingCountry: z.string().max(60).optional().nullable(),
  shippingCity: z.string().max(80).optional().nullable(),
  shippingAddress1: z.string().max(200).optional().nullable(),
  shippingAddress2: z.string().max(200).optional().nullable(),
  // Dirección de facturación
  billingFullName: z.string().max(120).optional().nullable(),
  billingCedula: z.string().max(20).optional().nullable(),
  billingCountry: z.string().max(60).optional().nullable(),
  billingCity: z.string().max(80).optional().nullable(),
  billingAddress1: z.string().max(200).optional().nullable(),
  billingAddress2: z.string().max(200).optional().nullable(),
  // Método de pago
  paymentMethod: z.enum(["CARD", "BANK_TRANSFER"]).optional().nullable(),
  cardType: z.enum(["DEBIT", "CREDIT"]).optional().nullable(),
  cardHolder: z.string().max(120).optional().nullable(),
  cardLast4: z.string().max(4).optional().nullable(),
  cardExpiry: z.string().max(7).optional().nullable(),
  bankName: z.string().max(100).optional().nullable(),
  bankAccountType: z.enum(["AHORROS", "CORRIENTE"]).optional().nullable(),
  bankAccountLast4: z.string().max(4).optional().nullable(),
});

const PROFILE_SELECT = {
  id: true,
  email: true,
  fullName: true,
  role: true,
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
  paymentMethod: true,
  cardType: true,
  cardHolder: true,
  cardLast4: true,
  cardExpiry: true,
  bankName: true,
  bankAccountType: true,
  bankAccountLast4: true,
};

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("id_token")?.value;
    if (!token) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const session = await verifySession(token);
    if (!session) {
      return NextResponse.json({ error: "Sesión inválida" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: PROFILE_SELECT,
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuario no encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json({ profile: user });
  } catch (error) {
    console.error("GET /api/profile error:", error);
    return NextResponse.json(
      { error: "No se pudo obtener el perfil." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const token = req.cookies.get("id_token")?.value;
    if (!token) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const session = await verifySession(token);
    if (!session) {
      return NextResponse.json({ error: "Sesión inválida" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Revisa los datos ingresados en tu perfil." },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.shippingCountry && !isEcuadorCountry(data.shippingCountry)) {
      return NextResponse.json(
        { error: "Solo se permiten envíos dentro de Ecuador." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: session.userId },
      data: {
        ...data,
        shippingCountry: "Ecuador",
      },
      select: PROFILE_SELECT,
    });

    return NextResponse.json({ profile: updated });
  } catch (error) {
    console.error("PATCH /api/profile error:", error);
    return NextResponse.json(
      { error: "No se pudieron guardar los datos del perfil." },
      { status: 500 }
    );
  }
}
