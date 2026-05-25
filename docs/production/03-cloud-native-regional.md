# Cloud-Native, Regional, Horizontally-Scaled Deployment

> Scenario 03 of the production-readiness set. Read `00-overview-and-readiness.md` first —
> it defines the app-level baseline (§2) that this document presupposes. This file covers
> only the infrastructure specific to the cloud-native, multi-AZ, regionally-controlled option.
>
> Last updated: 2026-05-25 · Status: proposal (nothing implemented)
> Primary example: **AWS / eu-central-1 (Frankfurt)**. GCP equivalents in §13.

---

## 1. TL;DR & When to Choose This

**Choose this when** you have: real availability SLOs (e.g. 99.9 %+ uptime), EU data-residency requirements, >1 AZ failure tolerance, a need for reproducible infrastructure across staging/prod, or a growth trajectory that requires elastic horizontal scale beyond a single VM.

**In a sentence:** ECS Fargate tasks behind an ALB, Postgres on RDS Multi-AZ, all wired by Terraform, deployed rolling-green from CI — fully regional on day one, multi-region-capable later.

**Not for:** MVPs, teams of 1–2 shipping fast, or budgets where the ~$250 + /month floor for managed services is prohibitive. See scenario 01 or 02 instead.

---

## 2. Architecture Diagram & Components

```
                          ┌────────────────────────────────────────────────────────┐
                          │  AWS / eu-central-1                                    │
  Users                   │                                                        │
  (mobile / web)          │  ┌─────────────────────────────────────────────────┐  │
      │                   │  │  VPC  10.0.0.0/16                               │  │
      │  HTTPS            │  │                                                 │  │
      ▼                   │  │  ┌────────────────────────────────────────────┐ │  │
 ┌──────────┐             │  │  │  Public Subnets (AZ-a, AZ-b, AZ-c)        │ │  │
 │CloudFront│◄── ACM TLS  │  │  │  10.0.0.0/24  10.0.1.0/24  10.0.2.0/24   │ │  │
 │  (edge)  │             │  │  │                                            │ │  │
 └────┬─────┘             │  │  │  ┌────────────────────────────────────┐   │ │  │
      │ origin            │  │  │  │  Application Load Balancer (ALB)   │   │ │  │
      ▼                   │  │  │  │  HTTPS :443 → HTTP :8080           │   │ │  │
 ┌──────────┐             │  │  │  │  WAF (AWS WAF) attached            │   │ │  │
 │ Route 53 │             │  │  │  └──────────┬─────────────────────────┘   │ │  │
 └──────────┘             │  │  └─────────────│─────────────────────────────┘ │  │
                          │  │                │                                 │  │
                          │  │  ┌─────────────▼───────────────────────────────┐ │  │
                          │  │  │  Private App Subnets (AZ-a, AZ-b, AZ-c)    │ │  │
                          │  │  │  10.0.10.0/24  10.0.11.0/24  10.0.12.0/24  │ │  │
                          │  │  │                                             │ │  │
                          │  │  │  ┌──────────────┐   ┌──────────────┐       │ │  │
                          │  │  │  │ ECS Fargate  │   │ ECS Fargate  │  ...  │ │  │
                          │  │  │  │ Task (AZ-a)  │   │ Task (AZ-b)  │       │ │  │
                          │  │  │  │ go-fiber :8080│   │ go-fiber:8080│       │ │  │
                          │  │  │  └──────┬───────┘   └──────┬───────┘       │ │  │
                          │  │  │         │ pgxpool           │               │ │  │
                          │  │  └─────────│───────────────────│───────────────┘ │  │
                          │  │            │                   │                  │  │
                          │  │  ┌─────────▼───────────────────▼───────────────┐  │  │
                          │  │  │  Private DB Subnets (AZ-a, AZ-b)            │  │  │
                          │  │  │  10.0.20.0/24     10.0.21.0/24              │  │  │
                          │  │  │                                              │  │  │
                          │  │  │  ┌────────────────┐  ┌────────────────┐     │  │  │
                          │  │  │  │ RDS Postgres   │  │ RDS Standby    │     │  │  │
                          │  │  │  │ Primary (AZ-a) │◄►│ Replica (AZ-b)│     │  │  │
                          │  │  │  │ (Multi-AZ)     │  │ (sync standby) │     │  │  │
                          │  │  │  └────────────────┘  └────────────────┘     │  │  │
                          │  │  │         +  Read Replica(s) (AZ-b/c)         │  │  │
                          │  │  └──────────────────────────────────────────────┘  │  │
                          │  │                                                     │  │
                          │  │  NAT Gateways (one per AZ, in public subnets)       │  │
                          │  └─────────────────────────────────────────────────────┘  │
                          └────────────────────────────────────────────────────────────┘

  Supporting services (regional, outside the VPC diagram):
  • ECR — container image registry
  • Secrets Manager — DB credentials, API keys
  • ACM — TLS certificates (CloudFront + ALB)
  • CloudWatch Logs / Metrics / X-Ray — observability
  • S3 — ALB access logs, Terraform state (+ DynamoDB lock table)
```

### Key components

| Component | Service | Role |
|---|---|---|
| DNS | Route 53 | Latency/geo-routing, health checks, failover records |
| CDN / edge | CloudFront | TLS termination, cache static assets, DDoS absorption |
| WAF | AWS WAF v2 | IP rules, OWASP managed rule groups, rate limiting |
| Load balancer | ALB | Path routing, health checks, TLS offload to HTTP:8080 |
| Compute | ECS Fargate | Serverless container runtime — no EC2 to patch |
| Container registry | ECR | Private image store; lifecycle policies to prune old tags |
| Database | RDS Postgres (Multi-AZ) | Synchronous standby, automated failover <60 s |
| Read scaling | RDS Read Replica | Offload analytics / read-heavy endpoints |
| Connection pooling | PgBouncer (ECS sidecar) | Limits open connections to RDS |
| Secrets | Secrets Manager | DB password, JWT secret; auto-rotation |
| Config | SSM Parameter Store | Non-secret env config (LOG_LEVEL, CORS origins) |
| IaC | Terraform | All resources version-controlled, reproducible |
| Observability | CloudWatch + OTel | Logs, metrics, traces, dashboards, alarms |

---

## 3. How the Go/Fiber App Fits

The app as it stands today (§2 of `00-overview-and-readiness.md`) needs the full baseline before this topology is meaningful. Once that baseline is in place:

**Container image** — multi-stage build: `golang:1.21-alpine` build stage → `gcr.io/distroless/static` or `scratch` runtime image (~15 MB). Non-root user (`UID 65532`). Image tagged `git-{sha}` and pushed to ECR on every CI run.

**ECS task definition (sketch):**
```json
{
  "cpu": "256", "memory": "512",
  "image": "<account>.dkr.ecr.eu-central-1.amazonaws.com/drfit-recipes:<sha>",
  "portMappings": [{"containerPort": 8080}],
  "environment": [
    {"name": "PORT", "value": "8080"},
    {"name": "ENV",  "value": "production"}
  ],
  "secrets": [
    {"name": "DATABASE_URL", "valueFrom": "arn:aws:secretsmanager:..."},
    {"name": "CORS_ALLOWED_ORIGINS", "valueFrom": "arn:aws:ssm:..."}
  ],
  "healthCheck": {
    "command": ["CMD-SHELL", "wget -qO- http://localhost:8080/healthz || exit 1"],
    "interval": 15, "timeout": 5, "retries": 3, "startPeriod": 10
  },
  "logConfiguration": {
    "logDriver": "awslogs",
    "options": {"awslogs-group": "/ecs/drfit-recipes", "awslogs-region": "eu-central-1"}
  }
}
```

**ALB target group health check:** `GET /readyz`, expects HTTP 200; unhealthy threshold 2. The `/readyz` endpoint (baseline §2.4) checks DB connectivity and fails fast if Postgres is unreachable — so the LB never sends traffic to a task with a broken DB connection.

**Graceful shutdown:** ECS sends `SIGTERM` on task stop; `app.ShutdownWithContext(30s)` drains in-flight requests before the task exits (baseline §2.4).

---

## 4. Data Layer

### RDS Postgres, Multi-AZ

- **Engine:** PostgreSQL 16 on `db.t4g.medium` (staging) / `db.r8g.large` (prod).
- **Multi-AZ:** synchronous replication to a standby in a second AZ; automated failover <60 s with no connection-string change (CNAME flips). Standby does not serve reads.
- **Read replicas:** 1–2 async read replicas in AZ-b/c. Route read-heavy queries (recipe search, analytics) through a replica endpoint. The `RecipeRepository` interface (baseline §2.2) accepts two `pgxpool` pools: `primary` for writes, `replica` for reads.
- **Storage:** `gp3`, 100 GB with autoscaling enabled. Enable Performance Insights (free tier: 7 days retention).

### Connection pooling — PgBouncer

Fargate tasks cannot hold large numbers of idle Postgres connections efficiently. Run a **PgBouncer sidecar** (or a dedicated ECS service) in transaction-pooling mode. Upstream: task's `pgxpool` connects to PgBouncer (`localhost:5432`); downstream: PgBouncer → RDS with a pool of 20–40 server connections. Limits DB connection exhaustion under burst scale.

Alternative: RDS Proxy (AWS-managed pooler with IAM auth) — simpler ops, ~$0.015/h extra per endpoint.

### Migrations

- Tool: `golang-migrate` or `goose`; migration files in `backend/db/migrations/`.
- **Pre-deploy step in CI:** `migrate -database $DATABASE_URL up` runs as a one-off ECS task (or CodeBuild step) before the rolling update begins. If the migration fails, CI aborts; the old app version keeps running.
- Seed migration: the `recipes.json` content is loaded as a data migration; the `UnmarshalJSON` ingredient-normalization becomes a one-time SQL cleanup script.
- Lock strategy: `golang-migrate` uses an advisory lock; safe for concurrent CI runs.

### Backups & PITR

- Automated snapshots: 7 days (staging), 35 days (prod).
- **Point-in-time recovery (PITR):** enabled; WAL archived to S3 continuously. RTO <15 min, RPO ~5 min.
- Manual snapshot before every major migration.

---

## 5. Networking & Traffic

### VPC layout (eu-central-1, 3 AZs)

| Subnet tier | CIDR (example) | What lives here |
|---|---|---|
| Public (3×/24) | 10.0.0–2.0/24 | ALB, NAT Gateways, Bastion (optional) |
| Private app (3×/24) | 10.0.10–12.0/24 | ECS Fargate tasks |
| Private DB (2×/24) | 10.0.20–21.0/24 | RDS Primary + Standby |

- **NAT Gateway:** one per AZ (3 total) for high-availability egress from private subnets. NAT is the biggest surprise cost item (~$0.045/h each + data processing).
- **Security groups:** ALB SG allows 443 inbound from `0.0.0.0/0`; ECS task SG allows 8080 only from ALB SG; RDS SG allows 5432 only from ECS task SG.
- **No public IPs on tasks or RDS** — everything private.

### CloudFront

- Distribution sits in front of the ALB origin. Caches `GET /v1/recipes` responses (TTL 60 s) — since the recipes dataset is read-mostly, this dramatically reduces ALB + Fargate hits at scale.
- Custom error responses, geo-restriction if needed, DDoS layer-3/4 protection (free with CloudFront).
- ACM certificate attached to the distribution (us-east-1 — required for CloudFront).

### Route 53 & TLS

- **api.drfit.example.com** → CloudFront (A alias).
- Second ACM cert on the ALB (eu-central-1) for the CloudFront → ALB origin connection.
- Health-check-backed failover records for the multi-region extension (§7).

---

## 6. Deployment & CI/CD

### Terraform module layout

```
infra/
├── modules/
│   ├── vpc/          # VPC, subnets, IGW, NAT, route tables
│   ├── ecs/          # Cluster, service, task def, autoscaling, IAM
│   ├── rds/          # DB subnet group, parameter group, instance, replicas
│   ├── alb/          # ALB, listener, target group, WAF association
│   ├── cdn/          # CloudFront distribution, ACM (us-east-1 provider alias)
│   ├── dns/          # Route 53 zone, records
│   ├── observability/# CloudWatch log groups, alarms, dashboards
│   └── secrets/      # Secrets Manager secrets, SSM parameters
├── envs/
│   ├── staging/      # main.tf, terraform.tfvars, backend.tf (S3 state)
│   └── prod/         # main.tf, terraform.tfvars, backend.tf
└── shared/
    └── ecr/          # ECR repos (shared across envs)
```

Remote state: S3 bucket + DynamoDB lock table, one per environment.

### CI/CD pipeline (GitHub Actions sketch)

```
PR:  go test → go vet → golangci-lint → build image (no push)
Merge to main:
  1. build & push image → ECR (tag: git-sha)
  2. run DB migration (ECS run-task, one-off, staging first)
  3. terraform plan (staging)  →  manual approval  →  terraform apply (staging)
  4. integration smoke test against staging ALB
  5. terraform plan (prod)     →  manual approval  →  terraform apply (prod)
     └── ECS service update triggers rolling deploy (or blue/green via CodeDeploy)
```

### Rolling vs blue/green

- **Rolling (default):** ECS replaces tasks one-by-one; zero-downtime for stateless services. `minimumHealthyPercent: 100`, `maximumPercent: 200`. Simpler; no extra infra.
- **Blue/green via AWS CodeDeploy:** creates a second target group, shifts traffic in increments (e.g. 10 % → 90 % over 5 min), and allows instant rollback. Recommended when the app carries per-request state or the migration is hard to roll back.

---

## 7. Scaling & Availability

### Autoscaling

ECS Application Auto Scaling with **target-tracking policies:**

| Policy | Target | Scale-out | Scale-in |
|---|---|---|---|
| CPU utilization | 60 % | +2 tasks | −1 task (10 min cooldown) |
| ALB requests/task | 500 req/s | +2 tasks | −1 task |

Min tasks: 2 (one per AZ for baseline HA). Max tasks: 20 (tune to RDS connection limit via PgBouncer).

### Multi-AZ availability

Three public AZs (eu-central-1a/b/c) for the ALB and app tasks. RDS Multi-AZ spans two AZs; failover is automatic and transparent to the app (same DNS endpoint). An AZ failure loses at most one task; autoscaling replaces it in the surviving AZs within ~90 s.

### Target SLOs (starting point)

| SLO | Target | How measured |
|---|---|---|
| Availability | 99.9 % / month (~44 min downtime) | CloudWatch ALB `5XXError` rate |
| p99 latency | < 200 ms (recipes list, cache-miss) | CloudWatch `TargetResponseTime` |
| Error rate | < 0.1 % | ALB `HTTPCode_Target_5XX_Count` |
| RTO (AZ failure) | < 5 min | DR drill |

### Multi-region extension (later step — not day 1)

When compliance or latency demands a second region (e.g. us-east-1 for US users):

1. **Active-passive:** Route 53 health-check failover; eu-central-1 is primary. Secondary region has the same ECS/ALB stack but idle (0 tasks; autoscaling to 0); promoted manually or via health-check alarm + Lambda.
2. **RDS Global Database (Aurora Postgres):** sub-1-second replication lag; promotes secondary in <1 min. Requires migrating from RDS Postgres to Aurora Postgres (wire-compatible; migration = snapshot restore).
3. **Active-active (hard):** requires sharding or eventual-consistency patterns not needed at this scale. Defer until genuinely justified by latency data.

Day-1 foundations for this: IaC modules are region-parameterized; no hard-coded region strings in app code; CloudFront origin groups support failover natively.

---

## 8. Security

### Network isolation

- All compute and database in private subnets. No public IPs on ECS tasks or RDS.
- Security group rules are **additive allow-only**, narrowed to port + source SG — no wide CIDR rules.
- VPC Flow Logs enabled → CloudWatch Logs.

### IAM least-privilege

- ECS task execution role: `ecr:GetAuthorizationToken`, `ecr:BatchGetImage`, `secretsmanager:GetSecretValue` (scoped to specific secret ARNs), `ssm:GetParameters`.
- ECS task role (app runtime): only what the app needs (e.g. S3 write for future media uploads). No `*` actions.
- Terraform CI role: scoped to the resources it manages; no `AdministratorAccess`.

### Secrets management

- DB credentials stored in Secrets Manager; auto-rotation via Lambda (RDS native rotation).
- Secrets injected as environment variables at task start — **never in task definition JSON in the repo**.
- ACM manages TLS certs; no manual certificate handling.

### WAF

AWS WAF v2 attached to both ALB and CloudFront:
- AWS Managed Rules: `AWSManagedRulesCommonRuleSet`, `AWSManagedRulesSQLiRuleSet`.
- Rate rule: 1 000 req/5 min per IP → block (complements Fiber's in-process limiter).
- Geo-blocking if data residency requires EU-only access.

### TLS

- TLS 1.2 minimum; TLS 1.3 preferred (CloudFront security policy `TLSv1.2_2021`).
- HSTS header set at CloudFront response-header policy level.
- Internal ALB → ECS traffic on port 8080 (HTTP inside the VPC) is acceptable for this service; upgrade to HTTPS internally if compliance requires it.

---

## 9. Observability

### Logs

- ECS tasks → `awslogs` driver → CloudWatch Log Group `/ecs/drfit-recipes`.
- ALB access logs → S3 bucket → optionally queried with Athena.
- RDS slow-query log → CloudWatch Logs.
- Log retention: 30 days (staging), 90 days (prod). Configurable in the `observability` Terraform module.

### Metrics & Traces

- **CloudWatch Container Insights:** CPU, memory, task count per ECS service.
- **App metrics via OTel:** the Go app (baseline §2.4) exports OTLP → AWS Distro for OpenTelemetry (ADOT) sidecar → CloudWatch EMF + X-Ray. RED metrics (rate, errors, duration) per route.
- **X-Ray traces:** distributed trace per request; shows DB query time, downstream latency. `xray.AWSSDKInstrumentation` + OTel Go SDK.
- **Prometheus scraping (optional):** if you run Grafana Cloud or self-hosted Prometheus, expose `/metrics` and scrape via CloudWatch Managed Prometheus.

### Alarms (minimum set)

| Alarm | Condition | Action |
|---|---|---|
| High error rate | ALB 5XX > 1 % over 5 min | SNS → PagerDuty / Slack |
| High p99 latency | TargetResponseTime p99 > 500 ms | SNS notify |
| Task count < min | ECS running tasks < 2 | SNS notify |
| RDS failover | `RDS-EVENT-0006` or `0007` | SNS notify |
| CPU spike | ECS CPU > 85 % over 5 min | SNS notify + autoscaling already firing |

### Dashboards

Single CloudWatch dashboard: ALB 2xx/4xx/5xx rates, p50/p99 latency, ECS task count + CPU/mem, RDS connections + replica lag, CloudFront cache hit ratio.

---

## 10. Cost (Order of Magnitude)

All figures approximate, eu-central-1, On-Demand pricing as of mid-2025. Reserve 1-year for 30–40 % savings on RDS/Fargate.

| Item | Low traffic (~100 req/min) | High traffic (~5 000 req/min) | Notes |
|---|---|---|---|
| **RDS Multi-AZ** (`db.t4g.medium`) | ~$100/mo | ~$300/mo (`db.r8g.large`) | Biggest line item; reserve for savings |
| **ECS Fargate** (2–4 tasks × 0.25 vCPU / 0.5 GB) | ~$15–30/mo | ~$120/mo (10 tasks × 0.5 vCPU) | Very cheap at low scale |
| **NAT Gateway** (3 AZs × $0.045/h + data) | ~$100/mo | ~$120/mo | Second-biggest surprise; fixed per-AZ cost |
| **ALB** ($0.008/h + LCU) | ~$20/mo | ~$40/mo | Modest |
| **CloudFront** (first 1 TB free) | ~$0–5/mo | ~$20/mo | Cache-hit ratio matters |
| **RDS Read Replica** (optional) | —  | ~$100/mo | Add when replica reads justified |
| **CloudWatch / X-Ray** | ~$10/mo | ~$25/mo | Log volume drives cost |
| **Secrets Manager** | ~$1/mo | ~$1/mo | Negligible |
| **ECR storage** | ~$1/mo | ~$2/mo | Lifecycle rules keep low |
| **Total (approx.)** | **~$250–280/mo** | **~$700–750/mo** | Reserves cut ~35 % |

**Cost floor is ~$250/mo** regardless of traffic — dominated by RDS Multi-AZ + NAT. This is the key reason to prefer scenario 01 or 02 for early-stage products.

---

## 11. Pros / Cons / Tradeoffs

### Pros
- **High availability:** multi-AZ across compute and DB; automated failover; no single point of failure in the critical path.
- **Elastic scale:** Fargate tasks scale from 2 to 20+ in minutes without capacity planning.
- **Reproducible:** Terraform means staging = prod; no configuration drift; disaster recovery is `terraform apply`.
- **Security posture:** private subnets, WAF, Secrets Manager, IAM least-privilege — ticks most compliance checkboxes out of the box.
- **Managed operational surface:** no EC2 patching (Fargate), no DB OS management (RDS), no cert renewal (ACM auto-renews).
- **Data residency:** explicit eu-central-1 placement with no data leaving the region by default.

### Cons / Tradeoffs
- **Cost floor:** ~$250/mo even at near-zero traffic. Scenario 01 can serve the same workload for <$20/mo at MVP scale.
- **Operational complexity:** Terraform state management, ECS task-definition versioning, IAM role debugging, and CloudWatch alarm tuning are real ongoing work.
- **Slower time to first deploy:** 2–4 weeks vs days for BaaS. Terraform modules take time to author and test.
- **NAT Gateway cost is non-obvious:** 3 NAT gateways add ~$100/mo fixed before any data transfer charges.

### ECS Fargate vs EKS/Kubernetes

| Dimension | ECS Fargate (recommended) | EKS + Fargate / EC2 |
|---|---|---|
| Operational overhead | Low — AWS-managed scheduler | High — control plane, node groups, upgrades |
| When justified | Default for most Go API services | Multi-team, multi-service (microservices), need Helm, custom operators, or service mesh |
| Cost | Lower (no control-plane fee) | +$0.10/h for EKS control plane (~$73/mo) |
| Learning curve | Moderate (ECS concepts) | Steep (full Kubernetes) |
| Portability | AWS-specific | Portable (any K8s cloud) |

**Recommendation:** start with ECS Fargate. Migrate to EKS if: you have 5+ services, a dedicated platform team, or specific K8s ecosystem requirements (Helm charts, Argo CD, Istio).

---

## 12. Migration Path from Today + Effort

### Prerequisites (before any infra work)
All items are from the app-level baseline (§2 of `00-overview-and-readiness.md`). Nothing in this section is infrastructure — it's app changes.

| Step | Work | Effort |
|---|---|---|
| 1 | Postgres + pgxpool + repository interface | M (~3–5 days) |
| 2 | Migrations (golang-migrate, seed from JSON) | S (~1 day) |
| 3 | `/healthz` + `/readyz` endpoints | S (~2h) |
| 4 | Graceful shutdown + structured logging | S (~2h) |
| 5 | Multi-stage Dockerfile (non-root, distroless) | S (~2h) |
| 6 | Env/secrets config (no hardcoded values) | S (~1 day) |
| 7 | CORS allowlist, rate limiter, security headers | S (~2h) |

### Infrastructure (after app is ready)
| Step | Work | Effort |
|---|---|---|
| 8 | Terraform VPC + subnets + NAT | S (~1 day) |
| 9 | RDS Multi-AZ + parameter group + Secrets Manager | S (~1 day) |
| 10 | ECR + ECS cluster + task def + service | M (~2 days) |
| 11 | ALB + target group + health check wiring | S (~1 day) |
| 12 | CloudFront + ACM + Route 53 | S (~1 day) |
| 13 | WAF rules + security groups audit | S (~1 day) |
| 14 | CloudWatch alarms + OTel integration | M (~2 days) |
| 15 | Staging environment end-to-end, CI/CD pipeline | M (~3 days) |
| 16 | Prod promotion + load test + SLO baseline | M (~2 days) |

**Total rough effort:** 4–6 weeks for a small team (2 engineers). A solo engineer comfortable with Terraform and AWS can compress to 3–4 weeks.

---

## 13. AWS ↔ GCP Equivalents

| Layer | AWS (this doc) | GCP equivalent |
|---|---|---|
| Container runtime | ECS Fargate | Cloud Run (serverless) or GKE Autopilot |
| Container registry | ECR | Artifact Registry |
| Database | RDS Postgres Multi-AZ | Cloud SQL for PostgreSQL (HA with failover replica) |
| Load balancer | ALB | Cloud Load Balancing (global HTTP(S) LB) |
| CDN / edge | CloudFront | Cloud CDN |
| WAF | AWS WAF v2 | Cloud Armor |
| DNS | Route 53 | Cloud DNS |
| Secrets | Secrets Manager | Secret Manager |
| Config | SSM Parameter Store | Cloud Run env vars or Secret Manager |
| Observability | CloudWatch + X-Ray | Cloud Logging + Cloud Monitoring + Cloud Trace |
| OTel collector | AWS Distro for OTel (ADOT) | OpenTelemetry Collector on Cloud Run sidecar |
| IaC | Terraform (same modules, provider swap) | Terraform or Cloud Deployment Manager |
| CI/CD | GitHub Actions + CodeDeploy | GitHub Actions + Cloud Deploy |
| Connection pooler | PgBouncer / RDS Proxy | PgBouncer sidecar or Cloud SQL Proxy |
| Multi-region DB | RDS Global Database (Aurora) | Cloud Spanner or Cloud SQL cross-region replica |

**GCP notes:** Cloud Run is arguably simpler than ECS Fargate for a single stateless service — it scales to zero (cost advantage at low traffic) and has built-in HTTPS, IAM, and Secret Manager integration. The trade-off is less regional subnet control vs a full VPC setup. For strict private-networking requirements, GKE Autopilot + Cloud SQL Private IP is the GCP equivalent of ECS + RDS in private subnets.
