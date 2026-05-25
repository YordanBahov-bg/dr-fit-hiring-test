# Backend Production-Readiness — Overview & Baseline

> Anchor document for a set of solution-architecture proposals. Read this first.
> It defines (a) where the backend is today, (b) the **app-level readiness baseline**
> that applies regardless of where it runs, and (c) a comparison of the deployment
> scenarios, each detailed in its own file.
>
> Last updated: 2026-05-25 · Status: proposal (nothing implemented)

## Documents in this set
| File | Scenario | One-liner |
|------|----------|-----------|
| `00-overview-and-readiness.md` | — | This file: baseline + comparison + index. |
| `01-serverless-supabase-firebase.md` | **Serverless / BaaS** | Supabase (or Firebase) for DB/Auth/Storage + serverless functions. Lowest ops, fastest to ship. |
| `02-docker-postgres-loadbalancer.md` | **Self-managed containers** | Go + Postgres in Docker behind a reverse-proxy/LB on a VM/VPS. Full control, moderate ops. |
| `03-cloud-native-regional.md` | **Cloud-native, regional, scaled** | Managed Postgres + container orchestration + ALB + autoscaling + IaC in a chosen region/multi-AZ. Highest scale & sophistication. |

---

## 1. Where we are today

- **App:** a Go (Fiber v2) service exposing `GET /recipes` and `GET /recipes/:id`.
- **Data:** `backend/data/recipes.json` (10 records) loaded **once into a package-level slice** at startup. No database, no writes, no auth.
- **Ops:** none — `go run main.go` on `:8080`, permissive CORS (`cors.New()` defaults), no health checks, no logging beyond startup, no container, no CI/CD.

**Intended product (per README):** a fitness & nutrition app, **thousands of active users**, RN/Expo client, stated stack **"Go (Fiber + Postgres)"**. So Postgres is the intended store; the JSON file is a stand-in. Production will need real persistence, auth, write paths (meal logs, favorites, user data), and scale.

---

## 2. App-level production-readiness baseline (applies to ALL scenarios)

"Production-ready" is not just a deployment topology — the service itself needs the items below first. Each scenario doc assumes this baseline and only details the **infrastructure** differences.

### 2.1 Configuration & secrets
- **12-factor config via env**: `PORT`, `DATABASE_URL`, `CORS_ALLOWED_ORIGINS`, `LOG_LEVEL`, `ENV`. No literals (`:8080`, `data/recipes.json` are hardcoded today).
- **Secrets** never in env files in the repo — use the platform's secret manager (Supabase/Firebase config, AWS Secrets Manager / SSM, GCP Secret Manager, or Docker secrets).

### 2.2 Data layer (replace the in-memory slice)
- **Postgres** via `pgx`/`pgxpool` with a connection pool sized to the platform.
- **Repository interface** (`RecipeRepository{ FindAll(); FindByID() }`) so handlers don't touch a global and the store is swappable/testable.
- **Migrations**: `golang-migrate` or `goose`; the `recipes.json` content becomes a **seed migration**. The current `UnmarshalJSON` ingredient-normalization moves into a one-time data-cleanup migration (the prod table should store structured ingredients, not free text).
- **Schema**: `recipes`, `ingredients` (FK), later `users`, `meal_logs`, `favorites`. Indexes on lookup columns; `image` nullable.

### 2.3 HTTP hardening
- **Versioned API**: `/v1/recipes`.
- **Pagination** on list endpoints (`?limit&cursor`) — don't return unbounded arrays.
- **CORS allowlist** (specific origins), **security headers** (helmet-style), **rate limiting** (Fiber `limiter`), request size limits.
- **Consistent error envelope** (`{"error": {"code","message"}}`), **panic-recovery** middleware, no internal leakage.
- **AuthN/Z** when user data arrives: JWT (Supabase/Firebase issue these natively; otherwise an auth service or library). Middleware-guarded write routes.

### 2.4 Operability
- **Health/readiness**: `GET /healthz` (liveness) and `GET /readyz` (checks DB). Required by every orchestrator/LB below.
- **Graceful shutdown**: trap SIGTERM, stop accepting, drain in-flight, close the pool (`app.ShutdownWithContext`).
- **Structured logging**: `slog`/`zerolog` JSON logs + request-logging middleware with **request IDs**.
- **Metrics**: Prometheus `/metrics` (or platform-native); RED metrics (rate/errors/duration).
- **Tracing**: OpenTelemetry hooks (export target varies by scenario).

### 2.5 Packaging & delivery
- **Multi-stage Dockerfile** → `distroless`/`scratch`, **non-root**, ~15–25 MB static binary. (Even the serverless scenario benefits from a container target.)
- **CI/CD**: `go test ./...` (+ integration tests via **testcontainers-go** Postgres), `go vet`, build image, push to a registry, deploy. Gated on PRs.

### 2.6 Data safety
- **Backups + PITR** on Postgres (managed services give this; self-managed must configure it).
- **Migrations run in CI/CD**, never by hand in prod.

> Rough effort to reach this baseline (excluding deployment topology): **M–L** — most of it is the Postgres + repository + migrations + middleware work; the HTTP and ops middleware are largely off-the-shelf Fiber/Go libraries.

---

## 3. Scenario comparison (at a glance)

| Dimension | 01 Serverless/BaaS | 02 Docker + Postgres + LB | 03 Cloud-native regional |
|---|---|---|---|
| **Ops burden** | Lowest | Medium | Medium–High (tamed by IaC) |
| **Time to first prod** | Days | ~1–2 weeks | ~2–4 weeks |
| **Scale ceiling** | High (managed, auto) | Medium (vertical + a few nodes) | Very high (horizontal autoscale, multi-AZ) |
| **Control / flexibility** | Low (opinionated platform) | High | High |
| **Vendor lock-in** | High | Low | Medium |
| **Cost at low traffic** | ~Free → low | Low (one VM) | Higher (managed services baseline) |
| **Cost at high traffic** | Can spike (per-request) | Predictable | Predictable, elastic |
| **Regional control / data residency** | Limited (provider regions) | Full (you pick the host) | Full (pick region + multi-AZ) |
| **Best for** | MVP / small team / fast iteration | Cost-sensitive, full control, single region | Scale, reliability SLOs, compliance |

> These are starting positions, detailed and qualified in each scenario file. All three assume the §2 baseline.

## 4. Cross-cutting concerns (summarized; expanded per scenario)
- **Security:** TLS everywhere (terminate at LB/edge), secret manager, least-privilege DB user, private networking for the DB, WAF/rate limiting at the edge.
- **Observability:** logs + metrics + traces shipped to a backend (platform-native, or self-hosted Grafana/Loki/Tempo, or a SaaS like Datadog/Grafana Cloud).
- **CI/CD:** same pipeline shape everywhere; the deploy step differs (push-to-deploy vs `docker compose` vs `terraform apply` + rolling update).
- **Data migration off the JSON fixture:** seed migration + a backfill that parses the legacy free-text ingredients into structured rows (one-time).
- **Compliance/residency:** if EU users → choose an EU region (scenarios 02/03 give explicit control; 01 depends on provider region availability).

## 5. How to choose
- **Pick 01** to validate the product fastest with a tiny team and built-in auth/storage; accept lock-in.
- **Pick 02** when you want full control and predictable cost in one region, and can own a VM + backups.
- **Pick 03** when you have real scale/availability targets, multiple regions or strict SLOs, and want everything reproducible via IaC.

A common real path: **01 to launch → 03 when scale/compliance demands it**, or **02 → 03** if you start self-managed.
