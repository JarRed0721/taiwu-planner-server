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

const profileSelect = {
  ...publicUserSelect,
  userProfile: { select: { favoriteSect: true, bio: true } },
  adminProfile: { select: { adminSince: true } },
};

export const findUserProfileById = (id) =>
  prisma.user.findUnique({ where: { id }, select: profileSelect });

export const updateUser = (id, { role, displayName, email, bio }) =>
  prisma.user.update({
    where: { id },
    data: {
      displayName,
      email,
      userProfile:
        role === "USER"
          ? { upsert: { create: { bio }, update: { bio } } }
          : undefined,
    },
    select: profileSelect,
  });

export const findAllUsers = () => prisma.$queryRaw`
  SELECT
    u.id,
    u.username,
    u.display_name AS "displayName",
    u.email,
    u.role,
    u.is_banned AS "isBanned",
    u.created_at AS "createdAt",
    COUNT(b.id)::int AS "buildCount"
  FROM users u
  LEFT JOIN builds b ON b.owner_id = u.id
  GROUP BY u.id
  ORDER BY u.created_at DESC
`;

export const updateUserRole = (id, role) =>
  prisma.user.update({
    where: { id },
    data: {
      role,
      userProfile: role === "USER" ? { upsert: { create: {}, update: {} } } : undefined,
      adminProfile: role === "ADMIN" ? { upsert: { create: {}, update: {} } } : undefined,
    },
    select: publicUserSelect,
  });

export const updateUserBan = (id, isBanned) =>
  prisma.user.update({ where: { id }, data: { isBanned }, select: publicUserSelect });

export const deleteUser = (id) => prisma.user.delete({ where: { id } });
