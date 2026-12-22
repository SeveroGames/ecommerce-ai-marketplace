import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

const resetSchema = z.object({
  customerId: z.string().uuid(),
  newPassword: z.string().min(6),
});

export async function POST(req: NextRequest) {
  const token = req.cookies.get("id_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  const session = await verifySession(token);
  if (!session || (session.role !== "SUPPORT" && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "La nueva contraseña debe tener mínimo 6 caracteres." },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: parsed.data.customerId },
    select: { id: true, role: true, email: true },
  });

  if (!target) {
    return NextResponse.json({ error: "Cliente no encontrado." }, { status: 404 });
  }

  // Regla estricta: Soporte SOLO puede cambiar contraseña a CUSTOMER
  if (target.role !== "CUSTOMER") {
    return NextResponse.json(
      { error: "Soporte solo tiene permiso para restablecer contraseñas de clientes (CUSTOMER)." },
      { status: 403 }
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);

  await prisma.user.update({
    where: { id: target.id },
    data: { passwordHash },
  });

  return NextResponse.json({
    ok: true,
    message: `Contraseña actualizada para el cliente ${target.email}.`,
  });
}
