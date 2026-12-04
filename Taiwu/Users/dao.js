import { prisma } from "../prisma.js";

export const publicUserSelect = {
  id: true,
  username: true,
  displayName: true,
  email: true,
  phone: true,
  role: true,
  isBanned: true,
  createdAt: true,
};

export const findUserById = (id) =>
  prisma.user.findUnique({ where: { id }, select: publicUserSelect });

export const findUserWithPasswordByUsername = (username) =>
  prisma.user.findUnique({ where: { username } });

export const createUser = ({ username, passwordHash, displayName, email, role }) =>
  prisma.user.create({
    data: {
      username,
      passwordHash,
      displayName: displayName || username,
      email: email || null,
      role,
      userProfile: role === "USER" ? { create: {} } : undefined,
      adminProfile: role === "ADMIN" ? { create: {} } : undefined,
    },
    select: publicUserSelect,
  });
