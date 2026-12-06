# YatraMind — Product Implementation Plan

## User goal and honest product promise

Turn the working demo into a deployable, original AI travel-planning product where real users can sign in with a Manus account, create and manage trips saved to their own account, and understand what each screen can do. “Meta winner” is an ambition, not a result anyone can guarantee. Product direction: distinctive editorial travel planning with a strong end-to-end trip workflow, secure ownership, high-quality mobile UX, and clear provenance for live versus sample data.

The supplied reference URL loaded blank at inspection time, so the approved existing YatraMind brand/design is the source: navy `#102C46` / `#0B2035`, turquoise `#159C91` / `#116B66`, light turquoise `#DDF3EF`, orange `#F4A261`, warm cream `#FAF7F0`, ivory `#FFFDF9`; Manrope/system sans, travel photography, rounded cards and explicit LIVE/ESTIMATED/DEMO/UNAVAILABLE labels.

## Account model and persistence

Use the platform's Manus OAuth as the real account sign-in/sign-up mechanism; do not invent a local email/password system. The user authorizes YatraMind with their Manus identity. Sign-in alone does not yet save trips. After authorization, validate the browser-bound, single-use OAuth state, verify the session using the documented cookie/JWT or identity contract, upsert the stable provider `openId` into an application user record, and scope every trip read/write to that authenticated ID. Preserve the exact `webdev_app_session` cookie and embedded HTTPS `HttpOnly; Secure; SameSite=None` behavior. The standalone sample demo remains separate, browser-local, and visibly DEMO; never merge demo data into an account without an explicit import action.

Use the configured managed MySQL database by default (it is shared between development and deployment). Add deterministic, additive Alembic migrations and SQLAlchemy models. Never wipe tables or reseed over user edits. A trip record holds owner, title/destination, dates, traveller count, INR group budget, status and JSON preferences; itinerary tables hold ordered day/items and budget categories. Signed-in conversations/messages are durable and owner-scoped, with idempotent turns and a per-account daily AI usage limit; no conversations or sample users are seeded. Provider results, payments, supplier reservations and community submissions remain separate later schema work. Authenticated create/list/get/update/delete operations enforce ownership on every query. Delete/archive is explicit and protects other users' data.

## Product behavior and scope

Keep and deepen the 15 current routes: landing; sign-in; assistant; seven-step trip setup; budget; itinerary; Explore; food; shopping; map; booking preview; My Trips; VibeMatch; destination/culture guide; community/events. All navigation and principal controls should have honest working outcomes, with loading/empty/error/success feedback. The first deployable authenticated slice is OAuth account access, owned persistent trip drafts, full-trip budget calculations, editable itinerary, persistent signed-in AI conversations, and clear demo/account separation. Discovery, guide and VibeMatch may use clearly labelled curated demo samples until live providers are configured. Signed-in assistant replies are server-generated through the managed Manus LLM service using live-catalog model `gemini-3.8-flash`; it is an AI suggestion, never a live-search result. The page discloses credit use and a 20-request/account/day limit. Demo assistant replies remain browser-local samples. Booking and payment remain non-transactional previews unless a real supplier/payments provider is explicitly configured and verified; payment success is not supplier confirmation.

Gemini planning runs through a server-side adapter with verified project AI credentials and usage controls; do not use web-search tools or imply live data until each data supplier is separately connected. Weather, places, hotels, translation and payments are modular backend adapters, never frontend secrets. No live output may be claimed without working credentials and provider requests. Missing/invalid/old provider fields remain unknown, with retry/fallback where appropriate. Exact live amounts, ratings, availability, events, exchange rates or confirmation are never fabricated.

## Serving and deployment

Preserve the current Next.js App Router + React + TypeScript + Tailwind front end and FastAPI/Pydantic API, adding SQLAlchemy, Alembic and the supported MySQL driver. Keep `/api/v1` same-origin through the frontend; forward only necessary session cookie data and independently authenticate at the API. Configure CORS narrowly if the API is separately hosted. Provide a reproducible single-host local Docker Compose (frontend and API) and a production container declaration with a DB/schema-aware health check. Do not claim a cloud deployment until its successful publish result is returned. Public users must be enabled by project visibility settings; verify the published callback origin against the Manus OAuth redirect policy. A successful Preview start or saved checkpoint does not prove real external OAuth callback completion or public deployment. `.env.example` contains placeholders only. Never print or commit `.env` values.

## Design system

The user supplied the final YatraMind badge artwork. It is cropped into a circular icon without changing its colors or re-drawing the mark; use that artwork in the navigation brand, browser icon and project branding.

- **Design movement:** Contemporary travel editorial: an atlas-inspired reading experience paired with a capable planning workspace.
- **Core principles:** (1) Calm orientation before dense detail; (2) credible, explicit data provenance; (3) editorial destination imagery balanced with practical planning tools; (4) clear ownership and control over budgets and edits.
- **Color philosophy:** Sunlit cream/ivory, trustworthy navy, intelligent turquoise, and restrained orange for discovery.
- **Layout paradigm:** Asymmetric editorial hero and horizontal discovery rails on desktop; spacious planning workspaces; compact, touch-first mobile navigation and cards.
- **Signature elements:** Dotted turquoise route lines with orange stops; subtle topographic texture; capsule data-provenance labels.
- **Interaction philosophy:** Clear reversible edits, saved-state feedback, account ownership, and explicit approval for consequential actions.
- **Animation:** 160–240 ms opacity/translate transitions; no parallax; respect `prefers-reduced-motion`.
- **Typography system:** Manrope with system sans fallback; strong compact display heads, legible 14–16 px body, readable labels.
- **Brand essence:** A thoughtful, adventurous, dependable AI travel companion joining discovery, budgeting and an editable trip.
- **Brand voice:** Warm and specific without overclaiming. “Tell us what matters. We’ll shape the route.” “A smarter plan, with room for the unexpected.”
- **Wordmark & logo:** Compass/globe monogram with exact YatraMind wordmark.
- **Signature brand color:** Yatra turquoise `#159C91`.

## Main project structure

- `app/`: Next.js product routes and OAuth/same-origin API handlers.
- `components/`: shared navigation, demo context, provenance and product components.
- `lib/`: typed frontend API client, auth helpers, schemas and formatters.
- `backend/app/`: FastAPI routers, auth dependencies, SQLAlchemy models, schemas and services.
- `backend/alembic/`: additive migration history.
- `backend/tests/`: offline/mocked API, ownership and budget regression tests.
- `public/`: brand assets and complete route manifest.
- `Dockerfile`, `docker-compose.yml`, and `backend/README.md` / root `README.md`: reproducible build, startup, account sign-in, credential and hosting instructions.

## Build sequence

1. Make real Manus OAuth authenticate consistently and add secure database-backed user/trip/budget/itinerary records with ownership.
2. Connect signed-in trip creation, My Trips, budget and itinerary to persistence while keeping anonymous demo data browser-local.
3. Strengthen each product screen's useful interactions and mobile usability; communicate sample-only and unavailable live providers.
4. Add provider adapters incrementally after credentials and permitted production accounts are available; test with mocks first.
5. Prepare single-host Docker deployment, docs and checks. Run the additive migration as a separate, one-time preparation (not every process start); configure publishing only as a separate action and report blockers instead of implying success.

## Material constraints

- A Manus sign-in is a real account session for a user with a Manus account, but it is not email/password registration. If open-to-any-email signup is a requirement, ask the owner to explicitly choose an auth provider before adding it.
- Managed database is MySQL-compatible; the brief originally named PostgreSQL. This plan uses the actually configured managed MySQL, not a claimed PostgreSQL service.
- `DATABASE_URL`, Manus OAuth, and managed LLM environment variables are server-only and present in this project runtime; their values remain hidden. A read-only MySQL connection succeeded, Alembic revisions `0001` and `0002` were applied additively, and the schema readiness endpoint returned 200.
- A single 34-token managed Gemini request verified the model call contract; it is not a quality, factual-grounding, or travel-provider test. Supplier credentials, live-data authorization, public project visibility, and the final published redirect policy remain unverified.
- Preview/build success, a deploy declaration, and a code checkpoint are not a production deployment or proof of completed user sign-in. Document separate setup steps and report only after the appropriate publication action is confirmed.

## AI travel assistant upgrade (current user request)

Keep the existing YatraMind visual system and FastAPI/Next.js boundaries. Continue the already integrated server-side `gemini-3.8-flash` service for genuine signed-in chat; never expose model credentials or return a canned response as generated AI in anonymous demo mode. Preserve owner-scoped message history and the 20-reply/day account limit. Load only an explicitly selected, owner-verified saved trip into model context. A requested itinerary change is a bounded, validated proposal; show a preview and require an explicit apply action before appending to the same trip, with ownership checks and idempotency.

Implement a server-side OpenWeather current-conditions adapter using `OPENWEATHER_API_KEY`, validated destination input, request timeouts, safe failures, source/observation/fetch timestamps and `LIVE`/`UNAVAILABLE` provenance. The key is configured in protected project settings; verify actual provider success before describing it as live. Keep flight/hotel provider readiness explicit and do not claim live offers before credentials and real provider responses are verified. Preserve the standalone `/map` route, but remove the embedded “Explore by Area” panel, market-map controls and listing/detail map actions from Food/Shopping/Market pages.

## Jaipur Local Market Explorer extension (approved continuation brief)

Preserve the existing YatraMind logo, navy/turquoise/orange/cream palette, Manrope typography, navigation, card system and responsive shell. Expand `/food` and `/shopping` in place and add `/market` as the shared Food / Shopping / All Nearby workspace; update the route manifest to 16 page routes. Use the exact requested headings and clear `DEMO BUSINESS` / `DEMO DATA` provenance on every fixture, detail, menu and product. The four named outlets and four named shops are fictional businesses, not asserted real listings. Seed deterministic, user-specified illustrative prices, menu/products and stock states exactly; compare only the specified same/comparable products and calculate extrema/differences from the displayed records.

Implementation structure: `components/market/` owns typed source/API helpers, filters, list cards, detail/menu/product dialogs and comparison panels; `app/food/page.tsx`, `app/shopping/page.tsx` and `app/market/page.tsx` reuse them. Market discovery is responsive and list-based with no embedded map or map actions; the independent `/map` page remains available. Keep keyboard focus, labels and touch targets accessible.

Extend SQLAlchemy with demo businesses, menu items, products, and owner-scoped saved places optionally linked to the owner's trip. Use a new additive Alembic revision and a versioned, idempotent fixed Jaipur seed operation; do not reset or overwrite unrelated/user records. Add public read endpoints `/api/v1/food/outlets`, `/food/outlets/{id}`, `/food/outlets/{id}/menu`, `/food/compare`, `/shopping/shops`, `/shopping/shops/{id}`, `/shopping/shops/{id}/products`, `/shopping/compare`, `/market/search`, `/market/nearby`; add authenticated `POST /api/v1/market/save`, enforcing session identity and trip ownership. Add validated destination/category/price/availability/search filters and deterministic comparisons. Demo bookmarks/trip-adds remain clearly demo and browser-local; a signed-in save is persisted only for the real account/trip owner. Expose these exact backend routes through the existing constrained same-origin proxy.

Opening hours, ratings and live availability are absent for these invented listings. Therefore do not render fake ratings/hours or claim `open now`; disable or explain those filters/sorts unless sourced data later exists. Distances, locations and stock are demonstrative only; store provenance, source label and fixed seed timestamp. Keep an adapter boundary for future Geoapify discovery but do not claim that a places provider supplies menus, catalogue prices or stock. Real merchant/menu/price feeds remain a separate, authorized later phase. Do not deploy or publish this tranche; complete implementation and review in Preview first.

New modules/files: `components/market/*`; `app/market/page.tsx`; `backend/app/market.py` (validated list/detail/search/compare/save APIs); `backend/app/market_seed.py` (fixed idempotent fixtures); additive `backend/alembic/versions/0003_market_explorer.py`; eight generated editorial images served from project-managed `/manus-storage/` paths; and `backend/tests/test_market.py` using isolated SQLite/mocked integrations. Existing `app/api/v1/[...path]/route.ts` allowlist and `public/manus-routes.json` must be extended, not replaced.
