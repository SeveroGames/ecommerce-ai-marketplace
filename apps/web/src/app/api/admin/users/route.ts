import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

async function ensureAdmin(req: NextRequest) {
  const token = req.cookies.get("id_token")?.value;
  if (!token) return null;
  const session = await verifySession(token);
  if (!session || session.role !== "ADMIN") return null;
  return session;
}

const createUserSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["ADMIN", "VENDOR", "SUPPORT", "CUSTOMER"]),
  accountStatus: z.enum(["PENDING", "APPROVED", "REJECTED"]).default("APPROVED"),
});

const updateUserSchema = z.object({
  userId: z.string().uuid(),
  fullName: z.string().min(2).optional(),
  email: z.string().email().optional(),
  role: z.enum(["ADMIN", "VENDOR", "SUPPORT", "CUSTOMER"]).optional(),
  accountStatus: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  newPassword: z.string().min(6).optional(),
});

export async function GET(req: NextRequest) {
  const admin = await ensureAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      accountStatus: true,
      createdAt: true,
      vendorProfile: { select: { id: true, storeName: true, status: true } },
    },
  });

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const admin = await ensureAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos (contraseña mín. 6 caracteres)." },
      { status: 400 }
    );
  }

  const { fullName, email, password, role, accountStatus } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      cognitoSub: `admin-created-${crypto.randomUUID()}`,
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role,
      accountStatus,
      ...(role === "VENDOR"
        ? {
            vendorProfile: {
              create: {
                storeName: `Tienda de ${fullName.trim()}`,
                slug:
                  fullName
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/(^-|-$)/g, "") +
                  "-" +
                  Date.now().toString().slice(-4),
                description: "Tienda creada por el administrador.",
                status: accountStatus === "APPROVED" ? "APPROVED" : "PENDING",
              },
            },
          }
        : {}),
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      accountStatus: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ user }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const admin = await ensureAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const { userId, fullName, email, role, accountStatus, newPassword } = parsed.data;
  const passwordHash = newPassword ? await bcrypt.hash(newPassword, 12) : undefined;

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(fullName ? { fullName: fullName.trim() } : {}),
      ...(email ? { email: email.toLowerCase().trim() } : {}),
      ...(role ? { role } : {}),
      ...(accountStatus ? { accountStatus } : {}),
      ...(passwordHash ? { passwordHash } : {}),
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      accountStatus: true,
      vendorProfile: { select: { id: true } },
    },
  });

  if (updated.vendorProfile && accountStatus) {
    await prisma.vendor.update({
      where: { id: updated.vendorProfile.id },
      data: {
        status:
          accountStatus === "APPROVED"
            ? "APPROVED"
            : accountStatus === "REJECTED"
            ? "SUSPENDED"
            : "PENDING",
      },
    });
  }

  return NextResponse.json({ user: updated });
}

export async function DELETE(req: NextRequest) {
  const admin = await ensureAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");

  if (!userId) {
    return NextResponse.json(
      { error: "Falta el ID del usuario a eliminar." },
      { status: 400 }
    );
  }

  if (userId === admin.userId) {
    return NextResponse.json(
      { error: "No puedes eliminar tu propia cuenta de administrador." },
      { status: 400 }
    );
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Eliminar registros dependientes para evitar errores de clave foránea
      await tx.supportTicket.deleteMany({ where: { userId } });
      await tx.cartItem.deleteMany({ where: { userId } });
      await tx.review.deleteMany({ where: { userId } });
      await tx.userInteraction.deleteMany({ where: { userId } });

      // Si tiene perfil de vendedor, eliminar sus productos y la tienda
      const vendor = await tx.vendor.findUnique({ where: { userId } });
      if (vendor) {
        await tx.subOrderItem.deleteMany({
          where: { product: { vendorId: vendor.id } },
        });
        await tx.subOrder.deleteMany({ where: { vendorId: vendor.id } });
        await tx.product.deleteMany({ where: { vendorId: vendor.id } });
        await tx.vendor.delete({ where: { id: vendor.id } });
      }

      // Eliminar órdenes del usuario
      const orders = await tx.order.findMany({
        where: { userId },
        select: { id: true },
      });
      if (orders.length > 0) {
        const orderIds = orders.map((o) => o.id);
        await tx.subOrderItem.deleteMany({
          where: { subOrder: { orderId: { in: orderIds } } },
        });
        await tx.subOrder.deleteMany({ where: { orderId: { in: orderIds } } });
        await tx.order.deleteMany({ where: { id: { in: orderIds } } });
      }

      await tx.user.delete({ where: { id: userId } });
    });

    return NextResponse.json({ ok: true, message: "Cuenta eliminada correctamente." });
  } catch (error) {
    console.error("DELETE /api/admin/users error:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar la cuenta." },
      { status: 500 }
    );
  }
}
