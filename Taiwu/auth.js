import { findUserById } from "./Users/dao.js";

export const findSessionUser = async (req) => {
  const userId = req.session?.userId;
  const user = userId ? await findUserById(userId) : null;
  return user && !user.isBanned ? user : null;
};

export const requireLogin = async (req, res, next) => {
  try {
    const user = await findSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "Log in to do that." });
    }
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

export const requireAdmin = async (req, res, next) => {
  try {
    const user = await findSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "Log in to do that." });
    }
    if (user.role !== "ADMIN") {
      return res.status(403).json({ error: "Admins only." });
    }
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};
