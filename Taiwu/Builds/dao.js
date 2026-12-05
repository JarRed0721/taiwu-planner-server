import { Prisma } from "@prisma/client";
import { prisma } from "../prisma.js";

const buildInclude = {
  owner: { select: { id: true, username: true, displayName: true } },
  items: { select: { itemRef: true, slot: true }, orderBy: { id: "asc" } },
};

export const createBuild = ({ ownerId, title, description, sect, baseStats, items }) =>
  prisma.build.create({
    data: {
      ownerId,
      title,
      description,
      sect,
      baseStats,
      items: { create: items },
    },
    include: buildInclude,
  });

export const findBuildById = (id) =>
  prisma.build.findUnique({ where: { id }, include: buildInclude });

export const findBuildsByOwner = (ownerId) =>
  prisma.build.findMany({
    where: { ownerId },
    orderBy: { createdAt: "desc" },
    include: buildInclude,
  });

export const updateBuild = (id, { title, description, sect, baseStats, items }) =>
  prisma.build.update({
    where: { id },
    data: {
      title,
      description,
      sect,
      baseStats,
      items: { deleteMany: {}, create: items },
    },
    include: buildInclude,
  });

export const deleteBuild = (id) => prisma.build.delete({ where: { id } });

export const findAllBuilds = async ({ q, sect, sort, limit, offset }) => {
  const conditions = [];
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      Prisma.sql`(b.title ILIKE ${pattern} OR b.description ILIKE ${pattern} OR u.username ILIKE ${pattern})`,
    );
  }
  if (sect) {
    conditions.push(Prisma.sql`b.sect = ${sect}`);
  }
  const where = conditions.length
    ? Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`
    : Prisma.empty;
  const orderBy =
    sort === "oldest"
      ? Prisma.sql`ORDER BY b.created_at ASC, b.id ASC`
      : sort === "saved"
        ? Prisma.sql`ORDER BY "saveCount" DESC, b.created_at DESC, b.id DESC`
        : Prisma.sql`ORDER BY b.created_at DESC, b.id DESC`;

  const rows = await prisma.$queryRaw`
    SELECT
      b.id,
      b.title,
      b.description,
      b.sect,
      b.created_at AS "createdAt",
      b.updated_at AS "updatedAt",
      u.id AS "ownerId",
      u.username AS "ownerUsername",
      u.display_name AS "ownerDisplayName",
      (SELECT COUNT(*) FROM build_items bi WHERE bi.build_id = b.id)::int AS "itemCount",
      (SELECT COUNT(*) FROM saved_builds s WHERE s.build_id = b.id)::int AS "saveCount"
    FROM builds b
    JOIN users u ON u.id = b.owner_id
    ${where}
    ${orderBy}
    LIMIT ${limit} OFFSET ${offset}
  `;

  const totalRows = await prisma.$queryRaw`
    SELECT COUNT(*)::int AS total
    FROM builds b
    JOIN users u ON u.id = b.owner_id
    ${where}
  `;

  return { builds: rows, total: totalRows[0].total };
};

export const findBuildsUsingItem = async (itemRef, limit) => {
  const builds = await prisma.$queryRaw`
    SELECT
      b.id,
      b.title,
      b.updated_at AS "updatedAt",
      u.id AS "ownerId",
      u.username AS "ownerUsername",
      u.display_name AS "ownerDisplayName",
      (SELECT COUNT(*) FROM saved_builds s WHERE s.build_id = b.id)::int AS "saveCount"
    FROM builds b
    JOIN users u ON u.id = b.owner_id
    WHERE EXISTS (
      SELECT 1 FROM build_items bi WHERE bi.build_id = b.id AND bi.item_ref = ${itemRef}
    )
    ORDER BY "saveCount" DESC, b.created_at DESC, b.id DESC
    LIMIT ${limit}
  `;
  const totalRows = await prisma.$queryRaw`
    SELECT COUNT(DISTINCT bi.build_id)::int AS total
    FROM build_items bi
    WHERE bi.item_ref = ${itemRef}
  `;
  return { builds, total: totalRows[0].total };
};
