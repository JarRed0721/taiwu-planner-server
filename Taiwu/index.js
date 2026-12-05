import UserRoutes from "./Users/routes.js";
import BuildRoutes from "./Builds/routes.js";
import SavedBuildRoutes from "./SavedBuilds/routes.js";
import GameRoutes from "./Game/routes.js";
import FavoriteItemRoutes from "./FavoriteItems/routes.js";

export default function TaiwuRoutes(app) {
  UserRoutes(app);
  BuildRoutes(app);
  SavedBuildRoutes(app);
  GameRoutes(app);
  FavoriteItemRoutes(app);
}
