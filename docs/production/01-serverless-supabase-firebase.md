# Scenario 01 — Serverless / BaaS (Supabase or Firebase)

> Part of the production-readiness doc set. Read `00-overview-and-readiness.md` first.
> This file covers only what is specific to the BaaS deployment scenario.
> App-level baseline: see 00 §2.
>
> Last updated: 2026-05-25 · Status: proposal (nothing implemented)

---

## 1. TL;DR & when to choose this

**Choose this when:** you want to be in production in days, your team is small (1–3 engineers), you are still validating the product, and you are comfortable with vendor lock-in in exchange for zero infrastructure ops.

Both Supabase and Firebase give you managed database, built-in auth with JWT issuance, object storage, and a serverless compute layer — all as a unified platform. The fitness app is **read-heavy on recipes** today; both platforms have first-class RN/Expo SDKs, making it straightforward to call the DB or auth layer directly from the client without a custom backend hop for the common cases.

The core question this doc answers: **where does the Go/Fiber logic live?** Three options are compared in §3.

---

## 2. Architecture diagram + components

### Option A — Go on Cloud Run, Supabase as data/auth layer (recommended)

```
┌─────────────────────────────────────────────────────────────────────┐
│  RN/Expo Client                                                      │
│   ├── Supabase JS SDK ──► Supabase Auth (JWT)                       │
│   │                   └──► Supabase Storage (recipe images)         │
│   └── HTTP ──────────────────────────────────────────────────────┐  │
└──────────────────────────────────────────────────────────────────│──┘
                                                                   │
                                        HTTPS (JWT in header)      │
                                                                   ▼
                                           ┌─────────────────────────┐
                                           │  Cloud Run (Go/Fiber)   │
                                           │  · /v1/recipes          │
                                           │  · /v1/recipes/:id      │
                                           │  · /healthz  /readyz    │
                                           │  · JWT-validated (future│
                                           │    write routes)        │
                                           └───────────┬─────────────┘
                                                       │ pgx/pgxpool
                                                       │ (private VPC SC)
                                           ┌───────────▼─────────────┐
                                           │  Supabase Postgres       │
                                           │  · recipes, ingredients  │
                                           │  · Row-Level Security    │
                                           │  · pgvector (optional)   │
                                           │  · auto-REST (PostgREST) │
                                           └─────────────────────────┘
                                                       │
                                           ┌───────────▼─────────────┐
                                           │  Supabase Edge Functions │
                                           │  (Deno/TS — optional)    │
                                           │  e.g. webhook handlers,  │
                                           │  background jobs         │
                                           └─────────────────────────┘
```

### Option B — Firebase (Cloud Functions + Cloud SQL / Firestore)

```
┌──────────────────────────────────────────────────────────────────┐
│  RN/Expo Client                                                   │
│   ├── Firebase JS/RN SDK ──► Firebase Auth (JWT)                 │
│   │                      └──► Firebase Storage                   │
│   └── HTTP ─────────────────────────────────────────────────┐   │
└─────────────────────────────────────────────────────────────│───┘
                                                              │
                                           ┌──────────────────▼──────┐
                                           │  Cloud Run (Go/Fiber)   │
                                           │  or                      │
                                           │  Cloud Functions (Node) │
                                           └───────────┬─────────────┘
                                                       │
                        ┌──────────────────────────────┤
                        │                              │
            ┌───────────▼────────┐     ┌──────────────▼──────────────┐
            │  Cloud SQL Postgres │     │  Firestore                  │
            │  (familiar schema) │     │  (document model; harder    │
            │  PITR, replicas    │     │  to query recipes by        │
            └───────────────────┘      │  nutrition / tags)          │
                                       └─────────────────────────────┘
```

**Components summary (Supabase path):**

| Component | Provider | Notes |
|-----------|----------|-------|
| Database | Supabase Postgres | Managed PG 15+, RLS, PITR on Pro |
| Auth / JWT | Supabase Auth | Email, OAuth, magic link; issues JWTs Go validates |
| Storage | Supabase Storage | Recipe images, S3-compatible |
| Compute | Cloud Run (Go binary) | Scales to 0; min-instances for cold-start control |
| Edge compute (opt.) | Supabase Edge Functions | Deno/TS; webhooks, scheduled jobs |
| CDN / TLS | Supabase edge / Cloud Run ingress | Automatic TLS |

---

## 3. How the Go/Fiber app fits

Three deployment options for the Go logic:

### 3a. Keep Go on a serverless container (Cloud Run) — **recommended**

The Go/Fiber binary is containerized (see 00 §2.5: multi-stage distroless image) and deployed to **Cloud Run**. It connects to Supabase Postgres over `pgx`/`pgxpool`. The container scales to zero when idle and to N instances under load; minimum instances can be set to 1 to eliminate cold starts.

**What changes in the app (beyond 00 §2):**
- `DATABASE_URL` env var → Supabase connection string (direct or connection pooler on port 5432/6543).
- Auth middleware validates Supabase-issued JWTs (RS256); the `SUPABASE_JWT_SECRET` or JWKS URL is injected at deploy time.
- `CORS_ALLOWED_ORIGINS` explicitly lists the RN app's domain.
- Health check endpoints (`/healthz`, `/readyz`) required by Cloud Run's container health checks.
- No cold-start concerns for the data file: the JSON-to-seed migration runs once in CI; startup only opens a pool.

**Why keep Go:** the team already has it; it is type-safe, fast, and easily testable. The logic is thin today but will grow (meal logs, search, nutrition aggregations). Go is a natural fit there. Rewriting to TS for the sake of the BaaS layer is unnecessary scope expansion at this stage.

### 3b. Push logic into BaaS functions (Supabase Edge Functions / Firebase Cloud Functions)

Replace the Go/Fiber handlers with Deno/TS (Supabase) or Node/TS (Firebase) functions. This eliminates the container entirely and embraces the platform fully.

**Tradeoffs:** faster to reach zero-ops; harder to test locally (Deno runtime quirks, Firebase emulator complexity); partial rewrite cost; loses Go type safety; TS serverless functions have per-invocation cold starts and 150 ms CPU limits (Supabase Edge) that become visible for anything non-trivial. Recommended only if the team has no Go expertise.

### 3c. Serve directly from PostgREST / Firebase SDK (read-only routes)

Supabase exposes an auto-generated REST API (PostgREST) on every table. The RN client can call `GET /rest/v1/recipes` with the anon key directly — no custom backend hop. RLS policies enforce what the anon role can read.

**Tradeoffs:** appropriate for a pure-read MVP with no custom logic; breaks down as soon as you need search, filtering by multiple nutrition constraints, aggregations, or any write logic. Not a long-term architecture — but valid for the very first shipped version to prove the product while the Go layer is built out behind it.

**Verdict:** Start with 3c for the recipes listing (PostgREST anon read) while deploying 3a (Cloud Run) for anything requiring custom logic. Migrate all reads through 3a once the app matures.

---

## 4. Data layer

### Supabase Postgres

```sql
-- Core schema (migration 001)
CREATE TABLE recipes (
  id          SERIAL PRIMARY KEY,
  title       TEXT NOT NULL,
  image       TEXT,
  prep_time   INT NOT NULL
);

CREATE TABLE ingredients (
  id        SERIAL PRIMARY KEY,
  recipe_id INT REFERENCES recipes(id) ON DELETE CASCADE,
  name      TEXT NOT NULL,
  weight    INT,
  unit      TEXT
);

-- Seed from recipes.json (migration 002) — generated from the JSON file
-- The UnmarshalJSON normalization (see models/recipe.go) runs once at seed time;
-- the prod table always stores structured ingredients.
```

**RLS example (anon read on recipes):**
```sql
ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read" ON recipes FOR SELECT USING (true);
-- Future: user-owned meal_logs only visible to owner
CREATE POLICY "Owner read" ON meal_logs FOR SELECT
  USING (auth.uid() = user_id);
```

**Migrations:** `golang-migrate` (up/down SQL files in `backend/migrations/`), run in CI before deploy.

**PITR:** available on Supabase Pro ($25/mo+). Free tier has daily backups only.

### Firestore (Firebase path)

Recipes map naturally to a `recipes` collection with sub-collection `ingredients`. However, Firestore's document model makes multi-field filtered queries (e.g., "recipes under 30 min with chicken") require composite indexes or denormalization. For a nutrition app this matters early; Postgres is a better fit. **Cloud SQL Postgres on Firebase** is available and preferred over Firestore for this data shape.

---

## 5. Networking & traffic

| Concern | Supabase | Firebase/GCP |
|---------|----------|-------------|
| TLS | Automatic (Let's Encrypt via Supabase edge / Cloud Run ingress) | Automatic (GCP managed cert) |
| CDN | Supabase CDN for Storage; no API-level CDN by default | Firebase Hosting CDN (static); Cloud Armor for Cloud Run |
| Edge regions | ~12 regions (US, EU, APAC); choose at project creation | GCP global (~40 regions) |
| Custom domain | Yes (both) | Yes |
| VPC / private DB | Supabase: direct connection + connection pooler (PgBouncer); no private VPC on Free | Cloud SQL: VPC peering or Cloud SQL Proxy |
| Rate limiting | Supabase has project-level API rate limits; Go/Fiber `limiter` adds per-route control | Cloud Armor or API Gateway + Fiber middleware |

---

## 6. Deployment & CI/CD

### Pipeline (GitHub Actions — Supabase + Cloud Run)

```yaml
# Outline — not exhaustive
on: [push to main]
jobs:
  test:
    - go test ./...
    - go vet ./...
    - testcontainers-go integration tests (Postgres)

  migrate:
    needs: test
    - supabase db push --db-url $SUPABASE_DB_URL
      # or: migrate -path ./migrations -database $DATABASE_URL up

  build-push:
    needs: migrate
    - docker build --target prod -t gcr.io/$PROJECT/drfit-api:$SHA .
    - docker push gcr.io/$PROJECT/drfit-api:$SHA

  deploy:
    needs: build-push
    - gcloud run deploy drfit-api \
        --image gcr.io/$PROJECT/drfit-api:$SHA \
        --region us-central1 \
        --set-env-vars DATABASE_URL=$$DATABASE_URL \
        --min-instances 1 \
        --max-instances 10
```

**Secrets:** stored in GCP Secret Manager (not in env files); mounted into Cloud Run at deploy time.

**Rollback:** Cloud Run keeps prior revisions; `gcloud run services update-traffic` to shift back instantly.

---

## 7. Scaling & availability

| Aspect | Detail |
|--------|--------|
| Compute scale | Cloud Run scales instances 0→N on request concurrency; `--min-instances 1` eliminates cold starts for the primary region |
| DB connections | Supabase PgBouncer (transaction mode) handles the pool; keep `pgxpool` max-connections low (~5–10 per instance) |
| Supabase Postgres scale | Vertical (Free: 0.5 GB; Pro: 8 GB; Team/Enterprise: larger). Read replicas on Team+ plan |
| Availability | Cloud Run SLA 99.95%; Supabase Postgres ~99.9% on Pro; no multi-region by default |
| Burst traffic | Cloud Run handles burst horizontally; set `--concurrency` and `--max-instances` to cap DB fan-out |

**Ceiling:** suitable for tens of thousands of DAU. Beyond ~100K DAU the Supabase Postgres tier (vertical) and single-region Cloud Run become the bottleneck — at that point evaluate Scenario 03.

---

## 8. Security

| Area | Implementation |
|------|---------------|
| AuthN | Supabase Auth issues RS256 JWTs. Go middleware validates against JWKS URL (`SUPABASE_JWT_JWKS_URL`). See 00 §2.3. |
| RLS | Row-Level Security on all user-owned tables. Anon role can only SELECT from `recipes`. |
| Secrets | `DATABASE_URL`, `SUPABASE_JWT_SECRET` in GCP Secret Manager; never in image or env files. |
| CORS | `CORS_ALLOWED_ORIGINS=https://app.drfit.com` (see 00 §2.3). |
| TLS | Enforced end-to-end: Cloud Run ingress + Supabase connection string requires SSL. |
| Anon key exposure | Supabase anon key is safe to ship in the RN client — it is not a secret; RLS is the security boundary. |
| Service role key | Never shipped to the client; only used server-side (Cloud Run) for admin operations. |
| Rate limiting | Fiber `limiter` middleware + Supabase project-level request limits. |

---

## 9. Observability

### Platform-native

| Signal | Supabase | Cloud Run (GCP) |
|--------|----------|-----------------|
| Logs | Postgres logs in Supabase dashboard | Cloud Logging (structured JSON from Go `slog`) |
| Metrics | DB size, connections, query performance in dashboard | Cloud Monitoring: request count, latency, instance count |
| Traces | None natively | Cloud Trace (OpenTelemetry export) |
| Alerting | Email alerts on disk/CPU | Cloud Monitoring alert policies |

### Gaps & recommendations

- **No distributed tracing** out of the box on Supabase. Add OpenTelemetry in the Go service (see 00 §2.4); export to Cloud Trace or Grafana Tempo.
- **Supabase dashboard** is good for DB-level insight but not for application-level RED metrics. Export Go Prometheus metrics (`/metrics`) and scrape with Grafana Cloud or Cloud Monitoring.
- **Structured request logs** (zerolog/slog with request IDs) land in Cloud Logging automatically when running on Cloud Run.

---

## 10. Cost (approximate, 2026)

| Traffic level | Supabase | Cloud Run | Total est. |
|---------------|----------|-----------|------------|
| **Dev / MVP** (< 50K req/mo) | Free tier (500 MB DB, 5 GB storage, 2 GB egress) | Free tier (2M req/mo, 180K vCPU-sec) | **~$0** |
| **Early prod** (~500K req/mo, 10 GB DB) | Pro: ~$25/mo | ~$5–15/mo (light traffic, min-instances 1 ~$15/mo) | **~$40–55/mo** |
| **Growth** (~5M req/mo, 50 GB DB) | Pro + add-ons: ~$50–100/mo | ~$50–150/mo | **~$100–250/mo** |
| **Scale** (~50M req/mo) | Team plan: $599/mo+; or consider Scenario 03 | ~$300–600/mo | **~$900–1200/mo** |

**Egress risk:** Supabase Free tier is generous on egress (2 GB/mo); beyond that, charges apply. Large recipe images served via Supabase Storage (not the API) are cheaper — serve images from Storage CDN, not from the Go API. Firebase pricing is similar but per-read/write costs on Firestore can spike unexpectedly for high-read patterns; Cloud SQL + Cloud Run is more predictable.

---

## 11. Pros / cons / tradeoffs

### Supabase (with Cloud Run Go)

| Pros | Cons |
|------|------|
| Postgres (familiar; full SQL, joins, indexes) | Vendor lock-in on auth/storage APIs |
| Built-in auth with RN SDK | Vertical scaling only (no read replicas on Free/Pro) |
| PostgREST auto-REST for fast prototyping | Single-region by default |
| Go code unchanged beyond DB wiring | Supabase dashboard UX still maturing |
| Edge Functions available for background tasks | PITR only on Pro+ |
| Fast to ship (days) | Per-egress costs at scale |

### Firebase (with Cloud Run Go + Cloud SQL)

| Pros | Cons |
|------|------|
| GCP-native; seamless Cloud Run integration | Cloud SQL baseline cost (~$10–25/mo even idle) |
| Mature Firebase Auth RN SDK | More moving parts than Supabase |
| Full GCP ecosystem (Pub/Sub, BQ, etc.) | Firestore is wrong model for this data; Cloud SQL adds ops |
| Global CDN via Firebase Hosting | No integrated PostgREST equivalent |

---

## 12. Migration path from today + effort

| Step | Task | Effort | Owner |
|------|------|--------|-------|
| 1 | Apply 00 §2 baseline (config, Postgres repo, migrations, middleware) | M (3–5 days) | Backend |
| 2 | Create Supabase project, provision DB, run seed migration | S (2–4 hrs) | Backend |
| 3 | Wire `DATABASE_URL` into Go app; replace in-memory slice with `pgx` repo | S–M (1–2 days, mostly baseline overlap) | Backend |
| 4 | Set up Supabase Auth; add JWT-validation middleware to Go | S (4–8 hrs) | Backend |
| 5 | Multi-stage Dockerfile + Cloud Run deployment; wire GCP Secret Manager | S (4–8 hrs) | Backend/Infra |
| 6 | GitHub Actions CI/CD pipeline (test → migrate → build → deploy) | S–M (1–2 days) | Backend/Infra |
| 7 | Update RN client to use Supabase Auth SDK | S (4–8 hrs) | Frontend |
| **Total** | | **~1–2 weeks** | |

The largest chunk is step 1 (the app-level baseline). Steps 2–7 are platform-specific and straightforward.

---

## 13. Supabase vs Firebase recommendation

| Dimension | Supabase | Firebase (Cloud SQL path) |
|-----------|----------|--------------------------|
| **DB model fit** | Postgres — ideal for recipes + nutrition data | Cloud SQL Postgres — same, but more ops |
| **Auth + RN SDK** | Excellent | Excellent (more mature) |
| **Integrated REST** | Yes (PostgREST) | No (must write all routes) |
| **Cold start / latency** | Cloud Run: ~200–800 ms cold (Go binary is fast to init) | Same |
| **Ops complexity** | Low — one integrated dashboard | Medium — GCP console + Firebase console |
| **Cost at MVP** | Free → $25/mo | ~$10–25/mo (Cloud SQL always-on) |
| **Vendor lock-in** | High (Supabase-specific APIs) | High (Firebase) + GCP |
| **Escape hatch** | Postgres data is portable; Go app is portable | Cloud SQL is portable; Firebase Auth is not |
| **Recommendation** | **Preferred** | Use if team is already GCP-native |

**Bottom line: use Supabase + Cloud Run (Option A, §3a).** Supabase's PostgREST gives a free read-path bypass for the recipes listing during early development; the Go/Fiber service is preserved for future custom logic; Postgres is the right data model; and the platform covers auth, storage, and DB in one place. Firebase is a solid alternative only if the team is already deeply GCP/Firebase — the added ops overhead of Cloud SQL without an integrated REST layer makes it a harder starting point for a small team validating a product.
