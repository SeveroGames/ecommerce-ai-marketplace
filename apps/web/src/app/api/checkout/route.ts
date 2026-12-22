import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const checkoutSchema = z.object({
  userEmail: z.string().email(),
  shippingAddress: z.object({
    fullName: z.string().min(2),
    city: z.string().min(2),
    address: z.string().min(5),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos de checkout inválidos", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { userEmail, shippingAddress, items } = parsed.data;

    const user = await prisma.user.findUnique({ where: { email: userEmail } });
    if (!user) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    const result = await prisma.$transaction(async (tx) => {
      let totalAmount = 0;
      const byVendor = new Map<
        string,
        {
          commissionRate: number;
          subtotal: number;
          items: { productId: string; quantity: number; unitPrice: number }[];
        }
      >();

      for (const item of items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          include: { vendor: true },
        });

        if (!product || !product.isActive) {
          throw new Error(`Producto no disponible: ${item.productId}`);
        }
        if (product.stock < item.quantity) {
          throw new Error(`Stock insuficiente para: ${product.title}`);
        }

        // Descuento atómico de stock
        await tx.product.update({
          where: { id: product.id },
          data: { stock: { decrement: item.quantity } },
        });

        const unitPrice = Number(product.price);
        const lineTotal = unitPrice * item.quantity;
        totalAmount += lineTotal;

        const existing = byVendor.get(product.vendorId) ?? {
          commissionRate: product.vendor.commissionRate,
          subtotal: 0,
          items: [],
        };
        existing.subtotal += lineTotal;
        existing.items.push({ productId: product.id, quantity: item.quantity, unitPrice });
        byVendor.set(product.vendorId, existing);
      }

      // Crear Order principal
      const order = await tx.order.create({
        data: {
          userId: user.id,
          totalAmount,
          status: "PAID",
          shippingAddress,
          subOrders: {
            create: Array.from(byVendor.entries()).map(([vendorId, data]) => ({
              vendorId,
              subtotal: data.subtotal,
              commissionFee: Number((data.subtotal * data.commissionRate).toFixed(2)),
              status: "PROCESSING",
              items: {
                create: data.items,
              },
            })),
          },
        },
        include: { subOrders: { include: { items: true, vendor: true } } },
      });

      return order;
    });

    return NextResponse.json({ order: result }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error en checkout";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
