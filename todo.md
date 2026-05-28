# Todo — salut-api

Checklist for the current phase. See [plan.md](./plan.md) for the full roadmap.

## Done — Phase A (waitlist)
- [x] Scaffold NestJS 11 + Prisma 6 (module/controller/service/DTO layout)
- [x] `WaitlistSubscriber` model + baseline migration (`prisma/migrations/0_init`)
- [x] `POST /waitlist` (validate, de-dupe, idempotent, P2002 race handled)
- [x] `GET /waitlist/count`
- [x] `GET /health`
- [x] Global `ValidationPipe`, CORS from `CORS_ORIGINS`, shutdown hooks
- [x] Dockerfile (multi-stage, non-root, openssl, `HEALTHCHECK`) + entrypoint
      that runs `prisma migrate deploy`
- [x] `docker-compose.yml` (api + Postgres 17, persistent volume, healthcheck)
- [x] `.devcontainer`, `.env.example`, `.gitignore`, `.dockerignore`, `.nvmrc`
- [x] `npm install` + `prisma generate` + `nest build` all green
- [x] Landing rewired to proxy here (see `../salut-landing`)

## Next — Phase B (deploy + operability)
- [ ] Deploy to Coolify at **`api.salut.bown.at`**, port **3000**, health `/health`
- [ ] Provision Postgres (compose `database` or Coolify resource); set `DATABASE_URL`
- [ ] **End-to-end test against a live DB** (deferred — Docker was down locally):
      a real `POST /waitlist` writes a row, re-submit returns `alreadySubscribed`,
      `/waitlist/count` increments
- [ ] **Back up** the Postgres volume (it's the only copy of the waitlist)
- [ ] Rate-limit the public endpoints (+ honeypot, coordinated with the landing)
- [ ] Structured request logging (no IP — DSGVO)
- [ ] Confirm `CORS_ORIGINS` for prod (`https://salut.bown.at`, later `salut.com`)

## Later
- [ ] Email sending (Resend / manual) — double opt-in + launch blast **(deferred)**
- [ ] Auth: email/password (argon2) + JWT/refresh + Google/Apple — Phase C
- [ ] OpenAPI/Swagger contract
- [ ] Port Flutter data models + build product endpoints — Phase D
