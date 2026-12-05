import bcrypt from "bcrypt";
import { prisma } from "../Taiwu/prisma.js";

const seedPassword = process.env.SEED_PASSWORD ?? "";

if (seedPassword.length < 8) {
  console.error("Set SEED_PASSWORD in .env (at least 8 characters) before running the seed.");
  process.exit(1);
}

const seedUsers = [
  { username: "admin", displayName: "Admin", email: "admin@example.com", role: "ADMIN" },
  { username: "alice", displayName: "Alice", email: "alice@example.com", role: "USER" },
  { username: "bob", displayName: "Bob", email: "bob@example.com", role: "USER" },
];

const passwordHash = await bcrypt.hash(seedPassword, 10);

for (const user of seedUsers) {
  await prisma.user.upsert({
    where: { username: user.username },
    update: { passwordHash },
    create: {
      ...user,
      passwordHash,
      userProfile: user.role === "USER" ? { create: {} } : undefined,
      adminProfile: user.role === "ADMIN" ? { create: {} } : undefined,
    },
  });
}

console.log("Seeded users admin, alice and bob with the password from SEED_PASSWORD.");
await prisma.$disconnect();
