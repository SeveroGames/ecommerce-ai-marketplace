import { NextRequest, NextResponse } from "next/server";
import { askBedrock } from "@/lib/bedrock";
import { z } from "zod";

const copySchema = z.object({
  productName: z.string().min(3),
  keywords: z.string().default(""),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = copySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Ingresa un nombre de producto válido." },
        { status: 400 }
      );
    }

    const { productName, keywords } = parsed.data;

    const systemPrompt =
      "Eres un redactor experto en e-commerce SEO tipo Amazon. Responde estrictamente en JSON válido con las claves: title (string), description (string persuasivo de 2-3 oraciones) y tags (array de 5 strings en minúsculas sin tildes).";

    const userPrompt = `Producto: ${productName}\nPalabras clave: ${keywords}`;

    try {
      const raw = await askBedrock(systemPrompt, userPrompt, 350);
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      const data = jsonMatch
        ? JSON.parse(jsonMatch[0])
        : { title: productName, description: raw, tags: ["nuevo", "tech"] };

      return NextResponse.json({ ...data, source: "amazon-bedrock" });
    } catch {
      const cleanTags = `${productName} ${keywords}`
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 3)
        .slice(0, 5);

      return NextResponse.json({
        title: `${productName} — Edición Profesional`,
        description: `${productName} diseñado para ofrecer máximo rendimiento, durabilidad y comodidad en tu día a día. Ideal para usuarios exigentes que buscan calidad garantizada.`,
        tags: cleanTags.length > 0 ? cleanTags : ["calidad", "tecnologia", "setup"],
        source: "local-fallback",
      });
    }
  } catch (error) {
    console.error("POST /api/ai/vendor-copy error:", error);
    return NextResponse.json(
      { error: "Error generando contenido IA." },
      { status: 500 }
    );
  }
}
