# taiwu-planner-server

Express + PostgreSQL (Prisma) server for the Taiwu Build Planner. It also proxies the read-only game data API (`docs/data-api.md`).

## Setup (PowerShell)

```powershell
npm install
Copy-Item .env.example .env
```

Edit `.env`:

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | Neon connection string (pooled or direct, with `?sslmode=require`) |
| `SESSION_SECRET` | Long random string. Generate one: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `CLIENT_ORIGIN` | Client URL allowed by CORS (`http://localhost:3000` locally). Comma-separate several |
| `TAIWU_DATA_API_URL` | `https://taiwu-data-api.onrender.com` |
| `TAIWU_DATA_API_KEY` | The data API key (never commit it) |

Create the tables and test users:

```powershell
npx prisma migrate dev
npm run db:seed
```

Run:

```powershell
npm run dev
```

The server listens on `http://localhost:4000`. Seeded users (password `password123`): `admin` (ADMIN), `alice`, `bob`.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start with auto-restart (nodemon) |
| `npm start` | Start once (used on Render) |
| `npm run build` | `prisma generate` (used on Render) |
| `npm run db:migrate` | Create and apply a migration in development |
| `npm run db:deploy` | Apply existing migrations (production) |
| `npm run db:seed` | Create the admin and two users |
| `npm run db:studio` | Browse the database in the browser |

## Quick checks

```powershell
Invoke-RestMethod http://localhost:4000/api/health
Invoke-RestMethod "http://localhost:4000/api/game/search?criteria=沛然诀"
Invoke-RestMethod http://localhost:4000/api/game/items/skill-0
```

## Folder layout

One folder per domain under `Taiwu/`, each with `routes.js` and `dao.js`: `Users`, `Builds`, `Comments`, `SavedBuilds`, `Game`. All data API calls go through `Taiwu/Game/dataApiService.js`.

## Production (Render)

- Build command: `npm install && npm run build && npm run db:deploy`
- Start command: `npm start`
- Env vars: everything in `.env.example`, with `NODE_ENV=production` and `CLIENT_ORIGIN` set to the Vercel URL.
- The session cookie uses `SameSite=None; Secure` and `trust proxy` only when `NODE_ENV=production`.
