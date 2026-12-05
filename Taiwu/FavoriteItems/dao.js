import { prisma } from "../prisma.js";

export const createFavoriteItem = (userId, itemRef) =>
  prisma.favoriteItem.upsert({
    where: { userId_itemRef: { userId, itemRef } },
    create: { userId, itemRef },
    update: {},
  });

export const findFavoriteItem = (userId, itemRef) =>
  prisma.favoriteItem.findUnique({ where: { userId_itemRef: { userId, itemRef } } });

export const findFavoriteItemsByUser = (userId) => prisma.$queryRaw`
  SELECT
    f.item_ref AS "itemRef",
    g.kind,
    g.name,
    f.created_at AS "createdAt"
  FROM favorite_items f
  LEFT JOIN game_items g ON g.item_ref = f.item_ref
  WHERE f.user_id = ${userId}
  ORDER BY f.created_at DESC
`;

export const countFavoritesForItem = (itemRef) =>
  prisma.favoriteItem.count({ where: { itemRef } });

export const deleteFavoriteItem = (userId, itemRef) =>
  prisma.favoriteItem.deleteMany({ where: { userId, itemRef } });
