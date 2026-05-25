# Scenario 02 — Self-Managed Containers: Go + Postgres + Load Balancer

> Part of the production-readiness series. **Read `00-overview-and-readiness.md` first** —
> this file assumes the app-level baseline in §2 of that document and covers only what is
> specific to this deployment model.
>
> Last updated: 2026-05-25 · Status: proposal (nothing implemented)

---

## 1. TL;DR & When to Choose This

**One sentence:** run the Go/Fiber API and Postgres inside Docker Compose on a single VPS,
fronted by Caddy as a reverse proxy with automatic TLS.

**Choose this when:**
- You want full data control and predictable monthly cost (~$20–50).
- A single region is acceptable (EU or US data residency fully under your control).
- You can tolerate a brief maintenance window for host-level updates (no multi-AZ).
- The team can own one VM: patching, backups, monitoring.
- You're starting self-managed and may graduate to scenario 03 later.

**Do not choose this when:** you have >3 app replicas across VMs, strict 99.9%+ uptime SLOs,
multi-region requirements, or the team lacks ops bandwidth — pick 03 instead.

---

## 2. Architecture Diagram & Components

```
                         Internet
                            │
                   ┌────────▼────────┐
                   │   Caddy :443    │  TLS termination (Let's Encrypt auto)
                   │  (reverse proxy)│  rate limiting, compression
                   └────────┬────────┘
                            │  HTTP/1.1  (Docker bridge: caddy_net)
              ┌─────────────┼─────────────┐
              ▼             ▼             ▼
        ┌──────────┐  ┌──────────┐  ┌──────────┐
        │ api-1    │  │ api-2    │  │ api-3    │  go-fiber replicas
        │ :8080    │  │ :8080    │  │ :8080    │  (optional; 1 is fine to start)
        └────┬─────┘  └────┬─────┘  └────┬─────┘
             └─────────────┼─────────────┘
                           │  (app_net — private, no public port)
                    ┌──────▼──────┐
                    │  Redis :6379│  rate-limit store, future cache/sessions
                    └─────────────┘
                    ┌──────▼──────┐
                    │ Postgres:5432│  named volume, no public port
                    └─────────────┘
                           │
                    ┌──────▼──────┐
                    │  pg_dump    │  cron job → object storage (Hetzner S3 / B2)
                    └─────────────┘

Host: Hetzner CX21 (2 vCPU / 4 GB RAM / 40 GB SSD)  ~€5–7/mo
```

**Components:**
| Service | Image | Role |
|---------|-------|------|
| `caddy` | `caddy:2-alpine` | Reverse proxy, TLS, load balance across app replicas |
| `api` | custom multi-stage | Go/Fiber app (1–3 replicas) |
| `postgres` | `postgres:16-alpine` | Primary data store |
| `redis` | `redis:7-alpine` | Rate-limit counter store; optional session/cache |
| `backup` | `postgres:16-alpine` | Sidecar running pg_dump cron |

---

## 3. How the Go/Fiber App Fits

**Dockerfile** (multi-stage; see baseline §2.5 for rationale):

```dockerfile
# --- build stage ---
FROM golang:1.21-alpine AS builder
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /api ./main.go

# --- runtime stage ---
FROM gcr.io/distroless/static-debian12
COPY --from=builder /api /api
USER nonroot:nonroot
EXPOSE 8080
ENTRYPOINT ["/api"]
```

Produces a ~12–18 MB static binary, runs as non-root, no shell attack surface.

**App requirements before this topology works** (from baseline §2):
- `DATABASE_URL` env var consumed by `pgxpool.Connect` — hardcoded `data/recipes.json`
  path replaced by a Postgres repository (§2.2).
- `GET /healthz` liveness + `GET /readyz` DB-check readiness (§2.4) — Caddy uses these.
- Graceful SIGTERM shutdown (`app.ShutdownWithContext`); Docker stops send SIGTERM first.
- Structured JSON logs to stdout — Docker captures them; Loki scrapes from Docker socket.

---

## 4. Data Layer — Self-Managed Postgres

### Volume & configuration
```yaml
# docker-compose.yml excerpt
postgres:
  image: postgres:16-alpine
  environment:
    POSTGRES_DB: drfit
    POSTGRES_USER: drfit
    POSTGRES_PASSWORD_FILE: /run/secrets/pg_password
  volumes:
    - pg_data:/var/lib/postgresql/data
    - ./postgres/postgresql.conf:/etc/postgresql/postgresql.conf
  networks: [app_net]
  secrets: [pg_password]
```

Password via Docker secrets (file on host, mounted read-only — not an env var).

**Minimal tuning** for a 4 GB VM (append to `postgresql.conf`):
```
shared_buffers = 512MB
work_mem = 4MB
max_connections = 50        # pgxpool default pool size × replicas
wal_level = replica         # required for PITR
archive_mode = on
archive_command = 'cp %p /wal_archive/%f'
```

### Connection pooling
`pgxpool` in the app (set `MaxConns` to ~10 per replica, `MinConns` to 2). With 3 replicas
that's 30 total connections — well within `max_connections = 50`. Add PgBouncer as a
sidecar if replicas grow beyond 5 or you see connection exhaustion.

### Migrations
`golang-migrate` CLI runs at container start (or as a one-shot init container):
```yaml
api:
  command: sh -c "/migrate -path /migrations -database $$DATABASE_URL up && /api"
```
The `recipes.json` content becomes a seed migration (`000002_seed_recipes.sql`) per
baseline §2.2. The `UnmarshalJSON` ingredient-normalization logic moves into a one-time
data-cleanup migration that inserts structured rows.

### Backups & PITR

**Scheduled pg_dump** (simple, tested, recoverable to a point in time of each dump):
```yaml
backup:
  image: postgres:16-alpine
  environment:
    PGPASSWORD_FILE: /run/secrets/pg_password
  volumes:
    - ./scripts/backup.sh:/backup.sh
  entrypoint: crond -f
```

`backup.sh` example:
```bash
#!/bin/sh
pg_dump -h postgres -U drfit drfit | gzip \
  | rclone rcat hetzner-s3:drfit-backups/$(date +%F-%H%M).sql.gz
```
Run daily (full) + every 6 hours (incremental via WAL archiving to the same bucket).
Retention: 30 days. Test restores monthly.

**PITR** (point-in-time recovery) — enabled by `wal_level = replica` + `archive_command`
above. WAL segments land in `/wal_archive` (bind-mount to object storage via `rclone` or
an NFS volume). Recovery: restore a base dump, replay WAL to any timestamp. For this
scenario, WAL archiving to Hetzner Object Storage is ~€0.01/GB — negligible.

**Managed snapshot alternative:** Hetzner and DigitalOcean both offer host-level volume
snapshots (block device). Schedule daily via their APIs. Simpler, but coarser granularity
than WAL-based PITR.

---

## 5. Networking & Traffic

### Reverse proxy / LB choice

| Tool | Auto TLS | Config style | LB built-in | Verdict |
|------|----------|-------------|-------------|---------|
| **Caddy 2** | Yes (Let's Encrypt / ZeroSSL, auto-renew) | Caddyfile — concise | Yes (round-robin; health checks) | **Recommended** |
| Nginx | No (certbot cron required) | Verbose; separate reload on cert renewal | Yes | Good but more moving parts |
| Traefik v3 | Yes | Docker labels / YAML | Yes (weighted, sticky) | Great for multi-service; heavier for one app |

**Recommendation: Caddy.** Auto TLS with zero certbot cronjobs, native upstream health
checks, idiomatic Caddyfile, very small Alpine image. Traefik is worth considering only
if you add more services later.

**Caddyfile:**
```caddyfile
api.drfit.app {
    reverse_proxy api-1:8080 api-2:8080 api-3:8080 {
        health_uri     /healthz
        health_interval 10s
        lb_policy      round_robin
    }
    encode zstd gzip
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains"
        X-Content-Type-Options nosniff
        X-Frame-Options DENY
    }
    log {
        output stdout
        format json
    }
}
```

### DNS
Point `api.drfit.app` A record to the VM public IP. TTL 300 for initial deploys; raise to
3600 once stable. No CDN needed for an API; add Cloudflare proxy later for WAF/DDoS.

### Health checks
- `/healthz` — Fiber returns 200 immediately (liveness). Caddy and Docker `HEALTHCHECK`
  both probe this.
- `/readyz` — checks `pgxpool.Ping()`. Caddy removes the upstream from rotation on
  failure; rolling restarts only cut over after readyz passes.

---

## 6. Deployment & CI/CD

### docker-compose.yml sketch

```yaml
version: "3.9"
services:
  caddy:
    image: caddy:2-alpine
    ports: ["80:80", "443:443"]
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - caddy_data:/data
    networks: [caddy_net, app_net]
    depends_on: [api]

  api:
    image: ghcr.io/your-org/drfit-api:${IMAGE_TAG}
    deploy:
      replicas: 2          # scale to 3 under load
    environment:
      DATABASE_URL: postgres://drfit:${PG_PASSWORD}@postgres:5432/drfit
      REDIS_URL: redis://redis:6379
      PORT: "8080"
    networks: [app_net]
    depends_on:
      postgres: { condition: service_healthy }
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:8080/healthz"]
      interval: 10s
      retries: 3

  postgres:
    image: postgres:16-alpine
    volumes: [pg_data:/var/lib/postgresql/data]
    environment:
      POSTGRES_DB: drfit
      POSTGRES_USER: drfit
      POSTGRES_PASSWORD: ${PG_PASSWORD}
    networks: [app_net]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U drfit"]
      interval: 10s

  redis:
    image: redis:7-alpine
    command: redis-server --save "" --appendonly no
    networks: [app_net]

volumes:
  pg_data:
  caddy_data:

networks:
  caddy_net:
  app_net:
    internal: true          # Postgres and Redis unreachable from outside Docker
```

### GitHub Actions pipeline

```yaml
# .github/workflows/deploy.yml
on:
  push:
    branches: [main]

jobs:
  build-push-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run tests
        run: go test ./...
        working-directory: backend
      - name: Build & push image
        run: |
          docker build -t ghcr.io/${{ github.repository }}/api:${{ github.sha }} ./backend
          docker push ghcr.io/${{ github.repository }}/api:${{ github.sha }}
      - name: Deploy via SSH
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.VM_HOST }}
          username: deploy
          key: ${{ secrets.VM_SSH_KEY }}
          script: |
            export IMAGE_TAG=${{ github.sha }}
            export PG_PASSWORD=${{ secrets.PG_PASSWORD }}
            cd /srv/drfit
            docker compose pull api
            docker compose up -d --no-deps --scale api=2 api
```

### Zero-downtime approach
Caddy's health-check removes an instance from rotation before Docker stops it. The
deploy step uses `--no-deps` to restart only the `api` service, keeping Caddy and
Postgres running. With 2+ replicas, rolling restart (one at a time) gives effectively
zero downtime. Single replica = ~2–5 s gap; add a brief `sleep 5` before switching if
needed.

---

## 7. Scaling & Availability

### Vertical first
Hetzner CX21 (2 vCPU / 4 GB) handles hundreds of concurrent requests for this read-heavy
API. Resize to CX31 (4 vCPU / 8 GB, ~€14/mo) before reaching CPU/memory saturation.
Vertical resize = ~1 min downtime on Hetzner (snapshot → resize → boot).

### Horizontal replicas (same VM)
`docker compose up -d --scale api=3` gives 3 app replicas behind Caddy with no Postgres
changes. Useful for CPU parallelism (Go is single-binary, multi-goroutine — 2–3 replicas
on a 4-core host is the practical ceiling before Postgres becomes the bottleneck).

### Honest SPOF assessment
| Component | SPOF? | Mitigation within this model |
|-----------|-------|------------------------------|
| VM host | Yes — hardware failure, host reboot | Hetzner/DO offer hourly snapshots; recovery ~5 min |
| Postgres | Yes — no standby | WAL-archive backups; acceptable for MVP; add replica for reads |
| Caddy | Restarts in ~1 s; not a meaningful SPOF | — |

**This model has a single point of failure at the VM level.** For the dr-fit scale
(thousands of users, fitness app), this is acceptable during early growth. A 99.5% uptime
SLO is achievable; 99.9%+ is not without a standby VM.

### Graduation triggers → Scenario 03
- >3 app replicas needed (networking across VMs is unergonomic with Compose).
- Postgres write latency > 20 ms p99, or you want a read replica.
- You need zero-downtime host patching.
- Compliance requires multi-AZ or dedicated networking.
- Team grows and IaC reproducibility matters more than a single `docker-compose.yml`.

---

## 8. Security

**Host firewall (ufw):**
```bash
ufw default deny incoming
ufw allow 22/tcp    # SSH — consider restricting to CI runner IP
ufw allow 80/tcp    # HTTP → Caddy redirects to HTTPS
ufw allow 443/tcp   # HTTPS
ufw enable
```

**Private Docker networks:** `app_net` is marked `internal: true` — Postgres and Redis
have no public port. Only Caddy bridges `caddy_net` (public-facing) and `app_net`.

**Secrets:** use Docker secrets (mounted files) or inject at deploy time from GitHub
Actions secrets → environment variables. Never commit `.env` files with real credentials.
Rotate `PG_PASSWORD` via `docker secret` update + rolling restart.

**Rate limiting:** Fiber `limiter` middleware backed by Redis (shared across replicas).
Caddy's `rate_limit` module (community) or a `limit_req` equivalent for coarse protection
at the edge.

**fail2ban:** install on the host to block SSH brute-force. For API-level abuse, prefer
Fiber rate limiting + optional Cloudflare proxy (free tier absorbs volumetric attacks).

**Least-privilege DB user:** the app user has `SELECT, INSERT, UPDATE, DELETE` on app
tables only — no `CREATE`, no `SUPERUSER`. Migrations run as a separate user with DDL
rights, only during CI/CD.

**Image scanning:** add `docker scout` or `trivy` step to the CI pipeline — catches CVEs
in base images before they reach prod.

---

## 9. Observability

### Option A — Self-hosted (full control, ~0 cost)
- **Prometheus** scrapes `/metrics` from each `api` replica (Fiber Prometheus middleware).
- **Grafana** dashboards: RED metrics (rate/errors/latency), Postgres connections, system.
- **Loki** + Promtail scrape Docker container logs via the Docker socket.
- All three run as additional Compose services (~300 MB RAM total on a 4 GB host).
- Add **Alertmanager** for PagerDuty/Slack alerts on error-rate spikes or Postgres lag.

```yaml
# minimal addition to docker-compose.yml
  prometheus:
    image: prom/prometheus:v2.51.0
    volumes: [./prometheus.yml:/etc/prometheus/prometheus.yml]
    networks: [app_net]
  grafana:
    image: grafana/grafana:10.4.0
    ports: ["3000:3000"]    # restrict to VPN/SSH tunnel in prod
    networks: [app_net]
  loki:
    image: grafana/loki:3.0.0
    networks: [app_net]
```

### Option B — Lightweight SaaS (recommended for solo/small teams)
**Grafana Cloud free tier** (10 GB logs, 10K metrics series/month) + ship logs via
`promtail` and metrics via `prometheus remote_write`. Zero self-hosting overhead; free for
this scale. Upgrade to paid (~$0/month at low volume, ~$8/month at moderate) only when
you hit limits.

---

## 10. Cost

All prices approximate, as of mid-2025. Actual bills vary.

| Item | Provider | Monthly |
|------|----------|---------|
| VM: Hetzner CX21 (2 vCPU / 4 GB) | Hetzner Cloud EU | ~€4–6 |
| Snapshots (3 per day × 30 days) | Hetzner | ~€1–2 |
| Object storage (WAL + pg_dump, ~5 GB) | Hetzner Object Storage | ~€0.25 |
| Container registry | GitHub Packages (free tier) | €0 |
| Monitoring (Grafana Cloud free) | Grafana | €0 |
| DNS | Cloudflare free | €0 |
| **Total** | | **~€6–10/mo** |

Resize to CX31 (4 vCPU / 8 GB) adds ~€8/mo. DigitalOcean / AWS Lightsail equivalents
run $12–24/mo for comparable specs. This is the cheapest production-grade option in this
set; scenario 01 (BaaS) is free-to-start but has per-call costs at scale.

---

## 11. Pros / Cons / Tradeoffs

| | |
|---|---|
| **Pros** | Lowest cost by far; full data sovereignty; no vendor lock-in; simple mental model (one `docker-compose.yml`); Caddy's auto TLS eliminates certbot ops tax; easy to snapshot and restore the entire VM |
| **Cons** | Single VM = single point of failure; operator must own patching, backups, monitoring; scaling beyond one VM requires meaningful re-architecture; no autoscaling; Postgres major version upgrades require manual planning |
| **Tradeoffs** | Simplicity vs. resilience — this is the right tradeoff for an early-stage product with budget constraints; total control vs. ops burden — acceptable for a 1–3 person team; predictable cost vs. elasticity — fine for a fitness app with relatively flat traffic patterns |

---

## 12. Migration Path From Today + Rough Effort

### Starting point
Today the app runs `go run main.go`, reads `data/recipes.json` into memory, has no
database, no container, no CI/CD, permissive CORS, hardcoded paths.

### Step-by-step path

| Step | What | Effort |
|------|------|--------|
| 1 | Implement baseline §2 (env config, pgxpool repo, migrations, /healthz, /readyz, graceful shutdown, structured logging, CORS allowlist) | **L — 3–5 days** |
| 2 | Write multi-stage Dockerfile; verify `docker build` + `docker run` locally | **S — 2–4 hrs** |
| 3 | Write `docker-compose.yml` with Caddy + api + Postgres + Redis; test locally with `docker compose up` | **S — 4–6 hrs** |
| 4 | Provision Hetzner CX21; configure ufw; install Docker + Compose plugin; set up deploy user + SSH key | **S — 2–3 hrs** |
| 5 | Push image to GitHub Container Registry; write GitHub Actions pipeline | **S — 3–4 hrs** |
| 6 | Configure Caddyfile + DNS; verify TLS end-to-end | **S — 1–2 hrs** |
| 7 | Set up pg_dump cron → Hetzner Object Storage; verify restore | **S — 2–3 hrs** |
| 8 | Add Prometheus + Grafana Cloud; wire alerting | **S–M — 4–8 hrs** |

**Total elapsed:** ~1–2 weeks for a focused developer (most time in step 1 — the app
baseline, not the infra). Steps 2–8 are largely configuration work.

### Graduation path to Scenario 03
When triggers in §7 are met: replace the VM with a managed Kubernetes service (GKE
Autopilot, EKS, Fly.io Machines) + managed Postgres (Cloud SQL, RDS, Neon). The
Dockerfile is unchanged; `docker-compose.yml` becomes Kubernetes manifests or Helm charts.
IaC (Terraform) reproducibly manages the new environment. Effort: **M–L — 1–2 weeks**
for the infra migration, near-zero for app changes.
