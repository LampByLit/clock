# Clock

Orbital wall clock — live civil time with heliocentric context. See [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md).

## Stack

- **client** — Vite + React (HUD)
- **server** — Express: static SPA, `/api/geo`, NASA proxy
- **Deploy** — [Railway](https://railway.app) from [GitHub `LampByLit/clock`](https://github.com/LampByLit/clock)

## Local dev

```powershell
npm install
cp .env.example .env   # NASA_API_KEY + FREEASTRO_API_KEY
npm run dev
```

Open http://localhost:5173 (Vite proxies `/api` to port 3000).

## Railway

1. New project → **Deploy from GitHub** → `LampByLit/clock`
2. Variables:
   - `NASA_API_KEY` — from [api.nasa.gov](https://api.nasa.gov) (server only)
   - `FREEASTRO_API_KEY` — from [freeastroapi.com](https://www.freeastroapi.com/) (moon phase SVG on dial)
   - Mount a volume at `/data` (optional `MOON_CACHE_DIR`) — caches one FreeAstro fetch per local calendar day per location
   - Railway sets `PORT` automatically
3. Build: `npm run build` (install is `npm ci` via Nixpacks) · Start: `npm start`
4. **One service** at repo root (not separate `client` / `server` apps).
5. **Watch paths:** clear the field *or* include `client`, `server`, and root `package*.json`. If you only watch `/server/**`, UI changes under `client/` will **not** deploy (the server build embeds `client/dist`).
6. Optional: custom domain in Railway networking

GeoIP uses bundled `geoip-lite` + `geo-tz` on the client IP (`X-Forwarded-For` on Railway). Local dev falls back to browser/UTC.

## Push first time

```powershell
git init
git remote add origin https://github.com/LampByLit/clock.git
git add .
git commit -m "Initial Phase A scaffold for Railway"
git branch -M main
git push -u origin main
```

## Settings (browser)

- Click the main clock to toggle 12h / 24h
- Timezone override (console): `localStorage.setItem('clock.timezoneOverride','America/New_York')` then reload