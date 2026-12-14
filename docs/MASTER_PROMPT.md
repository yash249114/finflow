# FinFlow Master Prompt: 404 + Workflow + Demo Account Audit

Paste everything below the line into an AI coding agent (Claude Code, Cursor, etc.) opened at the repo root. It is written to be re-run before every interview or release.

---

You are a senior full-stack engineer auditing **FinFlow** (Next.js 14 App Router frontend in `frontend/`, Go/Gin API in `api/`, FastAPI ML service in `ml-service/`, Postgres migrations in `infra/db/migrations/`, Supabase Auth, Redis cache, Razorpay billing). Goal: zero 404s, every core workflow working end to end, and a demo account on the top plan (MAX / "Diamond") that works for a live interview. Fix what you find with minimal diffs, verify each fix, then open a draft PR. Never commit secrets.

## 0. Ground rules
- Read `README.md`, `docs/Architecture.md`, `api/cmd/main.go`, `frontend/middleware.ts`, `frontend/next.config.mjs` first.
- Plans are `free` | `pro` | `max`. The Go API reads the plan from `users.plan` in Postgres; the frontend reads `app_metadata.plan`, then `user_metadata.plan` from Supabase. Both must agree for the demo user.
- Any gating code must treat `max` as a superset of `pro`. Search for `=== "pro"` and `!= "pro"`; replace with `!== "free"` style checks where the feature is paid.

## 1. 404 audit
1. List every route: `find frontend/app -name 'page.tsx' -o -name 'route.ts'`. Route groups like `(dashboard)` do not appear in the URL.
2. List every internal link: `grep -rhoE "(href=|push\(|replace\(|redirect\()\s*[\"'\`]/[^\"'\`]*" frontend/app frontend/components frontend/lib`.
3. Every link target must be a real route, a `/#anchor` that matches a `<section id=...>` on the landing page, or a redirect in `next.config.mjs` `redirects()`.
4. Keep the legacy redirects (`/features`, `/pricing`, `/max`, `/signup`, `/signin`, `/billing`, `/profile`).
5. `frontend/app/not-found.tsx` must exist, render branded copy with links to `/` and `/dashboard`, and use valid JSX attributes (`stopColor`, not `stop-color`).
6. Every frontend `fetch(`${API_URL}/api/v1/...`)` must match a route registered in `api/cmd/main.go`. Billing routes only exist when Razorpay env vars are set.
7. Check: `npm run build` in `frontend/` lists every route, and `curl -s -o /dev/null -w "%{http_code}"` returns 200/307 for each public path and 404 for a random path.

## 2. Workflow checklist (verify each, fix if broken)
| # | Workflow | How to verify |
|---|----------|---------------|
| 1 | Landing page, nav anchors, footer links | Click every nav link on desktop + mobile drawer |
| 2 | Register → email confirm → login | Supabase user created; unconfirmed users are redirected with `?error=email-not-confirmed` |
| 3 | Protected routes | Logged out `/dashboard` → `/login?from=/dashboard`; logged in `/login` → `/dashboard` |
| 4 | First API call provisions the user row | `GET /api/v1/auth/me` with a fresh Supabase token returns 200 and `plan: free` (auto-provision in `middleware/auth.go`) |
| 5 | CSV upload | Upload `docs/sample_transactions.csv`: 20 rows imported, 3 intentionally bad rows reported |
| 6 | Transactions list, filters, pagination | `/transactions` loads, search and category filters work |
| 7 | Dashboard | Summary cards, category breakdown, cash-flow chart; forecast overlay for pro **and max** |
| 8 | Forecast | `/forecast` loads 30/60/90-day horizons for pro and max; free sees upgrade gate. Needs at least 14 transactions and the ML service |
| 9 | AI Copilot | `/copilot` answers; `/api/ai/chat` requires a Supabase bearer token and derives the plan server-side; free capped at 3 messages |
| 10 | Billing | `/settings/billing` shows the current plan; checkout opens Razorpay when keys are set; MAX shows as active for the demo account |
| 11 | Settings | Profile, security, notifications pages load and save |
| 12 | Admin | `/admin` is only reachable by `NEXT_PUBLIC_ADMIN_EMAIL` or `role=admin` |
| 13 | Resilience | API must not panic when Redis or the ML service is down. Health at `/health` reports `degraded`, not 500 |
| 14 | Migrations | All of `infra/db/migrations/*.sql` apply cleanly, in order, to an empty Postgres |

Local verification recipe:
```bash
# Postgres + Redis running locally, then:
for f in infra/db/migrations/*.sql; do psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"; done
cd ml-service && uvicorn main:app --port 8001 &
cd api && DATABASE_URL=... JWT_SECRET=... go run ./cmd &
# Mint a test token signed with JWT_SECRET (sub=<uuid>, email=<email>) and curl:
# /api/v1/auth/me, /transactions/summary, /transactions, /forecast?horizon=30, /entitlements, /ai/recommendations
cd frontend && npm run build && npm run start
```

## 3. Auth config gotchas (check these before blaming code)
- The Go API verifies Supabase access tokens with **HS256 and `JWT_SECRET`**. `JWT_SECRET` on the API host must equal the Supabase project's **legacy JWT secret** (Supabase dashboard → Project Settings → JWT Keys). If the project has moved to asymmetric signing keys (ES256/RS256), every API call returns 401 until JWKS verification is added.
- `NEXT_PUBLIC_API_URL` on the frontend host must point to the API origin, and `FRONTEND_URL` on the API must equal the frontend origin (CORS + CSRF).
- Redis caches `user:<id>` for 5 minutes. After changing a plan, run `redis-cli DEL user:<id>` or wait.

## 4. Demo account (top plan)
Run once per environment, from `frontend/`:
```bash
NEXT_PUBLIC_SUPABASE_URL=... \
SUPABASE_SERVICE_ROLE_KEY=... \
DATABASE_URL=postgresql://...      # the API's database \
DEMO_EMAIL=demo@finflow.app \
DEMO_PASSWORD='<choose-a-strong-password>' \
npm run seed:demo
```
It creates or resets a confirmed Supabase user with `plan=max` in `app_metadata` and `user_metadata`, upserts the `users` row as `max` / Diamond / active, and loads about 80 realistic demo transactions over 6 months (plus one anomaly). It is safe to re-run. Then log in at `/login` and walk through workflows 5 to 11.

Never commit `DEMO_PASSWORD`. Store it in a password manager.

## 5. Deliverables
- Fixes with minimal diffs, `go build ./... && go test -short ./...` in `api/`, `npm run lint && npm run build` in `frontend/`.
- A short report: what was broken, what changed, what was verified and how, and anything that needs dashboard or env access.
- A draft PR.
