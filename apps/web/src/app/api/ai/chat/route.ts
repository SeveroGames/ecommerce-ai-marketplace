import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { askBedrock } from "@/lib/bedrock";
import { z } from "zod";

const chatSchema = z.object({
  message: z.string().min(2).max(500),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Escribe una consulta válida." },
        { status: 400 }
      );
    }

    const { message } = parsed.data;

    // 1. Obtener catálogo real desde Amazon RDS (contexto RAG)
    const products = await prisma.product.findMany({
      where: { isActive: true, isApproved: true },
      include: { vendor: { select: { storeName: true } } },
      take: 25,
    });

    const catalogContext = products
      .map(
        (p) =>
          `- ${p.title} | $${Number(p.price).toFixed(2)} | Tienda: ${
            p.vendor.storeName
          } | Stock: ${p.stock} | Tags: ${p.tags.join(", ")} | ${p.description}`
      )
      .join("\n");

    const systemPrompt = `Eres NexoBot, el asistente de compras con IA de NexoMarket AI.
Responde en español, de forma concisa, amigable y profesional.
Recomienda ÚNICAMENTE productos reales del siguiente catálogo y menciona su precio exacto y por qué le conviene al usuario.
Catálogo disponible:
${catalogContext}`;

    // 2. Consultar Amazon Bedrock (con fallback local si faltan credenciales AWS en dev)
    try {
      const reply = await askBedrock(systemPrompt, message, 450);
      return NextResponse.json({
        reply,
        source: "amazon-bedrock",
      });
    } catch (bedrockError) {
      console.warn("Bedrock fallback activado:", bedrockError);
      const lower = message.toLowerCase();
      const matched = products
        .filter(
          (p) =>
            p.title.toLowerCase().includes(lower) ||
            p.description.toLowerCase().includes(lower) ||
            p.tags.some((t) => lower.includes(t.toLowerCase()))
        )
        .slice(0, 3);

      const picks = matched.length > 0 ? matched : products.slice(0, 3);
      const reply =
        `Te recomiendo estas opciones reales de nuestro catálogo:\n\n` +
        picks
          .map(
            (p) =>
              `• **${p.title}** — $${Number(p.price).toFixed(2)} (${
                p.vendor.storeName
              })`
          )
          .join("\n") +
        `\n\n*(Nota: configura tus credenciales AWS_ACCESS_KEY_ID/SECRET en .env para activar las respuestas generativas de Amazon Bedrock en local).*`;

      return NextResponse.json({ reply, source: "rds-fallback" });
    }
  } catch (error) {
    console.error("POST /api/ai/chat error:", error);
    return NextResponse.json(
      { error: "Error al procesar la consulta IA." },
      { status: 500 }
    );
  }
}
