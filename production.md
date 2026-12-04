# GOODPUT — Production Deployment

**Target:** AlmaLinux 9 (or RHEL 9) · Podman · PostgreSQL · Caddy TLS
**App:** Next.js 16 on port `3025`, one stateless container
**Internal overview:** `overview.html` (never served)
**Related:** `instructions.md`, `security.md`, `technical_architect.md`

This is the copy-paste runbook for putting GOODPUT on a real server. It assumes you have root or sudo on the host, a DNS name, and access to the shared PostgreSQL server.

---

## 0. The five-minute version

```bash
# on the host
sudo dnf install -y podman caddy git
sudo systemctl enable --now podman.socket

# on your workstation / CI
podman build -t goodput:$(git rev-parse --short HEAD) .
podman save goodput:$(git rev-parse --short HEAD) | ssh deploy@host 'podman load'

# on the host
podman run -d --name goodput --restart=unless-stopped \
  --env-file /etc/goodput/env -p 127.0.0.1:3025:3025 \
  localhost/goodput:$(git rev-parse --short HEAD)
curl -fsS http://127.0.0.1:3025/api/health
```

Then point Caddy at `127.0.0.1:3025`. The rest of this file explains the parts you should not skip: Postgres, secrets, TLS, migrations, backups, and rollback.

---

## 1. What you need

| Item | Notes |
|---|---|
| AlmaLinux 9 host | 2 vCPU / 2 GB RAM is enough for the app; Postgres is external |
| DNS | e.g. `goodput.example.com` → host IPv4/IPv6 |
| PostgreSQL 16 | Shared server is fine; create a dedicated database `goodput` and role `goodput_app` |
| Google OAuth client | Authorized redirect URI `https://goodput.example.com/api/auth/google/callback` |
| Stripe account | Products/prices for Pro monthly/yearly, Team seat; webhook endpoint |
| PostHog project | Optional; app is a no-op without a key |
| Podman 4+ | `podman --version` |

**Ports:** 443 (Caddy) and 22 only. The app binds `127.0.0.1:3025`; Postgres port is opened only to the app host/VPC.

---

## 2. Host preparation

```bash
sudo dnf update -y
sudo dnf install -y podman caddy git curl firewalld
sudo systemctl enable --now firewalld
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --reload

# a non-root deploy user (recommended)
sudo useradd --create-home --shell /bin/bash deploy
sudo loginctl enable-linger deploy
sudo -u deploy podman info >/dev/null && echo "rootless podman ok"
```

If you use rootful Podman instead, replace `podman` with `sudo podman` below and keep the container port bound to localhost.

### SELinux

AlmaLinux ships enforcing. Do not disable it. Use `:Z` on bind mounts and keep the container's root filesystem read-mostly:

```bash
sudo getenforce   # Enforcing
```

If Podman reports `Permission denied` on a volume, add `:Z` to that mount. The app itself needs no persistent volume.

---

## 3. Directory layout

```bash
sudo mkdir -p /etc/goodput /opt/goodput
sudo chown deploy:deploy /opt/goodput
sudo install -m 600 /dev/null /etc/goodput/env
sudo chown deploy:deploy /etc/goodput/env
```

Secrets live only in `/etc/goodput/env` (0600). Never bake them into the image or commit them.

---

## 4. PostgreSQL

GOODPUT uses one database on the shared Postgres server. Do not share tables with sibling apps.

### 4.1 Create the database and role

On the Postgres host:

```bash
sudo -u postgres psql <<'SQL'
CREATE ROLE goodput_app LOGIN PASSWORD 'replace-with-a-long-random-password';
CREATE DATABASE goodput OWNER goodput_app;
\c goodput
CREATE EXTENSION IF NOT EXISTS pgcrypto;
SQL
```

If your policy requires a separate migration role:

```sql
CREATE ROLE goodput_migrator LOGIN PASSWORD '...';
GRANT CONNECT ON DATABASE goodput TO goodput_migrator;
GRANT USAGE, CREATE ON SCHEMA public TO goodput_migrator;
```

### 4.2 Allow the app host

In `pg_hba.conf`, prefer `scram-sha-256` and a host/VPC restriction:

```
hostssl goodput goodput_app 10.0.0.0/24 scram-sha-256
```

Then:

```bash
sudo systemctl reload postgresql
```

### 4.3 Connection string

```bash
DATABASE_URL='postgresql://goodput_app:REPLACE_ME@db.internal:5432/goodput?sslmode=require'
```

Test from the app host:

```bash
psql "$DATABASE_URL" -c 'select version();'
```

### 4.4 Migrations

The runtime image includes `db/` and `scripts/`. Run migrations as a one-off container **before** starting the new app:

```bash
podman run --rm --env-file /etc/goodput/env \
  localhost/goodput:$(git rev-parse --short HEAD) \
  node --import tsx scripts/migrate.ts
```

Expected output: `applied 001_init.sql` then `migrations complete`. Without `DATABASE_URL`, the script exits 0 with a clear message.

Do not run migrations automatically on every container start; use a deploy step so failures are visible.

---

## 5. Environment file

Create `/etc/goodput/env`:

```bash
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://goodput.example.com
AUTH_SECRET=<openssl rand -base64 32>

# Google OAuth
AUTH_GOOGLE_ID=....apps.googleusercontent.com
AUTH_GOOGLE_SECRET=GOCSPX-...

# Postgres
DATABASE_URL=postgresql://goodput_app:REPLACE_ME@db.internal:5432/goodput?sslmode=require
PGSSLMODE=require

# Stripe
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_PRICE_PRO_MONTHLY=price_...
STRIPE_PRICE_PRO_YEARLY=price_...
STRIPE_PRICE_TEAM_SEAT=price_...

# PostHog (optional; no-op without)
NEXT_PUBLIC_POSTHOG_KEY=phc_...
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com

# Simulation
NEXT_PUBLIC_SIM_SEED=20310314
```

`NEXT_PUBLIC_*` values are embedded at **build time** in Next.js. If you change them, rebuild the image. Server-only secrets can change with a restart.

```bash
sudo chmod 600 /etc/goodput/env
sudo chown deploy:deploy /etc/goodput/env
```

---

## 6. Build the image

From the repository root:

```bash
git rev-parse --short HEAD
podman build -t goodput:$(git rev-parse --short HEAD) .
podman images | grep goodput
```

The multi-stage `Containerfile`:

- Node 22 Alpine builder → runtime.
- Runs as uid 1001 (`nextjs`), not root.
- Includes `next.config.ts`, `.next`, `node_modules`, `db/`, `scripts/`.
- Exposes `3025`; healthcheck hits `/api/health`.
- Does **not** include `overview.html`, docs, tests, or `.env`.

### Transfer to the host

```bash
podman save goodput:$(git rev-parse --short HEAD) | gzip -1 | \
  ssh deploy@goodput.example.com 'gunzip | podman load'
```

Or build directly on the host if the registry is private and the source is present.

---

## 7. Run the container

```bash
podman run -d --name goodput \
  --restart=unless-stopped \
  --env-file /etc/goodput/env \
  -p 127.0.0.1:3025:3025 \
  --health-cmd 'wget -qO- http://127.0.0.1:3025/api/health >/dev/null || exit 1' \
  --health-interval 30s --health-timeout 5s --health-retries 3 \
  localhost/goodput:$(git rev-parse --short HEAD)
```

Check:

```bash
podman ps
podman logs --tail 50 goodput
curl -fsS http://127.0.0.1:3025/api/health
```

`/api/health` returns JSON including `dbConfigured`, `stripeConfigured`, and `posthogConfigured`. It never returns secret values.

### Rootless + linger

If you ran as `deploy` with `loginctl enable-linger deploy`, the container survives logout. Confirm:

```bash
loginctl show-user deploy | grep Linger
```

---

## 8. Reverse proxy and TLS (Caddy)

`/etc/caddy/Caddyfile`:

```caddy
goodput.example.com {
  encode zstd gzip

  header {
    Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"
    X-Content-Type-Options "nosniff"
    Referrer-Policy "strict-origin-when-cross-origin"
    X-Frame-Options "DENY"
    Permissions-Policy "camera=(), microphone=(), geolocation=()"
    -Server
  }

  reverse_proxy 127.0.0.1:3025
}
```

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl enable --now caddy
sudo systemctl reload caddy
curl -I https://goodput.example.com
```

Caddy provisions TLS automatically. If you use nginx, mirror the headers and proxy to `127.0.0.1:3025`.

**CSP:** add at the proxy after confirming the app works; the theme bootstrap uses one inline script, so either hash it or move it to a nonce. Do not ship `unsafe-eval`.

---

## 9. Google OAuth

Google Cloud Console → APIs & Services → Credentials → OAuth client (Web):

- Authorized JavaScript origin: `https://goodput.example.com`
- Authorized redirect URI: `https://goodput.example.com/api/auth/google/callback`

Consent screen: External, `openid email profile` only. Publish the app when ready; testing mode limits users.

`AUTH_SECRET` must be a long random value and must stay stable. Rotating it invalidates sessions (which is also the break-glass logout).

---

## 10. Stripe

1. Create products/prices in **live** mode: Pro monthly `$29`, Pro yearly `$290`, Team seat `$79`.
2. Put price IDs in `/etc/goodput/env`.
3. Webhook endpoint: `https://goodput.example.com/api/stripe/webhook`.
4. Events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`.
5. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
6. Restart the container; test a real card or Stripe test clock first.

The app verifies signatures against the raw body. Replays are idempotent-ready via `billing_events`; wire the handler to Postgres before scaling.

**Current v1 caveat:** the browser plan cookie is set by `/api/stripe/sync`; moving entitlement to a DB lookup is the next release. Do not treat the cookie as the financial source of truth.

---

## 11. systemd / Quadlet (recommended)

`/etc/containers/systemd/goodput.container`:

```ini
[Unit]
Description=GOODPUT fleet operations simulator
After=network-online.target
Wants=network-online.target

[Container]
Image=localhost/goodput:REPLACE_WITH_TAG
ContainerName=goodput
PublishPort=127.0.0.1:3025:3025
EnvironmentFile=/etc/goodput/env
HealthCmd=wget -qO- http://127.0.0.1:3025/api/health >/dev/null || exit 1
HealthInterval=30s
HealthRetries=3
AutoUpdate=local

[Service]
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now goodput
sudo systemctl status goodput
```

For rootless users, put the unit under `~/.config/containers/systemd/` and use `systemctl --user`.

---

## 12. Deploy sequence (repeatable)

```bash
set -euo pipefail
TAG=$(git rev-parse --short HEAD)

# 1. build and transfer
podman build -t goodput:$TAG .
podman save goodput:$TAG | ssh deploy@host 'gunzip | podman load'   # if built remotely

# 2. migrate (one-off)
ssh deploy@host "podman run --rm --env-file /etc/goodput/env localhost/goodput:$TAG \
  node --import tsx scripts/migrate.ts"

# 3. swap
ssh deploy@host "
  podman rm -f goodput || true
  podman run -d --name goodput --restart=unless-stopped \
    --env-file /etc/goodput/env -p 127.0.0.1:3025:3025 \
    localhost/goodput:$TAG
"

# 4. verify
ssh deploy@host 'curl -fsS http://127.0.0.1:3025/api/health'
curl -fsS https://goodput.example.com/api/health
```

With Quadlet, replace step 3 with editing the image tag and `systemctl daemon-reload && systemctl restart goodput`.

### Rollback

Keep the previous tag:

```bash
podman rm -f goodput
podman run -d --name goodput ... localhost/goodput:PREVIOUS_TAG
```

Migrations are forward-only and must be backward-compatible for one release. If a migration is destructive, take a backup first.

---

## 13. Smoke tests after deploy

```bash
# public
curl -fsS https://goodput.example.com/ | grep -q "Somebody has to keep the"
curl -fsS https://goodput.example.com/api/health

# demo session + console
jar=$(mktemp)
curl -fsS -c "$jar" -X POST https://goodput.example.com/api/auth/demo -o /dev/null
for p in control fleet jobs capacity incidents fabric power telemetry academy runbooks log teams settings; do
  code=$(curl -s -b "$jar" -o /dev/null -w '%{http_code}' "https://goodput.example.com/$p")
  echo "$p $code"; test "$code" = 200 || exit 1
done

# paywall: locked shift must not contain the brief
curl -s -b "$jar" https://goodput.example.com/academy/t2-xid-79 | grep -q "Unlock the rest of the fleet"
```

Then manually: start Badge In, complete it, check `/log` for the handoff.

---

## 14. Backups

The simulation is disposable. The database is not.

```bash
# nightly dump on the DB host
pg_dump --format=custom --no-owner --dbname=goodput > /var/backups/goodput-$(date +%F).dump
# verify
pg_restore --list /var/backups/goodput-$(date +%F).dump | head
```

Retain 30 daily, 12 monthly. Encrypt at rest. Restore drill quarterly:

```bash
createdb goodput_restore
pg_restore --no-owner --dbname=goodput_restore /var/backups/goodput-YYYY-MM-DD.dump
```

---

## 15. Monitoring

- `/api/health` every 30s from Caddy/uptime monitor.
- Container logs: `journalctl -u goodput -f` (Quadlet) or `podman logs -f goodput`.
- Alert on 5xx rate, health failures, Stripe webhook failures, and auth error spikes.
- PostHog: funnel and shift events (optional).
- Postgres: connection count, disk, slow queries.

---

## 16. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Container exits immediately | Missing `AUTH_SECRET` / bad env | `podman logs goodput`; fix env; restart |
| `/api/health` 200 but DB down | `DATABASE_URL` unset/unreachable | Check `dbConfigured`; psql from host; security group |
| 502 from Caddy | App not bound / crashed | `podman ps`, `curl 127.0.0.1:3025/api/health` |
| OAuth redirect mismatch | Wrong callback URL | Match Google console exactly; check `NEXT_PUBLIC_APP_URL` |
| Stripe 400 webhook | Wrong secret/raw body | Re-copy `whsec`; do not proxy-rewrite the body |
| Permission denied on volume | SELinux | Add `:Z` to the mount |
| Slow first response | Cold Next route | Warm `/control`; check host CPU |
| “SIM FAULT” banner | Tick isolation caught an error | Reload/reseed; report with console log |
| Image build fails on `npm ci` | Lockfile mismatch | Use the committed `package-lock.json`; Node 22 |

---

## 17. Security checklist

- [ ] `AUTH_SECRET` random, stable, not in git.
- [ ] `/etc/goodput/env` 0600, owned by deploy user.
- [ ] App binds localhost only; Caddy owns 443.
- [ ] HSTS, nosniff, frame-deny, referrer, permissions headers.
- [ ] Postgres TLS + role least privilege; not public.
- [ ] Stripe live keys only on server; webhook signature verified.
- [ ] Google redirect URI exact; consent screen published.
- [ ] Container non-root; no `--privileged`; SELinux enforcing.
- [ ] Backups tested; restore drill done.
- [ ] Entitlement moved to DB before scaling (v1 caveat).
- [ ] Rate limiting at the proxy for `/api/auth/*` and `/api/stripe/*`.
- [ ] Logs contain no tokens, passwords, or PII.

---

## 18. Local one-command check

Before deploying, prove the build runs from a clean checkout:

```bash
npm install && npm run dev
# http://localhost:3025 — click Enter the demo fleet
```

Full verification:

```bash
npm run typecheck && npm test && npm run validate:data && npm run build
# with the dev server running:
npm run smoke && npm run test:e2e
```

`overview.html` is internal-only. It must never be copied into `public/` or served by the app.
