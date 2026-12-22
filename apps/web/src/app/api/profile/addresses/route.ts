import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import { isEcuadorCountry } from "@/lib/shipping";

const createAddressSchema = z.object({
  label: z.string().min(1).max(40).default("Casa"),
  fullName: z.string().min(2).max(120),
  country: z.string().default("Ecuador"),
  province: z.string().min(2).max(80),
  city: z.string().min(2).max(80),
  address1: z.string().min(3).max(200),
  address2: z.string().max(200).optional().nullable(),
  isDefault: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const token = req.cookies.get("id_token")?.value;
  if (!token) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const session = await verifySession(token);
  if (!session) return NextResponse.json({ error: "Sesión inválida" }, { status: 401 });

  const addresses = await prisma.address.findMany({
    where: { userId: session.userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ addresses });
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get("id_token")?.value;
  if (!token) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const session = await verifySession(token);
  if (!session) return NextResponse.json({ error: "Sesión inválida" }, { status: 401 });

  const body = await req.json();
  const parsed = createAddressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Revisa los datos de la dirección." }, { status: 400 });
  }

  if (!isEcuadorCountry(parsed.data.country)) {
    return NextResponse.json({ error: "Solo se permiten direcciones dentro de Ecuador." }, { status: 400 });
  }

  const count = await prisma.address.count({ where: { userId: session.userId } });
  const shouldBeDefault = count === 0 || parsed.data.isDefault === true;

  const created = await prisma.$transaction(async (tx) => {
    if (shouldBeDefault) {
      await tx.address.updateMany({
        where: { userId: session.userId, isDefault: true },
        data: { isDefault: false },
      });
      // Sincronizar también campos rápidos del usuario
      await tx.user.update({
        where: { id: session.userId },
        data: {
          shippingFullName: parsed.data.fullName,
          shippingCountry: "Ecuador",
          shippingCity: parsed.data.city,
          shippingAddress1: parsed.data.address1,
          shippingAddress2: parsed.data.address2 ?? null,
        },
      });
    }

    return tx.address.create({
      data: {
        userId: session.userId,
        label: parsed.data.label,
        fullName: parsed.data.fullName,
        country: "Ecuador",
        province: parsed.data.province,
        city: parsed.data.city,
        address1: parsed.data.address1,
        address2: parsed.data.address2 ?? null,
        isDefault: shouldBeDefault,
      },
    });
  });

  return NextResponse.json({ address: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const token = req.cookies.get("id_token")?.value;
  if (!token) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const session = await verifySession(token);
  if (!session) return NextResponse.json({ error: "Sesión inválida" }, { status: 401 });

  const { addressId } = (await req.json()) as { addressId?: string };
  if (!addressId) {
    return NextResponse.json({ error: "Falta addressId." }, { status: 400 });
  }

  const target = await prisma.address.findFirst({
    where: { id: addressId, userId: session.userId },
  });
  if (!target) {
    return NextResponse.json({ error: "Dirección no encontrada." }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.address.updateMany({
      where: { userId: session.userId, isDefault: true },
      data: { isDefault: false },
    });

    await tx.address.update({
      where: { id: target.id },
      data: { isDefault: true },
    });

    // Sincronizar con la tabla User para que el perfil y el carrito siempre coincidan
    await tx.user.update({
      where: { id: session.userId },
      data: {
        shippingFullName: target.fullName,
        shippingCountry: "Ecuador",
        shippingCity: target.city,
        shippingAddress1: target.address1,
        shippingAddress2: target.address2,
      },
    });
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const token = req.cookies.get("id_token")?.value;
  if (!token) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const session = await verifySession(token);
  if (!session) return NextResponse.json({ error: "Sesión inválida" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const addressId = searchParams.get("id");
  if (!addressId) {
    return NextResponse.json({ error: "Falta id." }, { status: 400 });
  }

  const target = await prisma.address.findFirst({
    where: { id: addressId, userId: session.userId },
  });
  if (!target) {
    return NextResponse.json({ error: "Dirección no encontrada." }, { status: 404 });
  }

  await prisma.address.delete({ where: { id: target.id } });
  return NextResponse.json({ ok: true });
}
