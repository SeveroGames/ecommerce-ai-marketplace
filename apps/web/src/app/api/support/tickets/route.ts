import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

const createTicketSchema = z.object({
  category: z.enum(["DOUBT", "CLAIM", "REFUND", "ACCOUNT_RECOVERY"]),
  subject: z.string().min(3).max(120),
  message: z.string().min(5).max(1500),
});

const replyTicketSchema = z.object({
  ticketId: z.string().uuid(),
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]),
  reply: z.string().min(2).max(1500),
});

export async function GET(req: NextRequest) {
  const token = req.cookies.get("id_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  const session = await verifySession(token);
  if (!session) {
    return NextResponse.json({ error: "Sesión inválida" }, { status: 401 });
  }

  const isStaff = session.role === "SUPPORT" || session.role === "ADMIN";

  const tickets = await prisma.supportTicket.findMany({
    where: isStaff ? {} : { userId: session.userId },
    include: {
      user: { select: { id: true, fullName: true, email: true, role: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ tickets });
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get("id_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  const session = await verifySession(token);
  if (!session) {
    return NextResponse.json({ error: "Sesión inválida" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos del ticket inválidos" }, { status: 400 });
  }

  const ticket = await prisma.supportTicket.create({
    data: {
      userId: session.userId,
      category: parsed.data.category,
      subject: parsed.data.subject.trim(),
      message: parsed.data.message.trim(),
    },
  });

  return NextResponse.json({ ticket }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const token = req.cookies.get("id_token")?.value;
  if (!token) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  const session = await verifySession(token);
  if (!session || (session.role !== "SUPPORT" && session.role !== "ADMIN")) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = replyTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Respuesta inválida" }, { status: 400 });
  }

  const updated = await prisma.supportTicket.update({
    where: { id: parsed.data.ticketId },
    data: {
      status: parsed.data.status,
      reply: parsed.data.reply.trim(),
      handledBy: session.fullName,
    },
  });

  return NextResponse.json({ ticket: updated });
}
