import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import { calculateShippingCost } from "@/lib/shipping";

const orderItemInputSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().positive(),
});

const createOrderSchema = z.object({
  items: z.array(orderItemInputSchema).min(1),
  shippingAddress: z
    .object({
      fullName: z.string().optional(),
      country: z.string().optional(),
      province: z.string().optional(),
      city: z.string().optional(),
      address1: z.string().optional(),
      address2: z.string().optional(),
    })
    .optional(),
  payment: z
    .object({
      method: z.enum(["CARD", "BANK_TRANSFER"]),
      cardType: z.enum(["DEBIT", "CREDIT"]).optional(),
      cardHolder: z.string().optional(),
      cardLast4: z.string().max(4).optional(),
      bankName: z.string().optional(),
      bankAccountType: z.enum(["AHORROS", "CORRIENTE"]).optional(),
      bankAccountLast4: z.string().max(4).optional(),
    })
    .optional(),
  syncProfile: z.boolean().optional(),
});

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `ORD-${year}-${rand}`;
}

function generateTrackingCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "NX-";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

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

    const orders = await prisma.order.findMany({
      where: { userId: session.userId },
      include: {
        subOrders: {
          include: {
            vendor: { select: { storeName: true } },
            items: {
              include: { product: { select: { title: true, images: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      orders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        trackingCode: o.trackingCode,
        status: o.status,
        totalAmount: Number(o.totalAmount),
        createdAt: o.createdAt.toISOString(),
        subOrders: o.subOrders.map((so) => ({
          id: so.id,
          status: so.status,
          subtotal: Number(so.subtotal),
          vendorName: so.vendor.storeName,
          items: so.items.map((item) => ({
            id: item.id,
            quantity: item.quantity,
            unitPrice: Number(item.unitPrice),
            productTitle: item.product.title,
          })),
        })),
      })),
    });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { error: "No se pudieron obtener las órdenes." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get("id_token")?.value;
    if (!token) {
      return NextResponse.json(
        { error: "Debes iniciar sesión para completar la compra." },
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
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "El carrito o los datos de envío son inválidos." },
        { status: 400 }
      );
    }

    const { items, shippingAddress, payment, syncProfile } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        fullName: true,
        shippingFullName: true,
        shippingCountry: true,
        shippingCity: true,
        shippingAddress1: true,
        shippingAddress2: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }

    const targetCountry =
      shippingAddress?.country ?? user.shippingCountry ?? "Ecuador";
    const targetProvince = shippingAddress?.province ?? "Tungurahua";
    const targetCity = shippingAddress?.city ?? user.shippingCity ?? "Ambato";

    // Validación estricta: solo envíos dentro de Ecuador y cálculo por provincia/ciudad
    const shipping = calculateShippingCost(
      targetCountry,
      targetProvince,
      targetCity
    );
    if (!shipping.allowed) {
      return NextResponse.json(
        { error: shipping.error ?? "Solo se permiten envíos dentro de Ecuador." },
        { status: 400 }
      );
    }

    if (!targetCity.trim()) {
      return NextResponse.json(
        { error: "Selecciona una ciudad de entrega en Ecuador." },
        { status: 400 }
      );
    }

    const productIds = items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      include: { vendor: { select: { id: true, commissionRate: true } } },
    });

    if (products.length === 0) {
      return NextResponse.json(
        { error: "No se encontraron los productos seleccionados." },
        { status: 404 }
      );
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) {
        return NextResponse.json(
          { error: "Uno de los productos ya no está disponible." },
          { status: 404 }
        );
      }
      if (product.stock < item.quantity) {
        return NextResponse.json(
          {
            error: `Stock insuficiente para "${product.title}". Disponible: ${product.stock} uds.`,
          },
          { status: 409 }
        );
      }
    }

    const vendorGroups = new Map<
      string,
      {
        vendorId: string;
        commissionRate: number;
        subtotal: number;
        items: { productId: string; quantity: number; unitPrice: number }[];
      }
    >();

    let productsSubtotal = 0;

    for (const item of items) {
      const product = productMap.get(item.productId)!;
      const unitPrice = Number(product.price);
      const lineTotal = unitPrice * item.quantity;
      productsSubtotal += lineTotal;

      const existing = vendorGroups.get(product.vendorId);
      if (existing) {
        existing.subtotal += lineTotal;
        existing.items.push({
          productId: product.id,
          quantity: item.quantity,
          unitPrice,
        });
      } else {
        vendorGroups.set(product.vendorId, {
          vendorId: product.vendorId,
          commissionRate: product.vendor.commissionRate,
          subtotal: lineTotal,
          items: [
            {
              productId: product.id,
              quantity: item.quantity,
              unitPrice,
            },
          ],
        });
      }
    }

    const totalAmount = productsSubtotal + shipping.cost;

    const finalShippingAddress = {
      fullName:
        shippingAddress?.fullName ?? user.shippingFullName ?? user.fullName,
      country: "Ecuador",
      province: shipping.province,
      city: shipping.city,
      address1: shippingAddress?.address1 ?? user.shippingAddress1 ?? "",
      address2: shippingAddress?.address2 ?? user.shippingAddress2 ?? "",
      shippingCost: shipping.cost,
      shippingLabel: shipping.label,
      ...(payment ? { payment } : {}),
    };

    const orderNumber = generateOrderNumber();
    const trackingCode = generateTrackingCode();

    const createdOrder = await prisma.$transaction(async (tx) => {
      // 1. Descontar stock de forma estricta
      for (const item of items) {
        const updatedProduct = await tx.product.updateMany({
          where: {
            id: item.productId,
            stock: { gte: item.quantity },
          },
          data: {
            stock: { decrement: item.quantity },
          },
        });

        if (updatedProduct.count === 0) {
          throw new Error(`INSUFFICIENT_STOCK:${item.productId}`);
        }
      }

      // 2. Sincronizar dirección y cuenta de pago en el perfil del usuario
      if (syncProfile !== false) {
        await tx.user.update({
          where: { id: user.id },
          data: {
            shippingFullName:
              shippingAddress?.fullName ?? user.shippingFullName ?? user.fullName,
            shippingCountry: "Ecuador",
            shippingCity: shipping.city,
            ...(shippingAddress?.address1
              ? { shippingAddress1: shippingAddress.address1 }
              : {}),
            ...(shippingAddress?.address2
              ? { shippingAddress2: shippingAddress.address2 }
              : {}),
            ...(payment
              ? {
                  paymentMethod: payment.method,
                  ...(payment.method === "CARD"
                    ? {
                        cardType: payment.cardType ?? "CREDIT",
                        ...(payment.cardHolder
                          ? { cardHolder: payment.cardHolder }
                          : {}),
                        ...(payment.cardLast4
                          ? { cardLast4: payment.cardLast4 }
                          : {}),
                      }
                    : {
                        ...(payment.bankName
                          ? { bankName: payment.bankName }
                          : {}),
                        ...(payment.bankAccountType
                          ? { bankAccountType: payment.bankAccountType }
                          : {}),
                        ...(payment.bankAccountLast4
                          ? { bankAccountLast4: payment.bankAccountLast4 }
                          : {}),
                      }),
                }
              : {}),
          },
        });
      }

      // 3. Crear la orden y las sub-órdenes
      const order = await tx.order.create({
        data: {
          orderNumber,
          trackingCode,
          userId: user.id,
          totalAmount,
          status: "PAGADO",
          shippingAddress: finalShippingAddress,
          subOrders: {
            create: Array.from(vendorGroups.values()).map((group) => ({
              vendorId: group.vendorId,
              subtotal: group.subtotal,
              commissionFee: group.subtotal * group.commissionRate,
              status: "PAGADO",
              items: {
                create: group.items.map((gi) => ({
                  productId: gi.productId,
                  quantity: gi.quantity,
                  unitPrice: gi.unitPrice,
                })),
              },
            })),
          },
        },
        include: {
          subOrders: true,
        },
      });

      // 4. Limpiar carrito en DB
      await tx.cartItem.deleteMany({ where: { userId: user.id } });

      return order;
    });

    return NextResponse.json(
      {
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        trackingCode: createdOrder.trackingCode,
        status: createdOrder.status,
        shippingCost: shipping.cost,
        shippingLabel: shipping.label,
        totalAmount: Number(createdOrder.totalAmount),
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("INSUFFICIENT_STOCK:")) {
      return NextResponse.json(
        { error: "Uno de los productos se quedó sin stock suficiente." },
        { status: 409 }
      );
    }

    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { error: "No se pudo procesar tu pedido." },
      { status: 500 }
    );
  }
}
