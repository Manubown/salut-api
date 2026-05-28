# Plan — salut-api

Repo-specific roadmap. Cross-references `../salut-landing`, `../salut-app`, and
the `Server/`-level master plan.

## Where this sits
The master plan had the backend as **Phase 2**. It was **pulled forward** so the
landing's waitlist emails land in a real database now (instead of a JSONL file),
giving us a durable store and the seed of the product backend.

```
 browser ──same-origin──►  salut-landing (SSR)
                               │  server-to-server (WAITLIST_API_URL)
                               ▼
                          salut-api (NestJS)  ──Prisma──►  Postgres 17
```

## Architecture decisions
- **NestJS 11 + Prisma 6 + Postgres 17.** Confirmed from the master plan's
  recommendation. Standard Nest module/controller/service/DTO layout.
- **Landing proxies; browser stays same-origin.** No CORS in the browser; the
  landing's Express server forwards to this API. CORS here is a backstop for
  dev / direct calls (`CORS_ORIGINS`).
- **`id` is the signup position.** Autoincrement primary key doubles as the
  waitlist ordinal — simplest, concurrency-safe via the DB sequence.
- **Idempotent subscribe.** `findUnique` then insert; the unique constraint on
  `email` is the source of truth. A concurrent double-submit that races past the
  read is caught via Prisma `P2002` and re-read.
- **Migrations self-apply on deploy.** `docker-entrypoint.sh` runs
  `prisma migrate deploy` before starting the server; `prisma` is a runtime dep.
- **No IP logging; minimal PII.** DSGVO — see scope.md.

## Phased roadmap
- **Phase A — Waitlist (done).** Schema, `POST /waitlist`, `GET /waitlist/count`,
  `/health`, Docker + compose + entrypoint, baseline migration. Landing rewired
  to proxy here. Builds green.
- **Phase B — Operability.** Deploy to Coolify at `api.salut.bown.at`; rate-limit
  the public endpoints; structured logging; backups for the Postgres volume.
  Then email sending (Resend or manual) for double opt-in / launch — **deferred**
  until the user wants it.
- **Phase C — Auth.** Email/password (argon2) + JWT/refresh; Google/Apple OAuth.
  Replaces the old Firebase-backed `api.salut-app.at`. OpenAPI contract.
- **Phase D — Product data + features.** Port the Flutter data models and build
  the endpoints behind `salut-app` (cocktails, events, group-up; then the
  heritage features). See the master plan's parity map.

## Deployment
- Coolify on Hetzner (`coolify.bown.at`), behind Traefik (TLS at the domain).
- Service port **3000** (the app binds `0.0.0.0:3000`); set Ports Exposes = 3000
  in Coolify and route `api.salut.bown.at` → it. Health check: `GET /health`.
- Postgres 17 on a persistent `/data/salut/postgres` volume, `pg_isready`
  healthcheck + `depends_on: service_healthy` (mirrors the Coder/Coolify compose).
- **Back up the Postgres volume** — it's the only copy of the waitlist.

## Cutover (staging → launch)
At launch, `api.salut.bown.at` → `api.salut.com`. That's a Coolify domain change
plus the landing's `WAITLIST_API_URL` (and the app's `API_BASE_URL`). No code
change here. The old Firebase-backed API is **replaced**, not reused — confirm
before any data cutover.
