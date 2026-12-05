import { prisma } from "../prisma.js";

export const upsertGameItem = ({ itemRef, kind, name }) =>
  prisma.gameItem.upsert({
    where: { itemRef },
    create: { itemRef, kind, name },
    update: { kind, name, cachedAt: new Date() },
  });

export const findGameItemByRef = (itemRef) =>
  prisma.gameItem.findUnique({ where: { itemRef } });
