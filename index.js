import "dotenv/config";
import express from "express";
import cors from "cors";
import session from "express-session";
import TaiwuRoutes from "./Taiwu/index.js";

const isProduction = process.env.NODE_ENV === "production";
const clientOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (!process.env.SESSION_SECRET) {
  if (isProduction) {
    throw new Error("SESSION_SECRET must be set in production");
  }
  process.env.SESSION_SECRET = "dev-only-secret";
}

const app = express();

if (isProduction) {
  app.set("trust proxy", 1);
}

app.use(cors({ origin: clientOrigins, credentials: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    proxy: isProduction,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24 * 7,
      sameSite: isProduction ? "none" : "lax",
      secure: isProduction,
    },
  }),
);

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

TaiwuRoutes(app);

app.use("/api", (req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 500;
  if (status >= 500) console.error(err.message);
  const safe = status < 500 || err.expose;
  res.status(status).json({ error: safe ? err.message : "Internal server error" });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`Taiwu server listening on port ${port} (${isProduction ? "production" : "development"})`);
});
