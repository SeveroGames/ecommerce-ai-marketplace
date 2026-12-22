import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminFullName = process.env.ADMIN_FULL_NAME ?? "Administrador NexoMarket";

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "Faltan ADMIN_EMAIL o ADMIN_PASSWORD en tu archivo apps/web/.env"
    );
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail.toLowerCase() },
    update: {
      passwordHash,
      role: UserRole.ADMIN,
      fullName: adminFullName,
    },
    create: {
      cognitoSub: `local-admin-${Date.now()}`,
      email: adminEmail.toLowerCase(),
      passwordHash,
      fullName: adminFullName,
      role: UserRole.ADMIN,
    },
  });

  console.log(`Admin registrado/actualizado en RDS: ${adminEmail}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
