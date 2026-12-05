import * as dao from "./dao.js";
import { findUserById } from "../Users/dao.js";
import { requireLogin } from "../auth.js";

const ITEM_REF_PATTERN = /^[a-z]+-\d+$/;
const MAX_ITEMS = 60;
const MAX_STAT_KEYS = 40;

const text = (value) => (typeof value === "string" ? value.trim() : "");

const parseId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
};

const readBuildBody = (body) => {
  const title = text(body?.title);
  const description = typeof body?.description === "string" ? body.description.trim() : "";
  const sect = text(body?.sect) || null;
  const baseStats = body?.baseStats ?? {};
  const items = body?.items ?? [];

  if (!title || title.length > 100) {
    return { error: "Title is required and must be 100 characters or fewer." };
  }
  if (description.length > 2000) {
    return { error: "Description must be 2000 characters or fewer." };
  }
  if (sect && sect.length > 50) {
    return { error: "Sect must be 50 characters or fewer." };
  }
  if (typeof baseStats !== "object" || baseStats === null || Array.isArray(baseStats)) {
    return { error: "Base stats must be an object like { \"strength\": 30 }." };
  }
  const statEntries = Object.entries(baseStats);
  if (statEntries.length > MAX_STAT_KEYS) {
    return { error: `Base stats can have at most ${MAX_STAT_KEYS} entries.` };
  }
  for (const [key, value] of statEntries) {
    if (key.length > 40 || typeof value !== "number" || !Number.isFinite(value)) {
      return { error: `Base stat "${key}" must have a number value.` };
    }
  }
  if (!Array.isArray(items) || items.length > MAX_ITEMS) {
    return { error: `Items must be a list of at most ${MAX_ITEMS} entries.` };
  }
  const cleanItems = [];
  for (const item of items) {
    const itemRef = text(item?.itemRef);
    const slot = text(item?.slot);
    if (!ITEM_REF_PATTERN.test(itemRef) || itemRef.length > 40) {
      return { error: `Item "${itemRef}" is not a valid item id. Use ids like skill-12.` };
    }
    if (!slot || slot.length > 30) {
      return { error: "Every item needs a slot of 30 characters or fewer." };
    }
    cleanItems.push({ itemRef, slot });
  }
  return { value: { title, description, sect, baseStats, items: cleanItems } };
};

export default function BuildRoutes(app) {
  const list = async (req, res, next) => {
    try {
      const q = text(req.query.q).slice(0, 100);
      const sect = text(req.query.sect).slice(0, 50);
      const sort = ["oldest", "saved"].includes(req.query.sort) ? req.query.sort : "newest";
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
      const result = await dao.findAllBuilds({ q, sect, sort, limit, offset: (page - 1) * limit });
      res.json({ builds: result.builds, total: result.total, page, limit });
    } catch (error) {
      next(error);
    }
  };

  const getOne = async (req, res, next) => {
    try {
      const id = parseId(req.params.bid);
      if (!id) return res.status(404).json({ error: "Build not found." });
      const build = await dao.findBuildById(id);
      if (!build) return res.status(404).json({ error: "Build not found." });
      res.json(build);
    } catch (error) {
      next(error);
    }
  };

  const create = async (req, res, next) => {
    try {
      const parsed = readBuildBody(req.body);
      if (parsed.error) return res.status(400).json({ error: parsed.error });
      const build = await dao.createBuild({ ownerId: req.user.id, ...parsed.value });
      res.status(201).json(build);
    } catch (error) {
      next(error);
    }
  };

  const update = async (req, res, next) => {
    try {
      const id = parseId(req.params.bid);
      const existing = id ? await dao.findBuildById(id) : null;
      if (!existing) return res.status(404).json({ error: "Build not found." });
      if (existing.ownerId !== req.user.id) {
        return res.status(403).json({ error: "Only the owner can edit this build." });
      }
      const parsed = readBuildBody(req.body);
      if (parsed.error) return res.status(400).json({ error: parsed.error });
      const build = await dao.updateBuild(id, parsed.value);
      res.json(build);
    } catch (error) {
      next(error);
    }
  };

  const remove = async (req, res, next) => {
    try {
      const id = parseId(req.params.bid);
      const existing = id ? await dao.findBuildById(id) : null;
      if (!existing) return res.status(404).json({ error: "Build not found." });
      if (existing.ownerId !== req.user.id && req.user.role !== "ADMIN") {
        return res.status(403).json({ error: "Only the owner or an admin can delete this build." });
      }
      await dao.deleteBuild(id);
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  };

  const listByOwner = async (req, res, next) => {
    try {
      const uid = parseId(req.params.uid);
      if (!uid) return res.status(404).json({ error: "User not found." });
      const owner = await findUserById(uid);
      if (!owner) return res.status(404).json({ error: "User not found." });
      res.json(await dao.findBuildsByOwner(uid));
    } catch (error) {
      next(error);
    }
  };

  const listUsingItem = async (req, res, next) => {
    try {
      const itemRef = req.params.id;
      if (!ITEM_REF_PATTERN.test(itemRef)) {
        return res.status(400).json({ error: "That is not a valid item id. Use ids like skill-12." });
      }
      res.json(await dao.findBuildsUsingItem(itemRef, 10));
    } catch (error) {
      next(error);
    }
  };

  app.get("/api/builds", list);
  app.get("/api/builds/:bid", getOne);
  app.post("/api/builds", requireLogin, create);
  app.put("/api/builds/:bid", requireLogin, update);
  app.delete("/api/builds/:bid", requireLogin, remove);
  app.get("/api/users/:uid/builds", listByOwner);
  app.get("/api/game/items/:id/builds", listUsingItem);
}
