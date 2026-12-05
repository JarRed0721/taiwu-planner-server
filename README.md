# Taiwu Build Planner: Server

REST API for the Taiwu Build Planner, a website for planning, saving and sharing character builds for The Scroll of Taiwu (太吾绘卷). It handles accounts, builds, saved builds and favorite items, and proxies the game data from the separate [Taiwu data API](https://github.com/JarRed0721/taiwu-data-api).

- Live API: https://taiwu-planner-server.onrender.com (health check: `/api/health`)
- Website: https://taiwu-planner-client.vercel.app ([client repo](https://github.com/JarRed0721/taiwu-planner-client))
- Data model (UML): [Design wiki page](https://github.com/JarRed0721/taiwu-planner-server/wiki/Design)

Built as the final project for CS4550 Web Development at Northeastern University.

## Tech stack

- Node.js and Express
- PostgreSQL (Neon) through Prisma 7, with raw SQL for the search and list queries
- express-session cookies for login, bcrypt password hashing
- Hosted on Render

## Features

- Sign up, sign in and sign out with session cookies. Two roles: USER and ADMIN.
- Public profiles; email is only returned to the owner and admins.
- Builds: create, read, update, delete, and search with sorting (newest, most saved, oldest).
- Saved builds (users star other people's builds) and favorite game items.
- Admin tools: list users with their build counts, change roles, ban, delete.
- Game data search and details through the data API, with a 60-second timeout and one retry.

## API

| Area | Endpoints |
|---|---|
| Accounts | `POST /api/users/signup`, `POST /api/users/signin`, `POST /api/users/signout`, `GET /api/users/current` |
| Profiles | `GET /api/users/:uid`, `PUT /api/users/:uid` |
| Admin | `GET /api/users`, `PUT /api/users/:uid/role`, `PUT /api/users/:uid/ban`, `DELETE /api/users/:uid` |
| Builds | `GET /api/builds?q=&sort=&page=&limit=`, `GET /api/builds/:bid`, `POST /api/builds`, `PUT /api/builds/:bid`, `DELETE /api/builds/:bid`, `GET /api/users/:uid/builds` |
| Saved builds | `GET /api/users/:uid/saved-builds`, `POST /api/users/:uid/saved-builds/:bid`, `DELETE /api/users/:uid/saved-builds/:bid`, `GET /api/builds/:bid/saves` |
| Favorite items | `GET /api/users/:uid/favorite-items`, `POST /api/users/:uid/favorite-items/:itemId`, `DELETE /api/users/:uid/favorite-items/:itemId`, `GET /api/game/items/:id/favorites` |
| Game data | `GET /api/game/search?criteria=&kind=&sect=&type=&grade=&slot=&page=`, `GET /api/game/items/:id`, `GET /api/game/meta`, `GET /api/game/items/:id/builds` (local builds using the item, most saved first) |

Errors are JSON `{ "error": "..." }` with a message that says how to fix the request.

## Project structure

```
index.js              Express app, CORS and session setup
prisma/schema.prisma  Data model
prisma/seed.js        Creates the admin and two sample users
Taiwu/
  auth.js             Session helpers (requireLogin, requireAdmin)
  Users/              routes.js and dao.js for each domain
  Builds/
  SavedBuilds/
  FavoriteItems/
  Game/               dataApiService.js calls the data API
```

## Running locally

Requires Node.js 20+ and a PostgreSQL database (for example a free Neon project).

```
npm install
cp .env.example .env
npx prisma migrate dev
npm run db:seed
npm run dev
```

The server listens on http://localhost:4000.

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Long random string used to sign session cookies |
| `CLIENT_ORIGIN` | Website origin allowed by CORS; comma-separate several |
| `TAIWU_DATA_API_URL` | Base URL of the data API |
| `TAIWU_DATA_API_KEY` | Key for the data API, sent as `X-API-Key` |
| `SEED_PASSWORD` | Password given to the seeded users when running `npm run db:seed` |

| Script | What it does |
|---|---|
| `npm run dev` | Start with auto-restart |
| `npm start` | Start once |
| `npm run build` | Generate the Prisma client |
| `npm run db:migrate` | Create and apply a migration (development) |
| `npm run db:deploy` | Apply migrations (production) |
| `npm run db:seed` | Create or reset the admin and two sample users |

## Deployment

On Render, the build command is `npm install --include=dev && npm run build && npm run db:deploy` and the start command is `npm start`. In production (`NODE_ENV=production`) the session cookie is `SameSite=None; Secure` and Express trusts the proxy, because the website and the API are on different domains.

## Credits

Game data from 太吾百晓册, the in-game encyclopedia of The Scroll of Taiwu by ConchShip Games, exported with the TaiwuEncyclopediaExporter mod. This is a non-commercial fan project and is not affiliated with ConchShip Games.
