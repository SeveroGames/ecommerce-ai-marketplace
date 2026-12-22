import { PrismaClient, UserRole, VendorStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Poblando base de datos en Amazon RDS...");

  // 1. Categorías
  const electronics = await prisma.category.upsert({
    where: { slug: "electronica" },
    update: {},
    create: { name: "Electrónica", slug: "electronica" },
  });

  const office = await prisma.category.upsert({
    where: { slug: "oficina-y-setup" },
    update: {},
    create: { name: "Oficina y Setup", slug: "oficina-y-setup" },
  });

  const audio = await prisma.category.upsert({
    where: { slug: "audio" },
    update: {},
    create: { name: "Audio", slug: "audio" },
  });

  // 2. Usuarios de prueba para los 4 roles
  const admin = await prisma.user.upsert({
    where: { email: "admin@nexomarket.ai" },
    update: {},
    create: {
      cognitoSub: "seed-admin-sub",
      email: "admin@nexomarket.ai",
      fullName: "Admin NexoMarket",
      role: UserRole.ADMIN,
    },
  });

  const vendorUser1 = await prisma.user.upsert({
    where: { email: "techstore@nexomarket.ai" },
    update: {},
    create: {
      cognitoSub: "seed-vendor-1-sub",
      email: "techstore@nexomarket.ai",
      fullName: "Carlos Mendoza",
      role: UserRole.VENDOR,
    },
  });

  const vendorUser2 = await prisma.user.upsert({
    where: { email: "ergopro@nexomarket.ai" },
    update: {},
    create: {
      cognitoSub: "seed-vendor-2-sub",
      email: "ergopro@nexomarket.ai",
      fullName: "Lucía Vega",
      role: UserRole.VENDOR,
    },
  });

  await prisma.user.upsert({
    where: { email: "soporte@nexomarket.ai" },
    update: {},
    create: {
      cognitoSub: "seed-support-sub",
      email: "soporte@nexomarket.ai",
      fullName: "Soporte NexoMarket",
      role: UserRole.SUPPORT,
    },
  });

  await prisma.user.upsert({
    where: { email: "cliente@nexomarket.ai" },
    update: {},
    create: {
      cognitoSub: "seed-customer-sub",
      email: "cliente@nexomarket.ai",
      fullName: "Andrés Cliente",
      role: UserRole.CUSTOMER,
    },
  });

  // 3. Tiendas de vendedores
  const store1 = await prisma.vendor.upsert({
    where: { slug: "techstore-ecuador" },
    update: {},
    create: {
      userId: vendorUser1.id,
      storeName: "TechStore Ecuador",
      slug: "techstore-ecuador",
      description: "Hardware, periféricos y accesorios para desarrolladores.",
      status: VendorStatus.APPROVED,
      commissionRate: 0.1,
    },
  });

  const store2 = await prisma.vendor.upsert({
    where: { slug: "ergopro-studio" },
    update: {},
    create: {
      userId: vendorUser2.id,
      storeName: "ErgoPro Studio",
      slug: "ergopro-studio",
      description: "Iluminación, sillas y ergonomía de escritorio.",
      status: VendorStatus.APPROVED,
      commissionRate: 0.08,
    },
  });

  // 4. Productos de ejemplo
  const products = [
    {
      vendorId: store1.id,
      categoryId: electronics.id,
      title: "Teclado Mecánico Inalámbrico Keychron K2 Pro",
      slug: "teclado-mecanico-keychron-k2-pro",
      description:
        "Teclado mecánico 75% hot-swappable con switches Brown, retroiluminación RGB, Bluetooth 5.1 y compatibilidad con Windows/Mac.",
      price: 119.99,
      stock: 25,
      images: ["https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800"],
      tags: ["teclado", "mecanico", "programacion", "inalambrico", "rgb"],
    },
    {
      vendorId: store1.id,
      categoryId: audio.id,
      title: "Audífonos Sony WH-1000XM5 Cancelación de Ruido",
      slug: "audifonos-sony-wh-1000xm5",
      description:
        "Cancelación activa de ruido líder en la industria, 30 horas de batería, carga rápida y audio de alta resolución para trabajo concentrado.",
      price: 349.0,
      stock: 15,
      images: ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800"],
      tags: ["audifonos", "bluetooth", "cancelacion-ruido", "sony", "audio"],
    },
    {
      vendorId: store2.id,
      categoryId: office.id,
      title: "Lámpara de Monitor BenQ ScreenBar Halo",
      slug: "lampara-monitor-benq-screenbar-halo",
      description:
        "Barra de luz LED asimétrica para monitor con control inalámbrico, reduce la fatiga visual en sesiones nocturnas sin reflejos en pantalla.",
      price: 169.5,
      stock: 18,
      images: ["https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=800"],
      tags: ["iluminacion", "monitor", "ergonomia", "noche", "setup"],
    },
    {
      vendorId: store2.id,
      categoryId: office.id,
      title: "Mouse Ergonómico Logitech MX Master 3S",
      slug: "mouse-logitech-mx-master-3s",
      description:
        "Sensor de 8000 DPI que funciona sobre vidrio, clics silenciosos, rueda electromagnética MagSpeed y flujo multidispositivo.",
      price: 99.99,
      stock: 40,
      images: ["https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800"],
      tags: ["mouse", "ergonomico", "productividad", "logitech", "oficina"],
    },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: p,
    });
  }

  console.log(`Seed completado. Admin: ${admin.email} | Productos: ${products.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
