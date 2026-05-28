# Continue — salut-api

Living "resume here" handoff. Update as work proceeds.

_Last updated: 2026-05-28._

## Current state
A **buildable** NestJS 11 + Prisma 6 service that owns the launch **waitlist**.
`npm install`, `npx prisma generate`, the baseline migration, and `nest build`
are all green. **Not yet deployed**, and **not yet run against a live Postgres**
(Docker Desktop was down locally — see below).

## What's done
- NestJS scaffold: `main.ts` (ValidationPipe, CORS, shutdown hooks, `0.0.0.0:3000`),
  `app.module`, `prisma` module/service, `waitlist` module/controller/service/DTO,
  `health` controller.
- `WaitlistSubscriber` model + offline baseline migration `prisma/migrations/0_init`.
- Endpoints: `POST /waitlist`, `GET /waitlist/count`, `GET /health`.
- Docker: multi-stage Dockerfile (non-root, openssl, `HEALTHCHECK` → `/health`),
  `docker-entrypoint.sh` (runs `prisma migrate deploy` then starts), and
  `docker-compose.yml` (api + Postgres 17 on `/data/salut/postgres`).
- The landing (`../salut-landing`) now proxies `POST /api/subscribe` →
  `WAITLIST_API_URL` → `POST /waitlist` (JSONL + `/data` volume removed there).

## Verification done
- API: `npm install` (342 pkgs), `prisma generate` (client v6.x), baseline
  migration SQL generated offline, `nest build` → `dist/main.js`. Green.
- Landing proxy smoke-test (built SSR server, upstream pointed at a closed port):
  invalid email → `400 invalid_email`; valid email, upstream down →
  `502 upstream_unreachable`; count → `200 { ok:true, count:0 }`. As designed.

## What's next (see todo.md)
1. **Deploy to Coolify** at `api.salut.bown.at`, port **3000**, health `/health`;
   provision Postgres (compose `database` or a Coolify Postgres resource).
2. **End-to-end test against a live DB** — the one piece not yet verified locally:
   real `POST /waitlist` inserts a row, re-submit returns `alreadySubscribed`,
   `/waitlist/count` increments. Do this on deploy or once Docker is up.
3. Back up the Postgres volume; rate-limit the public endpoints.

## Open questions
- Deploy salut-api as a **Dockerfile app** (separate Coolify Postgres) or as a
  **Compose resource** (api + database together)? Affects how Postgres is provided.
- When to add email sending, and which provider (Resend vs manual)? Deferred.
- Confirm the old Firebase-backed `api.salut-app.at` is replaced, not reused,
  before any data cutover.

## Watch-outs / gotchas
- **Port 3000** in Coolify must match; the app binds `0.0.0.0` (don't change to
  localhost). See [instructions.md](./instructions.md) and the master plan.
- `prisma` is a **runtime** dependency (entrypoint needs `migrate deploy`) — keep
  it out of devDependencies.
- **No IP logging**, no third-party calls (DSGVO). Waitlist stores only email +
  timestamp + truncated user-agent + optional referrer.
- The Postgres volume is the **only** copy of the waitlist — back it up.
- Don't touch the original Flutter app in `../Salut/` (read-only reference).
