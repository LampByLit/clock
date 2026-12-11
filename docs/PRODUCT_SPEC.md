# Orbital Clock — Product & Implementation Spec (v1)

Living wall clock: **local civil time** as hero, **true-scale** heliocentric context, realistic Earth-forward scene, HUD minimalism with slow stat rotation.

---

## Decisions locked (2026-12-11)

| Topic | Decision |
|-------|----------|
| Year fraction | **Dynamic denominator**: `hoursElapsed / (daysInYear × 24)` with `daysInYear` 365 or 366; display paired forms e.g. `Doy 345/366` and `3408/8784` (updates in real time). |
| Holidays | **Weighted rotation**, not a static all-day banner. Holiday cards enter the tertiary pool with higher weight; optional soft ribbon **only during carousel slot**, not persistent. |
| EPIC | **v1.1** — v1 uses high-quality procedural/PBR Earth; EPIC disk image layered in after core motion, APIs, and carousel are stable. |
| NASA key | **Environment variable only** (`NASA_API_KEY`); proxy/server never expose key to client. |
| Timezone | **IP → IANA timezone** + approximate lat/lon for solar times; optional user override in settings (localStorage). |
| Simulation | **Live only** — all positions from current epoch. |

---

## Time & calendar correctness (“modern shenanigans”)

- **DST**: Format with `Intl` + IANA zone from GeoIP; never manual offsets.
- **Leap years**: Gregorian rule in app logic; denominators and DOY max follow `daysInYear`.
- **Leap seconds**: ECMAScript `Date` is POSIX/UTC-smoothed; do not claim TAI/UT1 precision. Optional tertiary slot: “UTC (civilian clock)” only.
- **Year boundaries**: Civil year progress uses **local** timezone start of year unless a stat is labeled UTC (e.g. JD).
- **Chinese zodiac**: Animal updates at **Lunar New Year** (precomputed table 1900–2100+ in bundle; extend via build script).
- **Zodiac symbol**: Tropical Sun-sign for **today’s date** (cultural); single Unicode symbol in carousel only.

### Hero & tier layout

**Tier 0 (persistent)**  
Local 24h `HH:mm:ss` (12h toggle → localStorage) · TZ abbrev + IANA slug (compact) · weekday · Gregorian date  

**Tier 1 (persistent, smaller)**  
UTC · day-of-year `n/N` · hour-of-year `h/H` (H = 8760 or 8784) · year % to 2 decimals  

**Tier 2 (carousel)**  
ISO week/date · equation of time · Sun RA/Dec · Earth–Sun distance · orbital speed · lunar phase/illum/age · seasonal countdown · DONKI one-liner · NeoWs count · zodiac · Chinese animal · JD/MJD · etc.

**Tier 3 (carousel, daily cache)**  
Wikipedia on-this-day (one line) · APOD title (no hero image in v1) · EONET active event (if any) · **holiday cards (boosted)**  

---

## Carousel & motion rhythm (chill HUD)

Goals: nothing feels **stale**; nothing moves **fast** enough to distract.

| Parameter | Value |
|-----------|--------|
| Tertiary dwell | **14 s** visible per card |
| Crossfade | **2.5 s** ease |
| Pool size | ~20–30 cards; shuffle weighted queue |
| Holiday weight | On matching calendar day: each holiday card **3×** pick weight; max **one** holiday card every **2** full cycles |
| Wiki/APOD | 1× weight; cache per civil day |
| DONKI | Refresh every **15 min**; card skipped if no activity |

Holidays: fetch from **Nager.Date** using ISO country from GeoIP; fallback US+GB common rules only if API fails. Multiple holidays today → separate cards in pool.

---

## Visual & camera

- **Scale**: Heliocentric positions from ephemeris in AU; distances true. Sub-pixel bodies: leader line from ecliptic plane intercept direction.
- **Camera state machine** (slow): **Follow Earth** (default 70%) → **Wander** (drift, Sun in FOV) → **Reveal orbit** (pull back to show inner system geometry, then ease in). Full cycle **~8–12 min**.
- **Scene**: Sun, Mercury, Venus, Earth, Moon, Mars minimum; Jupiter/Saturn optional faint if in FOV when pulled back.
- **Style**: Dark background; thin leader lines; 16-bit accent font for carousel/emphasis; minimal bloom.
- **Audio**: None.

---

## APIs

### Spine (no NASA portal key)

- **JPL Horizons** — vectors for planets, Moon, Sun; poll **every 60 s**, interpolate between with Keplerian or linear in ICRF/ecliptic.
- **WebGeocalc** — geometry as needed (sub-solar, frames); batch to reduce calls.

### NASA Open API (via proxy)

| Service | v1 |
|---------|-----|
| DONKI | Yes |
| NeoWs | Yes |
| APOD | Yes (title/date in carousel) |
| EONET | Yes (when active) |
| EPIC | **v1.1** (Earth texture) |
| GIBS | v2 optional (clouds) |

### Other

- **GeoIP**: abstract provider (e.g. ipinfo, Cloudflare `cf-ipcountry` + timezone endpoint, or self-hosted). Cache **24 h**.
- **Wikipedia REST**: on-this-day per month/day; cache daily.
- **Nager.Date**: public holidays by country/year; cache monthly.

---

## Architecture for longevity

```
[Browser / Kiosk]
   → static SPA (Three.js or equivalent)
   → edge proxy (recommended): Horizons, NASA, GeoIP, Nager, Wikipedia
   → on failure: bundled VSOP87-lite positions (Earth + inner planets); stale caches; UTC clock always works
```

- No API keys in frontend bundle.
- Versioned `ephemeris-fallback` module; Horizons primary while reachable.
- Feature flags for NASA carousel items (disable individually).
- Build: Node LTS; pin deps; CI smoke test Horizons + one NASA route.

---

## Security

- `NASA_API_KEY` in server/edge env only.
- If key was pasted into chat or committed: **rotate at api.nasa.gov**.
- `.env` gitignored; `.env.example` only.

---

## Build phases

1. **Phase A** — SPA shell, GeoIP TZ, hero clock, leap/year math, settings (12/24h). ✅
2. **Phase B** — Horizons + `astronomy-engine` fallback; true-scale Three.js scene; Earth atmosphere; camera FSM; HUD labels/leaders; `/api/ephemeris`. ✅
3. **Phase C** — Tier-2 carousel expansion (lunar, seasonal, DONKI, holidays, Wikipedia).
4. **Phase D** — Carousel engine + NASA + Wikipedia + holidays.
5. **Phase E** — Edge proxy, caching, degradation UX (invisible if possible).
6. **Phase F (v1.1)** — EPIC texture sync; optional GIBS clouds.

---

## Deployment

| Item | Choice |
|------|--------|
| Host | **Railway** |
| Source | **GitHub** [`LampByLit/clock`](https://github.com/LampByLit/clock) |
| Runtime | Node 20+, single web service (Express serves `client/dist` + `/api/*`) |
| Secrets | `NASA_API_KEY` in Railway variables only |
| Config | [`railway.toml`](../railway.toml) — `npm ci && npm run build`, `npm start` |

GeoIP on server: `geoip-lite` + `geo-tz` from request IP (trust proxy for Railway).

## Open for later

- GIBS vs static clouds.
- Custom domain + kiosk fullscreen bookmark.