# salut-api

The backend service for **Salut**. A small, self-hosted **NestJS + Prisma +
Postgres** API. Its first job is to own the launch **waitlist** (the emails
collected by `salut-landing`); it grows into the product's auth + features in
later phases.

This is the third repo in the set:

| Repo | What it is | Stack |
|---|---|---|
| **salut-landing** | Marketing + waitlist onboarding | Angular SSR + prerender |
| **salut-app** | The authenticated product | Angular SPA |
| **salut-api** (here) | Backend: data + API | NestJS + Prisma + Postgres |

## Why this exists

The landing used to append waitlist emails to a JSONL file on a volume. Those
emails now live in **Postgres** behind this service so they survive, can be
queried/exported, and become the foundation for auth and the rebuilt product.
Email *sending* (Resend or a manual provider) is **not** here yet — deferred on
purpose; this service just stores the emails.

## Endpoints

| Method | Path | Body / params | Returns |
|---|---|---|---|
| `POST` | `/waitlist` | `{ email, ref?, locale? }` | `{ ok: true, position, alreadySubscribed? }` |
| `GET`  | `/waitlist/count` | — | `{ ok: true, count }` |
| `GET`  | `/health` | — | `{ ok: true, service: 'salut-api' }` |

`position` is the subscriber's row id (a stable signup ordinal). Re-subscribing
the same email is idempotent and returns the original position with
`alreadySubscribed: true`. The browser never calls this directly — the landing's
SSR server proxies to it server-to-server (so the browser stays same-origin, no
CORS).

## Quickstart

```bash
npm install                 # Node 22 — see .nvmrc
cp .env.example .env        # then set DATABASE_URL + POSTGRES_* + CORS_ORIGINS
npx prisma generate         # generate the Prisma client
npm run migrate:deploy      # apply migrations to the DB in DATABASE_URL
npm run start:dev           # watch-mode dev server on http://localhost:3000
```

No Postgres handy? `docker compose up` brings up the API **and** a Postgres 17
with the schema migrated on start (see [Docker](#docker)).

## Environment

| Var | Purpose | Example |
|---|---|---|
| `DATABASE_URL` | Postgres connection string Prisma uses | `postgresql://salut:pw@localhost:5432/salut?schema=public` |
| `PORT` | Port the API listens on | `3000` |
| `CORS_ORIGINS` | Comma-separated allowed origins | `https://salut.bown.at,http://localhost:4200` |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Used by `docker-compose.yml` to build `DATABASE_URL` | — |

See `.env.example`. Never commit a real `.env`.

## Migrations (Prisma)

```bash
npm run migrate:dev          # create + apply a new migration in dev (interactive)
npm run migrate:deploy       # apply pending migrations (CI / container start)
```

The baseline lives in `prisma/migrations/0_init`. The container runs
`prisma migrate deploy` on start (see `docker-entrypoint.sh`), so a deploy is
self-applying. `prisma` ships as a **runtime** dependency for exactly this.

## Docker

```bash
docker compose up --build    # API on :3000 + Postgres 17, schema auto-migrated
```

The image is multi-stage (build → prune → `node:22-alpine` runtime), runs as a
non-root user, and bundles `openssl` for Prisma. In Coolify it's a Dockerfile
application behind Traefik; Postgres is a sibling service on a persistent
`/data/salut/postgres` volume (mirrors the Coolify/Coder compose pattern).

## Project layout

```
src/
  main.ts                    bootstrap: ValidationPipe, CORS, shutdown hooks
  app.module.ts              wires PrismaModule + WaitlistModule + health
  prisma/
    prisma.service.ts        PrismaClient lifecycle ($connect/$disconnect)
    prisma.module.ts         @Global — exports PrismaService
  waitlist/
    waitlist.controller.ts   POST /waitlist, GET /waitlist/count
    waitlist.service.ts      de-dupe + insert (handles the P2002 race)
    dto/subscribe.dto.ts      class-validator input contract
  health/health.controller.ts
prisma/schema.prisma          WaitlistSubscriber model
Dockerfile docker-compose.yml docker-entrypoint.sh
.devcontainer/                Coder / VS Code (Node 22 + Prisma extension)
```

## Domains

| | Now (staging) | At launch |
|---|---|---|
| API | `https://api.salut.bown.at` | `https://api.salut.com` |

Infra: **Coolify** at `coolify.bown.at`, **Coder** at `coder.bown.at`.

## The docs

| Doc | Purpose |
|---|---|
| [scope.md](./scope.md) | What this service owns now and later; data models; success criteria |
| [plan.md](./plan.md) | Phased roadmap, architecture decisions, deploy & cutover |
| [instructions.md](./instructions.md) | Dev setup, NestJS/Prisma conventions, migrations, REST contract, deploy |
| [todo.md](./todo.md) | Actionable checklist for the current phase |
| [continue.md](./continue.md) | "Resume here" — current state, what's done, what's next |

Siblings: `../salut-landing`, `../salut-app`. Master plan: `Server/`-level notes.
