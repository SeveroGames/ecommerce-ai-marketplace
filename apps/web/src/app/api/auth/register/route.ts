import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signSession } from "@/lib/auth";

const registerSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["CUSTOMER", "VENDOR", "SUPPORT"]).default("CUSTOMER"),
  storeName: z.string().min(2).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Revisa los campos (contraseña mínimo 6 caracteres)." },
        { status: 400 }
      );
    }

    const { fullName, email, password, role, storeName } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const exists = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (exists) {
      return NextResponse.json(
        { error: "Este correo ya está registrado." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const requiresApproval = role === "VENDOR" || role === "SUPPORT";

    const user = await prisma.user.create({
      data: {
        cognitoSub: `local-${crypto.randomUUID()}`,
        email: normalizedEmail,
        fullName: fullName.trim(),
        passwordHash,
        role,
        accountStatus: requiresApproval ? "PENDING" : "APPROVED",
        ...(role === "VENDOR"
          ? {
              vendorProfile: {
                create: {
                  storeName: storeName?.trim() || `Tienda de ${fullName.trim()}`,
                  slug:
                    (storeName?.trim() || fullName.trim())
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/(^-|-$)/g, "") +
                    "-" +
                    Date.now().toString().slice(-4),
                  description: "Solicitud pendiente de aprobación.",
                  status: "PENDING",
                },
              },
            }
          : {}),
      },
    });

    if (requiresApproval) {
      return NextResponse.json(
        {
          pending: true,
          message:
            "Tu solicitud fue enviada. Un administrador debe aprobar tu cuenta antes de iniciar sesión.",
        },
        { status: 201 }
      );
    }

    const token = await signSession({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    const res = NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
      },
      { status: 201 }
    );

    res.cookies.set("id_token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return res;
  } catch (error) {
    console.error("POST /api/auth/register error:", error);
    return NextResponse.json(
      { error: "No se pudo completar el registro." },
      { status: 500 }
    );
  }
}
