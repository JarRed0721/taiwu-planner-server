import bcrypt from "bcrypt";
import { prisma } from "../Taiwu/prisma.js";

const SEED_PASSWORD = "password123";

const seedUsers = [
  { username: "admin", displayName: "Admin", email: "admin@example.com", role: "ADMIN" },
  { username: "alice", displayName: "Alice", email: "alice@example.com", role: "USER" },
  { username: "bob", displayName: "Bob", email: "bob@example.com", role: "USER" },
];

const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

for (const user of seedUsers) {
  await prisma.user.upsert({
    where: { username: user.username },
    update: {},
    create: {
      ...user,
      passwordHash,
      userProfile: user.role === "USER" ? { create: {} } : undefined,
      adminProfile: user.role === "ADMIN" ? { create: {} } : undefined,
    },
  });
}

console.log(`Seeded users admin, alice, bob. Password for all: ${SEED_PASSWORD}`);
await prisma.$disconnect();
