# YatraMind API

FastAPI/Pydantic REST API under `/api/v1`, with Swagger UI at `/docs` on the API listener. The project uses a MySQL-compatible `DATABASE_URL`; the managed MySQL TLS query is translated to a verified PyMySQL SSL context.

## One-time schema setup

Install `backend/requirements.txt` and apply additive Alembic revisions before account-backed use and before publishing a schema-changing release:

```bash
PYTHONPATH=backend python3 -m app.migrate
```

The wrapper holds a MySQL advisory lock and applies only missing revisions. It does not seed demo users/trips. Migrations create YatraMind-owned tables and indexes: user, trip, ordered itinerary, conversations, conversation messages, daily AI usage and `alembic_version`; they do not drop or alter unrelated tables. Do not downgrade a database containing user data without a backup/restore plan. Migrations are not run automatically at API startup.

## Start and readiness

```bash
PYTHONPATH=backend python3 -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

`GET /health` reports process health; `GET /health/ready` requires the database and current YatraMind migration to be ready. The API validates `webdev_app_session` on every account route: project-issued HS256 JWTs must have a valid expiry and matching `appId`; opaque Manus OAuth access tokens are validated server-to-server by `GetUserInfo`. The client cannot choose an authoritative user ID.

## Account, trip and assistant resources

- `GET /api/v1/auth/me` validates identity and upserts a stable Manus `openId` profile.
- `GET/POST /api/v1/trips`, `GET/PATCH/DELETE /api/v1/trips/{uuid}` serve owner-scoped trip drafts.
- `PUT /api/v1/trips/{uuid}/itinerary` replaces only the authenticated owner's validated ordered items.
- `GET/POST /api/v1/conversations`, `GET/DELETE /api/v1/conversations/{uuid}` create, list, retrieve and delete only the authenticated user's chats.
- `POST /api/v1/conversations/{uuid}/reply` persists an idempotent turn, asks Gemini 3.8 Flash via the server-side Manus LLM API, persists the reply, and labels it AI guidance without live search. It is limited to 20 attempted replies per account/UTC day.
- `GET /api/v1/assistant/status` discloses configuration/model/limit without exposing credentials.
- `POST /api/v1/budget/estimate` calculates estimates and keeps emergency reserve separate; it never returns supplier prices.

Every trip and conversation lookup includes the authenticated owner in its database query. Missing and foreign records return the same 404. Message turns are length-limited and idempotent to avoid duplicate saved turns on retry. AI calls use only bounded recent message history, low reasoning, and 1,024 `max_tokens`; Gemini must use `max_tokens`, not `max_completion_tokens`. AI calls consume the project's managed credit balance. The service does not use web search or a live travel supplier.

## Tests

Install `backend/requirements-dev.txt` to include pytest, then run:

```bash
PYTHONPATH=backend python3 -m pytest backend/tests -q
```

Trip/conversation persistence, cross-owner rejection, idempotency and daily cap tests use isolated in-memory SQLite plus short-lived test JWTs. The Gemini HTTP adapter is mocked: test runs do not call the paid service. No tests insert or delete records in shared MySQL.
