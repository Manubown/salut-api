# Instructions — salut-api

Dev setup + conventions for the Salut backend.

## Dev setup

### Local
```bash
npm install                 # Node 22 (see .nvmrc)
cp .env.example .env        # set DATABASE_URL + POSTGRES_* + CORS_ORIGINS
npx prisma generate
npm run migrate:deploy      # or migrate:dev to create a new migration
npm run start:dev           # watch mode, http://localhost:3000
```

Need a database fast: `docker compose up` runs the API + Postgres 17 together,
with migrations applied on start.

### Coder
Open the repo in the Coder workspace (`coder.bown.at`, Postgres 17 already
available). The `.devcontainer` provisions Node 22 + the Prisma extension and
runs `npm install && npx prisma generate` on create. Point `DATABASE_URL` at the
workspace Postgres.

## Conventions

### NestJS
- **Standalone module per domain**: `module` wires `controller` + `service`;
  the service holds the logic, the controller is thin.
- **DTOs validate at the boundary** with `class-validator`. The global
  `ValidationPipe` uses `whitelist + forbidNonWhitelisted + transform`, so any
  unknown field is a `400` — keep DTOs accurate.
- **PrismaService** is `@Global`; inject it, don't `new PrismaClient()`.
- Lifecycle: `enableShutdownHooks()` + Prisma `$disconnect` on destroy. Don't add
  manual `process.on('SIGTERM')` handlers.

### REST contract
- Success: `{ ok: true, ...payload }`. The waitlist returns `position` and an
  optional `alreadySubscribed`.
- Validation failure: `400` from the ValidationPipe (Nest's default error body).
- This shape is consumed by the landing proxy — change both together (see
  scope.md "API contract").

### Prisma & migrations
```bash
npm run migrate:dev          # dev: create + apply a migration from schema changes
npm run migrate:deploy       # apply pending migrations (CI / prod / container)
npx prisma studio            # browse data locally
```
- Edit `prisma/schema.prisma`, then `migrate:dev` to generate SQL under
  `prisma/migrations/`. Commit the generated migration.
- The baseline is `prisma/migrations/0_init` (generated offline via
  `prisma migrate diff --from-empty`). Never edit applied migrations; add new ones.
- The container applies migrations on start (`docker-entrypoint.sh`). `prisma` is
  a **runtime** dependency so this works in the pruned image.

## Environment
See `.env.example`. `DATABASE_URL` (Postgres), `PORT` (3000), `CORS_ORIGINS`
(comma-separated). In compose, `DATABASE_URL` is built from `POSTGRES_*`. Never
commit a real `.env` — only `.env.example`.

## Deploy (Coolify on Hetzner)
1. **Deploy as a Docker Compose resource** from this repo (recommended). The
   compose brings up `api` + its own `postgres:17` and builds `DATABASE_URL`
   from `POSTGRES_*`, so you only set a few env vars. A *Dockerfile application*
   does **not** start the `database` service — pick that only if you point it at
   a separately-provisioned (Coolify-managed) Postgres and set `DATABASE_URL`
   yourself; otherwise the container crash-loops on `DATABASE_URL not found`.
2. **Port 3000** — set Ports Exposes = 3000; route `api.salut.bown.at` to it.
3. Health check: `GET /health` (a `HEALTHCHECK` is also baked into the image).
4. Set env: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` (compose builds
   `DATABASE_URL` from them — keep the password URL-safe, no `@:/` chars), and
   `CORS_ORIGINS` (include `https://salut.bown.at`). For a Dockerfile-app deploy,
   set `DATABASE_URL` directly instead. Postgres data persists at
   `/data/salut/postgres`.
5. Migrations apply automatically on container start.

```bash
docker build -t salut-api .
docker run --rm -p 3000:3000 -e DATABASE_URL=... salut-api
```

## Don't
- Don't store IP addresses or add third-party calls (DSGVO — see scope.md).
- Don't add email-sending yet (deferred until the user asks).
- Don't touch the original Flutter app in `../Salut/` (read-only reference).
