import * as dataApi from "./dataApiService.js";

export default function GameRoutes(app) {
  app.get("/api/game/search", async (req, res, next) => {
    try {
      const criteria = typeof req.query.criteria === "string" ? req.query.criteria.trim() : "";
      res.json(await dataApi.searchItems(criteria, req.query));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/game/meta", async (req, res, next) => {
    try {
      res.json(await dataApi.getMeta());
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/game/items/:id", async (req, res, next) => {
    try {
      res.json(await dataApi.getItem(req.params.id));
    } catch (error) {
      next(error);
    }
  });
}
