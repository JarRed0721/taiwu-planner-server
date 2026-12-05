import { prisma } from "../prisma.js";

export const createSavedBuild = (userId, buildId) =>
  prisma.savedBuild.upsert({
    where: { userId_buildId: { userId, buildId } },
    create: { userId, buildId },
    update: {},
  });

export const findSavedBuild = (userId, buildId) =>
  prisma.savedBuild.findUnique({ where: { userId_buildId: { userId, buildId } } });

export const findSavedBuildsByUser = (userId) => prisma.$queryRaw`
  SELECT
    b.id,
    b.title,
    b.updated_at AS "updatedAt",
    s.saved_at AS "savedAt",
    u.id AS "ownerId",
    u.username AS "ownerUsername",
    u.display_name AS "ownerDisplayName"
  FROM saved_builds s
  JOIN builds b ON b.id = s.build_id
  JOIN users u ON u.id = b.owner_id
  WHERE s.user_id = ${userId}
  ORDER BY s.saved_at DESC
`;

export const countSavesForBuild = (buildId) =>
  prisma.savedBuild.count({ where: { buildId } });

export const deleteSavedBuild = (userId, buildId) =>
  prisma.savedBuild.deleteMany({ where: { userId, buildId } });
