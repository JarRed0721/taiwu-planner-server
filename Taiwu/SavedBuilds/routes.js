import * as dao from "./dao.js";
import { findBuildById } from "../Builds/dao.js";
import { findUserById } from "../Users/dao.js";
import { findSessionUser, requireLogin } from "../auth.js";

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
};

export default function SavedBuildRoutes(app) {
  const listForUser = async (req, res, next) => {
    try {
      const uid = parseId(req.params.uid);
      const user = uid ? await findUserById(uid) : null;
      if (!user) return res.status(404).json({ error: "User not found." });
      res.json(await dao.findSavedBuildsByUser(uid));
    } catch (error) {
      next(error);
    }
  };

  const add = async (req, res, next) => {
    try {
      const uid = parseId(req.params.uid);
      if (uid !== req.user.id) {
        return res.status(403).json({ error: "You can only change your own saved builds." });
      }
      const bid = parseId(req.params.bid);
      const build = bid ? await findBuildById(bid) : null;
      if (!build) return res.status(404).json({ error: "This build does not exist or was deleted." });
      if (build.ownerId === uid) {
        return res.status(400).json({ error: "You cannot save your own build." });
      }
      await dao.createSavedBuild(uid, bid);
      res.status(201).json({ buildId: bid });
    } catch (error) {
      next(error);
    }
  };

  const remove = async (req, res, next) => {
    try {
      const uid = parseId(req.params.uid);
      if (uid !== req.user.id) {
        return res.status(403).json({ error: "You can only change your own saved builds." });
      }
      const bid = parseId(req.params.bid);
      if (!bid) return res.status(404).json({ error: "This build does not exist or was deleted." });
      await dao.deleteSavedBuild(uid, bid);
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  };

  const summary = async (req, res, next) => {
    try {
      const bid = parseId(req.params.bid);
      if (!bid) return res.status(404).json({ error: "This build does not exist or was deleted." });
      const user = await findSessionUser(req);
      const [count, mine] = await Promise.all([
        dao.countSavesForBuild(bid),
        user ? dao.findSavedBuild(user.id, bid) : null,
      ]);
      res.json({ count, saved: Boolean(mine) });
    } catch (error) {
      next(error);
    }
  };

  app.get("/api/users/:uid/saved-builds", listForUser);
  app.post("/api/users/:uid/saved-builds/:bid", requireLogin, add);
  app.delete("/api/users/:uid/saved-builds/:bid", requireLogin, remove);
  app.get("/api/builds/:bid/saves", summary);
}
