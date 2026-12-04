import UserRoutes from "./Users/routes.js";
import BuildRoutes from "./Builds/routes.js";
import CommentRoutes from "./Comments/routes.js";
import SavedBuildRoutes from "./SavedBuilds/routes.js";
import GameRoutes from "./Game/routes.js";

export default function TaiwuRoutes(app) {
  UserRoutes(app);
  BuildRoutes(app);
  CommentRoutes(app);
  SavedBuildRoutes(app);
  GameRoutes(app);
}
