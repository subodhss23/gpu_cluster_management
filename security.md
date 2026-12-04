# GOODPUT — Security

**Version:** 1.0
**Date:** 2026-12-02
**Scope:** the GOODPUT web app, its simulation, auth, billing, data, and deployment.
**Related:** `technical_architect.md`, `instructions.md`, `tests.md`

---

## 1. Assets

| Asset | Sensitivity | Where it lives |
|---|---|---|
| Google identity (sub, email, name, avatar) | PII | Signed httpOnly session cookie; DB in phase 6 |
| Entitlement (free/pro/team) | Commercial | Signed plan cookie (v1); `entitlements` table (target) |
| Stripe customer/subscription IDs | Confidential | Stripe + `entitlements` table |
| Learning progress / handoffs | Low | `localStorage` (v1); `shift_progress`/`shift_runs` (target) |
| Curriculum / runbooks | IP | Repo + server-rendered pages |
| Demo identity | None | httpOnly demo cookie |
| Server secrets | Critical | Environment only |
| Simulation telemetry | Synthetic | Browser memory; never uploaded |

The simulation contains no real employer, customer, or infrastructure data. That is a security feature: a breach of the sim leaks fiction, not a customer's fleet.

---

## 2. Threat model

### 2.1 Trust boundaries

1. **Browser → Next server.** Untrusted input: cookies, form bodies, OAuth callback params, Stripe webhook payloads, `next` redirect targets.
2. **Next server → Google.** OAuth code exchange; verify state.
3. **Stripe → Next server.** Webhook signatures; replay protection.
4. **Next server → Postgres.** Parameterized queries; least-privilege role.
5. **Container → host.** Non-root, no host mounts, localhost-bound port behind TLS.

### 2.2 Actor model

| Actor | Capability | Goal |
|---|---|---|
| Curious free user | Browser, devtools | See locked content; unlock without paying |
| Malicious user | Scripted requests | Bypass entitlement; forge sessions; abuse checkout |
| Accidental user | Shares a link, reuses a session id | No harm intended; still must fail safe |
| Bot | Scrapes, spams auth | Content scraping, cost inflation |
| Insider/operator | Server access | Protect secrets; least privilege |
| Supply chain | npm dependency compromise | Build-time code execution |

### 2.3 Highest-risk scenarios

| # | Scenario | Impact | Current control | Gap / next |
|---|---|---|---|---|
| T1 | Locked shift content fetched directly | IP loss, revenue | Server checks entitlement; locked page never includes brief/script | Complete once DB entitlement lands |
| T2 | Forged session cookie | Account takeover | HMAC-SHA256 signature, httpOnly, SameSite=Lax, expiry | Rotate `AUTH_SECRET`; DB sessions for revocation |
| T3 | Forged plan cookie | Free Pro | HMAC-signed plan cookie; dev unlock disabled in prod | Move plan to DB; stop trusting cookie in prod |
| T4 | Stripe webhook forgery | Fake entitlement | Signature verification against raw body | Persist `billing_events` idempotently |
| T5 | OAuth CSRF / code interception | Account takeover | Random state + signed state cookie; redirect URI exact | PKCE for defense in depth |
| T6 | Open redirect via `next` | Phishing | `next` used as a path on same origin | Validate allowlist explicitly |
| T7 | XSS via incident comms | Session theft | React escapes text; no `dangerouslySetInnerHTML` in user content | CSP (not yet set); sanitize if markdown added |
| T8 | DoS via auth/checkout | Cost/outage | None yet | Rate limit + reverse-proxy limits |
| T9 | Secrets in client bundle | Full compromise | Only `NEXT_PUBLIC_*` in client | Add build-time grep check |
| T10 | Container escape | Host compromise | Non-root user, no privileged flags | Rootless Podman, SELinux, read-only FS |
| T11 | Supply-chain script | Build compromise | `npm ci` with lockfile; install scripts flagged | Allowlist scripts, SCA, pinned versions |
| T12 | Scraping the curriculum | IP loss | Auth gate; no public API | Rate limiting, bot detection |

---

## 3. Authentication

### 3.1 Google OAuth

- Authorization code flow with `state` (random UUID).
- State cookie stores `HMAC(state)`; callback compares `HMAC(state)` in constant time.
- Redirect URI is origin-derived; production must pin `NEXT_PUBLIC_APP_URL`.
- Token exchange and userinfo happen server-side. Access tokens are not persisted.
- Session cookie is HMAC-signed, `httpOnly`, `SameSite=Lax`, `Secure` in production, 30-day expiry.
- **Gap:** PKCE is not implemented (server-side confidential client; lower risk, still recommended).
- **Gap:** no token revocation list; JWT-style cookie expires. Move to DB sessions for revocation.

### 3.2 Demo

- `goodput_demo=1` httpOnly cookie, 7 days.
- Grants free-tier UI and the 5 free shifts only.
- **Not an auth boundary.** Anyone can set it; it is equivalent to anonymous free access.
- No writes to shared state; progress is local to the browser.

### 3.3 Entitlement

- `getIdentity()` = session or demo.
- `getIdentifiedPlan()` = signed plan cookie, else session plan, else free.
- Server components gate shift/runbook payloads. Locked content is not serialized.
- **Current production gap:** the signed plan cookie is set by Stripe sync and is the source of truth for the browser. The target is a DB lookup on every request. Until then, do not treat the cookie as a financial record.
- Dev unlock endpoint returns 403 when `NODE_ENV=production`.

---

## 4. Authorization

- Every app route redirects to `/signin` without identity.
- Shift detail: `allowed = shift.free || plan !== 'free'`; locked branch omits brief/script.
- Runbook detail: server sanitizes steps/CLI/rollback for locked content before passing to the client.
- Stripe checkout requires identity; `client_reference_id` is the user id.
- No admin role in v1; team/enterprise features are future.

**Rule:** the client may hide UI, but never decides access. Any new API that returns paid content must repeat the server check.

---

## 5. OWASP Top 10 (2021) mapping

| Category | Exposure | Controls | Remaining work |
|---|---|---|---|
| A01 Broken access control | Locked content, progress, billing | Server-side entitlement; ownership checks on progress API (target); no IDOR endpoints yet | DB-backed entitlement; progress authorization tests |
| A02 Cryptographic failures | Session/plan cookies, secrets | HMAC-SHA256, timing-safe compare, httpOnly/Secure, no secrets in client | Key rotation; DB sessions |
| A03 Injection | SQL (future), headers | Parameterized `pg` queries designed; no dynamic SQL; React escapes | Add query lint + tests when DB sync lands |
| A04 Insecure design | Trusting client for sim outcome | Low-stakes sim; server owns money/access; no real infra | Server replay verification if certificates become valuable |
| A05 Security misconfiguration | CSP, headers, env | `poweredByHeader:false`; env separation; demo unlock disabled in prod | Add CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy |
| A06 Vulnerable components | npm supply chain | Lockfile, `npm ci`, small dependency set | `npm audit` in CI, Dependabot, allowlist install scripts |
| A07 Auth failures | OAuth, sessions | State validation, signed cookies, expiry | Rate limiting, PKCE, DB sessions, revocation |
| A08 Integrity failures | Webhooks, builds | Stripe signature; lockfile; no remote code | Persist event ids; provenance/SBOM |
| A09 Logging failures | Incident response | Structured logs planned; no PII | Central logs, alerting, audit trail for billing |
| A10 SSRF | OAuth/userinfo fetch only | Fixed Google endpoints; no user-supplied URLs | Allowlist if more outbound calls are added |

---

## 6. Billing security

- Stripe Checkout session is created server-side with a price ID from env; the client cannot set the amount.
- `client_reference_id` and metadata carry the user/plan.
- Webhook: raw body, `stripe-signature`, `constructEvent`, no JSON re-serialization before verification.
- Idempotency: `billing_events` primary key on event id (schema ready; wire-up pending).
- Success sync retrieves the session server-side and checks `status === 'complete'`; it does not trust query-string plan values.
- **Gap:** a leaked `session_id` could set a plan cookie for another browser. Mitigate by tying sync to the authenticated user and moving entitlement to DB. Do not share success URLs.
- Customer portal: link only; no card data touches GOODPUT.

---

## 7. Data protection

### 7.1 Data minimization

- Google: email, name, picture, sub. No contacts, no Drive, no scopes beyond `openid email profile`.
- Analytics: events only; no email/name as properties; `distinct_id` is a UUID.
- Simulation state: never sent to the server.
- Handoffs: local-only in v1; may contain operator notes the user wrote.

### 7.2 Retention (target)

- `shift_runs` / `action_log`: 24 months.
- `billing_events`: 7 years.
- No telemetry history in Postgres.
- Deletion: cascade from `users`; export endpoint in v1.1.

### 7.3 Privacy

- Terms/privacy pages exist and state what is collected.
- Demo works without email.
- PostHog session replay is off by default.
- No sale of data, no ad tech.

---

## 8. Browser and transport hardening (target headers)

Set at the reverse proxy or `next.config.ts`:

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https://lh3.googleusercontent.com;
  connect-src 'self' https://us.i.posthog.com https://api.stripe.com;
  frame-ancestors 'none';
  base-uri 'self';
  form-action 'self' https://checkout.stripe.com;
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
X-Frame-Options: DENY  (redundant with frame-ancestors)
```

Notes:
- `style-src 'unsafe-inline'` is required for React inline styles in charts; keep it scoped and revisit with nonces.
- No `unsafe-eval`; Next production build does not require it.
- Stripe Checkout is a top-level navigation; `form-action` must allow it.

**Current status:** `next.config.ts` sets `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, and `Permissions-Policy`. CSP and HSTS still need to be added at the reverse proxy before public launch; verify with `curl -I`.

---

## 9. Input handling

- All form inputs are bounded (`maxLength`, numeric ranges) in the UI; server routes parse with `formData` and validate plan keys.
- Job names/comm notes are rendered as text; React escapes.
- No `dangerouslySetInnerHTML` in the app. If markdown rendering is added, sanitize with a strict allowlist.
- Redirect targets: `next` is used with `new URL(next, origin)`. Harden with a path-only allowlist to avoid accidental external redirects.
- CLI strings in runbooks are static content, not executed.

---

## 10. Rate limiting and abuse (target)

| Endpoint | Limit | Response |
|---|---|---|
| `/api/auth/google` | 20/min/IP | 429 |
| `/api/auth/google/callback` | 20/min/IP | 429 |
| `/api/stripe/checkout` | 10/min/user | 429 |
| `/api/demo-unlock` | disabled in prod | 403 |
| General pages | proxy-level 120/min/IP | 429 |

Single-container deployment: in-memory token bucket is acceptable; move to the reverse proxy or a shared store if scaled.

---

## 11. Database security (target)

- One database per app (`goodput`) on the shared server; role `goodput_app`.
- Parameterized queries only; no string interpolation.
- Least privilege: app role can DML its tables, not create roles/databases.
- TLS to Postgres (`PGSSLMODE=require` in production).
- Migrations run with a separate migration role or a one-off job.
- Backups encrypted; restore tested.
- No telemetry in DB; no secrets in rows.

---

## 12. Container and host hardening

- Multi-stage build; runtime image has no compilers.
- Non-root user (uid 1001).
- Bind to `127.0.0.1:3025` behind Caddy/nginx TLS; never expose Node directly.
- Rootless Podman where possible; SELinux labels on volumes (`:Z`).
- `--read-only` root FS with a writable `/tmp` and `.data` volume when DB is absent.
- No `--privileged`, no host network, no Docker socket.
- Secrets via env file with `0600`, owned by the deploy user; not in the image.
- Healthcheck `/api/health`.
- Logs to journald/container logs; no PII.

---

## 13. Incident response

1. **Detect:** healthcheck, 5xx alert, Stripe webhook failures, auth error spike.
2. **Contain:** rotate `AUTH_SECRET` (invalidates sessions), rotate Stripe keys, disable checkout if needed.
3. **Eradicate:** patch, rebuild, redeploy from a clean image.
4. **Recover:** restore DB if needed; verify entitlement consistency.
5. **Learn:** postmortem within 5 days; action items tracked in `product_logs.md`.
6. **Notify:** if PII is involved, follow applicable law and the privacy policy.

**Break-glass:** the operator can disable sign-in by removing Google env vars (demo still works) and disable checkout by removing Stripe keys.

---

## 14. Security checklist before public launch

- [ ] Entitlement read from Postgres, not a cookie.
- [ ] Session revocation (DB sessions or short TTL).
- [ ] Stripe live-mode test + idempotent webhook.
- [ ] CSP/HSTS/nosniff/Referrer-Policy verified.
- [ ] Rate limits on auth/checkout.
- [ ] `grep` built client assets for secret names.
- [ ] `npm audit` clean or documented.
- [ ] Container non-root, localhost-bound, read-only FS.
- [ ] Postgres role least-privilege + TLS.
- [ ] Focus traps and axe audit.
- [ ] Data export/delete path documented.
- [ ] Backup/restore drill.
- [ ] OAuth consent screen + verified domain.
- [ ] Stripe webhook endpoint restricted to Stripe IPs or signature only.

---

## 15. Known gaps (honest list)

1. Plan is a signed cookie in v1; move to DB before charging at scale.
2. No rate limiting yet.
3. CSP and HSTS are not set yet (basic headers are).
4. Google OAuth code is untested against a real client.
5. Stripe code is untested in live mode.
6. Progress API/DB sync is not wired; no cross-device authorization surface yet.
7. Focus traps are incomplete in dialogs.
8. No SBOM/SCA in CI.
9. No central audit log for billing/admin actions.
10. Podman/AlmaLinux deploy has not been exercised in this environment.

Each gap has an owner and a backlog item in `features_backlogs.md`.
