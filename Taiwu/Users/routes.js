import bcrypt from "bcrypt";
import * as dao from "./dao.js";

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const text = (value) => (typeof value === "string" ? value.trim() : "");

const startSession = (req, userId) =>
  new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = userId;
      req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
    });
  });

export default function UserRoutes(app) {
  const signup = async (req, res, next) => {
    try {
      const username = text(req.body?.username);
      const password = typeof req.body?.password === "string" ? req.body.password : "";
      const displayName = text(req.body?.displayName);
      const email = text(req.body?.email);

      if (!USERNAME_PATTERN.test(username)) {
        return res.status(400).json({
          error: "Username must be 3 to 30 characters: letters, numbers or underscores only.",
        });
      }
      if (password.length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters." });
      }
      if (email && !EMAIL_PATTERN.test(email)) {
        return res.status(400).json({ error: "Enter a valid email address, like name@example.com." });
      }
      if (displayName.length > 50) {
        return res.status(400).json({ error: "Display name must be 50 characters or fewer." });
      }

      const existing = await dao.findUserWithPasswordByUsername(username);
      if (existing) {
        return res.status(409).json({ error: "That username is taken. Choose another one." });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await dao.createUser({ username, passwordHash, displayName, email, role: "USER" });
      await startSession(req, user.id);
      res.status(201).json(user);
    } catch (error) {
      next(error);
    }
  };

  const signin = async (req, res, next) => {
    try {
      const username = text(req.body?.username);
      const password = typeof req.body?.password === "string" ? req.body.password : "";
      if (!username || !password) {
        return res.status(400).json({ error: "Enter both your username and password." });
      }

      const record = await dao.findUserWithPasswordByUsername(username);
      const valid = record && (await bcrypt.compare(password, record.passwordHash));
      if (!valid) {
        return res.status(401).json({ error: "Wrong username or password. Check them and try again." });
      }
      if (record.isBanned) {
        return res.status(403).json({ error: "This account has been banned." });
      }

      await startSession(req, record.id);
      const user = await dao.findUserById(record.id);
      res.json(user);
    } catch (error) {
      next(error);
    }
  };

  const signout = (req, res, next) => {
    req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie("connect.sid");
      res.sendStatus(200);
    });
  };

  const current = async (req, res, next) => {
    try {
      const userId = req.session?.userId;
      if (!userId) return res.json(null);
      const user = await dao.findUserById(userId);
      if (!user || user.isBanned) {
        req.session.destroy(() => {});
        return res.json(null);
      }
      res.json(user);
    } catch (error) {
      next(error);
    }
  };

  app.post("/api/users/signup", signup);
  app.post("/api/users/signin", signin);
  app.post("/api/users/signout", signout);
  app.get("/api/users/current", current);
}
