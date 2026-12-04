# GOODPUT — Instructions

**Version:** 1.0
**Date:** 2026-12-02
**Audience:** the next engineer (or agent) who opens this repo.
**Related:** `technical_architect.md`, `technical_design.md`, `data_schema.md`, `tests.md`, `security.md`

---

## 1. What this is

A Next.js application that contains:

- a marketing site (`/`, `/pricing`, `/legal/*`),
- an authenticated fleet-operations console (`/control` … `/settings`),
- a deterministic GPU-fleet simulation that runs in the browser,
- a 40-shift learning curriculum (12 authored at launch),
- accounts, entitlement, Stripe billing, and PostHog analytics.

No real infrastructure is touched. All GPU data is simulated.

---

## 2. Requirements

| Tool | Version |
|---|---|
| Node.js | 22.x (≥ 20.9 works) |
| npm | 10+ |
| PostgreSQL | 16 (optional in dev) |
| Podman | 4+ (production only) |
| OS | macOS, Linux, or WSL2 |

The app runs fully without Postgres, Stripe, Google OAuth, or PostHog. Missing services degrade to demo mode / no-op, and the UI says so.

---

## 3. First run — one command

```bash
npm install && npm run dev
```

That is the whole local setup. Optional env:

```bash
cp .env.example .env.local     # everything has a fallback
```

For the complete AlmaLinux/Podman/PostgreSQL runbook, see [`production.md`](production.md).

Open **http://localhost:3025**.

The app seeds a 2,240-GPU fleet, starts the clock, and lands on the landing page. Click **Enter the demo fleet** to reach `/control` without an account.

### Verify it's alive

- Sim clock in the shift bar advances every second.
- Mission Control KPIs change on their own.
- `/fleet` shows 280 nodes and 2,240 GPU LEDs.
- `/academy` shows 12 shifts, 5 marked free.

---

## 4. Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Next dev server on port 3025 |
| `npm run build` | Production build |
| `npm start` | Start production server on 3025 |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | TypeScript check (same as typecheck; no separate ESLint config yet) |
| `npm test` | Engine + content tests (`node:test` + `tsx`) |
| `npm run test:watch` | Tests in watch mode |
| `npm run validate:data` | Validate seed counts, shift objectives, runbook links |
| `npm run db:migrate` | Apply Postgres migrations (needs `DATABASE_URL`) |
| `npm run db:seed` | Seed demo org/user (idempotent) |
| `npm run smoke` | HTTP smoke test against a running server |
| `npm run test:e2e` | Playwright: demo, fleet, Badge In, XID 79, paywall, mobile, palette, theme, focus/hover, search/risk/brief |
| `npm run bench:sim` | Tick benchmark (p95 target < 4ms) |

---

## 5. Environment

Copy `.env.example` to `.env.local`. Every variable is optional in dev.

```bash
# App
NEXT_PUBLIC_APP_URL=http://localhost:3025
NODE_ENV=development

# Auth (Google). Without these, sign-in shows demo + dev options.
AUTH_SECRET=                     # openssl rand -base64 32
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=

# Database. Without this, JSON store at .data/dev.json is used.
DATABASE_URL=postgres://goodput:goodput@localhost:5432/goodput
PGSSLMODE=disable

# Stripe. Without these, checkout shows a demo unlock (dev only).
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_PRICE_PRO_MONTHLY=
STRIPE_PRICE_PRO_YEARLY=
STRIPE_PRICE_TEAM_SEAT=

# PostHog. Without these, analytics is a no-op.
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com

# Sim
NEXT_PUBLIC_SIM_SEED=20310314
```

**Safety:** the demo unlock path is disabled when `NODE_ENV=production`. Never deploy without Stripe configured if you intend to charge.

---

## 6. Project layout

```
app/
  (marketing)/          landing, pricing, legal
  (app)/                authenticated console (SimProvider lives here)
  api/                  health, auth, stripe, entitlement, progress
components/
  ui/                   design primitives (no business logic)
  charts/               SVG chart primitives
  fleet/                node tiles, rack grid, drawers
  sim/                  shift strip, clock, feed
lib/
  sim/                  engine, scheduler, failures, rng, store, snapshot
  data/                 world seed, teams, runbooks, shifts
  auth/                 Auth.js config, session helpers
  billing/              Stripe client + entitlement logic
  analytics/            PostHog wrapper
  db/                   repository interface + pg/json implementations
db/                     migrations, seed
tests/                  engine + content tests
scripts/                validate, bench, smoke
```

Rules:

- `components/ui` never imports `lib/sim`.
- `lib/sim` never imports React or browser APIs.
- No `Math.random()` outside `lib/sim/rng.ts`.
- No secrets in `NEXT_PUBLIC_*`.
- Every route has loading, empty, and error states.

---

## 7. Working with the simulation

### Reset the world

Settings → Simulation → **Reseed fleet**, or in dev:

```js
window.__GOODPUT__.seed(20310314)
```

### Inspect state

```js
window.__GOODPUT__.snapshot()
window.__GOODPUT__.tick(60)      // advance 60 ticks instantly (dev only)
window.__GOODPUT__.metrics.gpu('bullrun-n041-g3', 'tempC', 60)
```

Dev-only. Tree-shaken in production.

### Change speed

Shift bar `1× / 4× / 12×`. At 1×, one real second = 30 simulated seconds.

### Add a node or cluster

Edit `lib/data/world.ts` (clusters, node generation, seed jobs), then:

```bash
npm run validate:data
```

Counts, rack references, and GPU totals are checked. Build fails on mismatch.

### Add a shift

1. Add a `Shift` object to `lib/data/shifts.ts` (copy the nearest tier).
2. Fill the `Shift` type (`data_schema.md` §3.1).
3. Use only registered `checkId`s — see `lib/sim/objectives.ts`.
4. `npm run validate:data && npm test`.

Objectives are predicates, not prose. If you can't verify it, it isn't an objective.

---

## 8. Database

### Create

```bash
createdb goodput
npm run db:migrate
```

### Migrations

Add `db/migrations/00N_name.sql`, then `npm run db:migrate`. Migrations are forward-only and must be backward-compatible for one release. Test against a fresh DB before deploying.

### Fallback

With no `DATABASE_URL`, the app runs without a database: progress is stored in the browser, and `npm run db:migrate` exits cleanly with a message. The Postgres schema exists for the next phase; it is not yet wired into progress sync.

### Production

The shared Postgres server hosts one database per app. This app uses database `goodput` and role `goodput_app`. Never share tables with sibling apps.

---

## 9. Auth

- Google OAuth via a small server-side flow in `app/api/auth/google/*`. Configure the redirect URI: `{APP_URL}/api/auth/google/callback`.
- Without credentials, `/signin` offers **Continue as demo operator** and explains what is missing.
- Demo identity is an httpOnly cookie, free-tier only, 7-day expiry.
- Sessions are HMAC-signed httpOnly cookies (30 days). Database sessions/revocation are a planned upgrade; they are not wired yet.

---

## 10. Stripe

1. Create products/prices in test mode: Pro monthly ($29), Pro yearly ($290), Team seat ($79).
2. Put price IDs in env.
3. Forward webhooks locally:

```bash
stripe listen --forward-to localhost:3025/api/stripe/webhook
```

4. Test card `4242 4242 4242 4242`, any future expiry, any CVC.
5. Verify entitlement within 5 seconds on `/checkout/success`.

Webhook must verify signatures against the raw body. Replays must be idempotent (`billing_events` primary key).

---

## 11. Analytics

Set `NEXT_PUBLIC_POSTHOG_KEY` to enable. Events are listed in `technical_design.md` §8. If unset, `track()` is a no-op and logs only in development (once per event type). Never block rendering on analytics.

---

## 12. Testing

```bash
npm run typecheck
npm test
npm run validate:data
npm run build
npm run smoke          # requires a running server
```

Full strategy: `tests.md` (canonical) and `test.md` (mirror). Screenshots of the current build live in `docs/`. Minimum before merging:

1. Typecheck clean.
2. Engine tests green.
3. `validate:data` green.
4. Manual pass at 1440 and 390 on touched routes.
5. No console errors.
6. `todolist.md` + `product_logs.md` updated.

---

## 13. Build and deploy (Podman)

```bash
podman build -t goodput:$(git rev-parse --short HEAD) .
podman run -d --name goodput \
  --restart=unless-stopped \
  --env-file /etc/goodput/env \
  -p 127.0.0.1:3025:3025 \
  goodput:$(git rev-parse --short HEAD)
```

- Runs as non-root (`nextjs:nodejs`, uid 1001).
- Healthcheck: `GET /api/health` every 30s.
- Reverse proxy (Caddy/nginx) terminates TLS and forwards to `127.0.0.1:3025`.
- Logs: `podman logs -f goodput`.
- Data: Postgres is external; progress is local until DB sync lands. No writable volume is required for the simulation.
- `overview.html` is an internal architecture/product brief. It is not served by the app and must not be exposed to users.

### AlmaLinux host notes

```bash
sudo dnf install -y podman caddy
sudo systemctl enable --now podman.socket
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload

# secrets: root-owned, 0600, never in the image
sudo mkdir -p /etc/goodput
sudo install -m 600 /dev/null /etc/goodput/env
sudo vi /etc/goodput/env

# deploy user / directory
sudo useradd --system --home /opt/goodput --shell /sbin/nologin goodput || true
sudo mkdir -p /opt/goodput && sudo chown goodput:goodput /opt/goodput
```

Caddy reverse proxy (`/etc/caddy/Caddyfile`):

```
goodput.example.com {
  encode zstd gzip
  reverse_proxy 127.0.0.1:3025
  header {
    Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"
    X-Content-Type-Options "nosniff"
    Referrer-Policy "strict-origin-when-cross-origin"
    Permissions-Policy "camera=(), microphone=(), geolocation=()"
    -Server
  }
}
```

Then `sudo systemctl reload caddy`.

SELinux: use `:Z` on any bind mount. Keep the container port bound to localhost only; Caddy owns 443. Run rootless Podman if possible, and consider `--read-only` plus a small writable tmpfs for the app (no persistent volume is required until DB sync).

### Deploy sequence

1. `git pull` on the host (or copy the image).
2. `npm run db:migrate` against production (from CI or a one-off container).
3. Build/tag image.
4. Stop/remove old container, run new.
5. `curl -fsS localhost:3025/api/health`.
6. Smoke: `/`, `/control` (demo), one shift start.
7. Keep the previous tag for rollback.

---

## 14. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Sim clock doesn't move | Tab hidden or paused | Click the clock / resume in shift strip |
| Blank charts | No metrics history yet | Wait 3 ticks; check `/api/health` |
| "Metrics stale" banner | Exporter sim paused | Resume sim; banner clears |
| Auth redirect loop | Wrong `AUTH_URL` / callback | Set `NEXT_PUBLIC_APP_URL`, check Google console |
| Checkout 500 | Missing price ID | Set `STRIPE_PRICE_*`; restart |
| Entitlement not updating | Webhook not forwarded | Run `stripe listen`, check signature secret |
| Progress lost | Cleared localStorage | Expected in v1; DB sync is the next phase |
| `validate:data` fails | Counts/objective mismatch | Read the error; it names the record |
| Hydration mismatch | `Date.now()`/random in render | Use sim clock + seeded RNG only |
| Slow fleet page | Too many DOM nodes | Check virtualization; run `bench:sim` |

---

## 15. Definition of done for any change

- [ ] Works at 1440 and 390.
- [ ] Loading, empty, error states.
- [ ] Keyboard + screen reader labels.
- [ ] Analytics event if user-facing.
- [ ] Test or documented manual check.
- [ ] Docs updated (`features.md`, `features_backlogs.md`, `todolist.md`, `product_logs.md`).
- [ ] No console errors, no dead buttons.
