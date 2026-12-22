import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

const createReviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(3).max(1000),
});

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get("id_token")?.value;
    if (!token) {
      return NextResponse.json(
        { error: "Debes iniciar sesión para dejar una reseña." },
        { status: 401 }
      );
    }

    const session = await verifySession(token);
    if (!session) {
      return NextResponse.json(
        { error: "Sesión inválida. Inicia sesión nuevamente." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = createReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Elige una calificación (1-5) y escribe un comentario válido." },
        { status: 400 }
      );
    }

    const review = await prisma.review.create({
      data: {
        userId: session.userId,
        productId: parsed.data.productId,
        rating: parsed.data.rating,
        comment: parsed.data.comment.trim(),
      },
      include: {
        user: { select: { fullName: true } },
      },
    });

    return NextResponse.json(
      {
        review: {
          id: review.id,
          rating: review.rating,
          comment: review.comment,
          userName: review.user.fullName,
          createdAt: review.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/reviews error:", error);
    return NextResponse.json(
      { error: "No se pudo guardar tu reseña." },
      { status: 500 }
    );
  }
}
