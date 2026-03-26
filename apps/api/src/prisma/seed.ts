import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database…");

  // Create test user
  const passwordHash = await bcrypt.hash("password123", 12);
  const user = await prisma.user.upsert({
    where: { email: "test@example.com" },
    update: {},
    create: {
      email: "test@example.com",
      name: "Test User",
      passwordHash,
      requiresSponsorship: false,
    },
  });
  console.log(`User: ${user.email} (id: ${user.id})`);

  // Create default season
  const existing = await prisma.season.findFirst({
    where: { userId: user.id },
  });
  if (!existing) {
    const season = await prisma.season.create({
      data: {
        userId: user.id,
        name: "2026 Summer Internship",
        isActive: true,
      },
    });
    console.log(`Season: ${season.name}`);
  }

  console.log("Seed complete.");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
