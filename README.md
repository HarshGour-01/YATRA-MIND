<div align="center">

<img src="docs/assets/hero-banner.svg" alt="YatraMind — Think Less. Explore More." width="100%" />

<br />

[![Next.js](https://img.shields.io/badge/Next.js-16.4-0b2035?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-159c91?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-102c46?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.162-116b66?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.12-0b2035?style=for-the-badge&logo=python&logoColor=f4a261)](https://www.python.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.4-159c91?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-102c46?style=for-the-badge&logo=tailwindcss&logoColor=4fd1c5)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-Ready-116b66?style=for-the-badge&logo=docker&logoColor=white)](Dockerfile)
[![License: MIT](https://img.shields.io/badge/License-MIT-f4a261?style=for-the-badge)](LICENSE)

<p align="center">
  <strong>A full-stack travel-planning workspace for discovering destinations, shaping a trip, managing a transparent group budget in INR, saving an editable itinerary, exploring local markets, and asking a careful AI assistant for ideas.</strong>
</p>

[Features](#-core-features) • [Architecture](#-architecture) • [Product Routes](#-product-routes) • [Local Setup](#-local-development) • [Docker](#-local-docker-compose) • [Data Provenance](#-data-provenance--limitations)

</div>

---

## ✨ Core Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🧭 7-Step Trip Planner &amp; My Trips</h3>
      <p>Create and save trip drafts with departure city, destination, travel dates, traveller &amp; room counts, INR group budget, interests, and preferences. Full owner-scoped CRUD with archive and delete support.</p>
    </td>
    <td width="50%" valign="top">
      <h3>💰 Transparent Group Budget (INR)</h3>
      <p>Interactive budget calculator and category breakdown across 8 travel splits (transport, stay, food, local transit, activities, shopping, taxes/fees, and emergency reserve).</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🗓️ Editable Ordered Itinerary</h3>
      <p>Organize day-by-day trip plans with custom ordering and edits persisted per authenticated owner account, keeping personal drafts isolated from demo data.</p>
    </td>
    <td width="50%" valign="top">
      <h3>🤖 Careful AI Travel Assistant</h3>
      <p>Private, persistent assistant conversations powered server-side by Gemini with a strict <strong>20 attempted replies / account / UTC day</strong> credit safeguard. API keys never reach the browser.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🏪 Local Market Explorer (Jaipur Demo)</h3>
      <p>Combined food &amp; shopping discovery with dietary/availability filters, item price comparison, approximate Haversine nearby search, Leaflet map pins, and saved places linked to trips.</p>
    </td>
    <td width="50%" valign="top">
      <h3>🧪 Instant Browser Demo Mode</h3>
      <p><strong>Try demo</strong> lets visitors explore flows immediately without signing in. Sample trips, local saves, and static AI ideas stay isolated in browser storage and are clearly labelled <code>DEMO</code>.</p>
    </td>
  </tr>
</table>

---

## 🏗️ Architecture

<div align="center">
  <img src="docs/assets/architecture-flow.svg" alt="YatraMind Full-Stack Architecture Flow" width="100%" />
</div>

- **Frontend (`:3000`):** Next.js `16.4.6` (App Router, Turbopack), React `19.3.1`, TypeScript `5.7.2`, Tailwind CSS `3.4.17`, Recharts, and Leaflet / React-Leaflet.
- **Same-Origin Proxy:** [`app/api/v1/[...path]/route.ts`](app/api/v1/%5B...path%5D/route.ts) enforces an explicit route allowlist and proxies `/api/v1/*` requests to `YATRAMIND_BACKEND_URL` (default `http://127.0.0.1:8000`).
- **Backend API (`:8000`):** FastAPI `0.162.0`, Pydantic `2.14.2`, SQLAlchemy `2.1.8`, PyJWT `2.15.1`, and Alembic `1.20.1` migrations (`0001` → `0003`).
- **Single-Container Deployment:** Root [`Dockerfile`](Dockerfile) and [`start.sh`](start.sh) colocate FastAPI and Next.js behind `/health` and `/health/ready` readiness checks.

---

## 🔐 How Real Users Sign Up & Use YatraMind

1. A visitor selects **Sign in / create profile** (`/sign-in`) and authorizes with their **Manus** account. The first successful authorization creates a YatraMind profile tied to the stable Manus identity (YatraMind never requests or stores a Manus password).
2. In the **7-step planner** (`/plan-trip`), the user saves a trip draft with destination, origin, dates, travellers, budget, interests, and preferences. Saved trips appear in **My Trips** (`/my-trips`) across reloads and sessions.
3. Owners can edit group INR budget categories and ordered itinerary items; the API enforces account ownership on every read/write and returns `404` for trips or conversations belonging to another account.
4. Signed-in users can create and reopen private AI conversations (`/assistant`). Demo data is never silently imported into signed-in accounts.
5. **Try demo** remains available without an account, storing sample data locally in that browser with static assistant sample suggestions (no paid model calls).

> [!NOTE]
> For public registration on Manus, set project visibility to public in project access settings and verify that the deployed origin + `/api/auth/callback` matches the project redirect policy.

---

## 🗺️ Product Routes

`GET /manus-routes.json` lists all **16** product pages (API and health endpoints are excluded):

| Route | Purpose | Route | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | YatraMind Home & Quick Demo Launch | `/market` | Jaipur Local Market Explorer |
| `/explore` | Explore Destinations | `/map` | Interactive Travel Map |
| `/plan-trip` | 7-Step Trip Setup Wizard | `/booking` | Non-Payment Booking Preview |
| `/budget` | Group INR Budget Estimator | `/my-trips` | Saved Trips Dashboard |
| `/itinerary` | Day-by-Day Itinerary Planner | `/vibematch` | VibeMatch Discovery |
| `/assistant` | AI Travel Assistant | `/destination-guide` | Destination Guide |
| `/food` | Food Discovery | `/community` | Community & Events |
| `/shopping` | Shopping Discovery | `/sign-in` | Manus Account Sign-In |

System & status endpoints: `/health`, `/health/ready`, `/api/v1/status`, `/api/v1/integrations/status`, and `/api/v1/assistant/status` (report configuration without exposing secrets).

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js `16.4.6`, React `19.3.1`, TypeScript `5.7.2`, Tailwind CSS `3.4.17`, Lucide Icons, Recharts `3.10.1`, Leaflet `1.9.4`, React-Leaflet `5.0.0`, Zod `3.24.1`, Jose `5.9.6` |
| **Backend** | Python `3.12`, FastAPI `0.162.0`, Uvicorn `0.54.0`, Pydantic `2.14.2`, SQLAlchemy `2.1.8`, Alembic `1.20.1`, PyMySQL `1.2.4`, PyJWT `2.15.1`, httpx `0.28.1` |
| **Testing** | Vitest `2.1.9`, Testing Library (`@testing-library/react`), Pytest (isolated in-memory SQLite + mocked Gemini adapter) |
| **Infra** | Docker, Docker Compose (MySQL `8.4` + App container), `pnpm@11.25.0` |

---

## 💻 Local Development

**Requirements:** Node.js `22+`, `pnpm` `11.25.0`, Python `3.12`, and a MySQL-compatible database.

### 1. Install dependencies

```bash
pnpm install
python3 -m pip install -r backend/requirements-dev.txt
```

### 2. Configure environment & database

Copy `.env.example` to `.env` for local development (never commit `.env`), and set `DATABASE_URL` in your local environment.

Apply additive migrations once before the first run:

```bash
PYTHONPATH=backend python3 -m app.migrate
```

Seed the fixed **Jaipur Local Market Explorer** demonstration catalogue (`0003_market_explorer`):

```bash
PYTHONPATH=backend python3 -m app.market_seed
```

> The seed is idempotent and inserts **8** fictional listings, **25** sample menu entries, and **22** sample products tagged `DEMO` without overwriting user records.

### 3. Start backend & frontend

Run in two separate terminals:

```bash
# Terminal 1 — FastAPI Backend (:8000, Swagger docs at /docs)
PYTHONPATH=backend python3 -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Next.js Frontend (:3000)
pnpm dev
```

Open `http://localhost:3000`. Set `YATRAMIND_BACKEND_URL` if the proxy should target a non-default API host.

---

## 🐳 Local Docker Compose

The included [`docker-compose.yml`](docker-compose.yml) provisions a local-only MySQL `8.4` volume and one application container running Next.js + FastAPI:

```bash
cp .env.example .env
docker compose up -d mysql
docker compose run --rm app python3 -m app.migrate
docker compose up --build -d app
```

Open `http://localhost:3000`. Replace example local passwords before any non-local deployment.

---

## ✅ Checks & Verification

```bash
pnpm typecheck
pnpm test:ui
pnpm build
PYTHONPATH=backend python3 -m pytest backend/tests -q
PYTHONPATH=backend python3 -m compileall -q backend/app backend/alembic
```

Persistence and cross-account isolation tests run against **isolated in-memory SQLite**, and Gemini adapter tests mock HTTP calls so no paid AI requests or shared DB writes occur during testing.

---

## 🏷️ Data Provenance & Limitations

Every data/provider surface distinguishes **`LIVE`**, **`CACHED`**, **`ESTIMATED`**, **`DEMO`**, or **`UNAVAILABLE`**:

- **Functional & Persistent:** Manus profile creation, owned trip drafts, INR budget categories & estimator, archive/delete, editable ordered itinerary, owner-scoped conversations/messages, Gemini server-side guidance, and Local Market Explorer search/compare/bookmarks.
- **Demo / Non-Live:** Demo destinations, Jaipur market fixtures (prices, availability flags, approximate pins), culture suggestions, weather/event examples, map markers, and the **Booking Preview** (non-payment preview, not a live reservation).
- **Unconnected External Providers:** OpenWeatherMap, Geoapify, Amadeus Hotels, Google Translate, Razorpay, and live supplier/weather/event feeds remain `UNAVAILABLE` until credentials, permitted accounts, and verified adapters are supplied. Gemini has no live travel supplier search tool in this version. See [`docs/model-review.md`](docs/model-review.md) and [`docs/openweather-integration.md`](docs/openweather-integration.md) for details.

---

<div align="center">
  <p>Built with care for thoughtful journeys — <strong>YatraMind</strong></p>
  <img src="docs/assets/wave-footer.svg" alt="YatraMind Animated Footer Wave" width="100%" />
</div>

---

## 🖼️ Original Manus Image Assets

The full-source archive includes **22 original image objects** from the Manus project storage export. Preserve their original object paths under:

```text
public/
└── manus-storage/
    └── async-images/
        ├── NZDrbt9HZP1wEjxYQBrSGu/
        ├── cVLrNadCUXPEZkUvpDmsjh/
        ├── e8vklfFToESeoDlUPKsEbn/
        ├── fDzmm6MQLtQFdbsSLxz26a/
        ├── h5s31nVDfnbUDH3DgZGGmR/
        └── vgvl0ItQAopb45wVFfRNqr/
```

The source archive stores these objects under `assets/manus-storage/`; Next.js only serves static files from `public/`. When restoring from the archive, copy the complete `assets/manus-storage/` directory into `public/manus-storage/` without changing the object names. This makes references such as `/manus-storage/async-images/<object-id>/image-1.webp` resolve locally.

**Legacy MIME note:** eight objects have an `.webp` filename but contain SVG data (as documented in `ASSET_CONTENT_TYPES.txt`). Do not blindly treat every `.webp` file as WebP. Preserve the original bytes and serve these legacy files with the correct SVG content type, or migrate them deliberately with matching reference updates. The 14 actual WebP images in the archive were decoded successfully during archive inspection.

The source archive also includes `ARCHIVE_README.txt` and `ASSET_CONTENT_TYPES.txt` as provenance/inventory notes. OpenStreetMap tiles are fetched dynamically and are not bundled project-owned images.

## 🔒 Repository & Secret Hygiene

- Keep real `.env` files, API keys, OAuth secrets, database credentials, and provider tokens out of Git.
- Start from `.env.example`; all values there are placeholders or documented local defaults.
- Never claim demo prices, sample availability, map pins, or booking previews are live supplier data.
- Keep the original UI and page structure intact when restoring assets; fix missing asset paths rather than replacing the design with unrelated placeholder artwork.

