import * as dao from "./dao.js";
import { upsertGameItem } from "../Game/dao.js";
import { getItem } from "../Game/dataApiService.js";
import { findUserById } from "../Users/dao.js";
import { findSessionUser, requireLogin } from "../auth.js";

const ITEM_REF_PATTERN = /^[a-z]+-\d+$/;

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
};

const badItemId = (res) =>
  res.status(400).json({ error: "That is not a valid item id. Use ids like skill-12." });

export default function FavoriteItemRoutes(app) {
  const listForUser = async (req, res, next) => {
    try {
      const uid = parseId(req.params.uid);
      const owner = uid ? await findUserById(uid) : null;
      if (!owner) return res.status(404).json({ error: "User not found." });
      res.json(await dao.findFavoriteItemsByUser(uid));
    } catch (error) {
      next(error);
    }
  };

  const add = async (req, res, next) => {
    try {
      const uid = parseId(req.params.uid);
      if (uid !== req.user.id) {
        return res.status(403).json({ error: "You can only change your own favorites." });
      }
      const itemRef = req.params.itemId;
      if (!ITEM_REF_PATTERN.test(itemRef)) return badItemId(res);

      const item = await getItem(itemRef);
      await upsertGameItem({ itemRef: item.id, kind: item.kind, name: item.name });
      await dao.createFavoriteItem(uid, item.id);
      res.status(201).json({ itemRef: item.id });
    } catch (error) {
      next(error);
    }
  };

  const remove = async (req, res, next) => {
    try {
      const uid = parseId(req.params.uid);
      if (uid !== req.user.id) {
        return res.status(403).json({ error: "You can only change your own favorites." });
      }
      const itemRef = req.params.itemId;
      if (!ITEM_REF_PATTERN.test(itemRef)) return badItemId(res);
      await dao.deleteFavoriteItem(uid, itemRef);
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  };

  const summary = async (req, res, next) => {
    try {
      const itemRef = req.params.id;
      if (!ITEM_REF_PATTERN.test(itemRef)) return badItemId(res);
      const user = await findSessionUser(req);
      const [count, mine] = await Promise.all([
        dao.countFavoritesForItem(itemRef),
        user ? dao.findFavoriteItem(user.id, itemRef) : null,
      ]);
      res.json({ count, favorited: Boolean(mine) });
    } catch (error) {
      next(error);
    }
  };

  app.get("/api/users/:uid/favorite-items", listForUser);
  app.post("/api/users/:uid/favorite-items/:itemId", requireLogin, add);
  app.delete("/api/users/:uid/favorite-items/:itemId", requireLogin, remove);
  app.get("/api/game/items/:id/favorites", summary);
}
