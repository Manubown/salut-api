# Scope — salut-api

## What this service is
The single backend for Salut: a NestJS + Prisma + Postgres API. It starts tiny
(own the waitlist) and becomes the home for auth and the rebuilt product's data.

## In scope (now)
- **Waitlist storage**: persist emails collected by the landing, de-duplicated,
  with a stable signup position. Endpoints: `POST /waitlist`, `GET /waitlist/count`.
- **Health check**: `GET /health` for Coolify / uptime probes.
- **Input validation** at the boundary (class-validator DTOs).
- **Postgres schema + migrations** (Prisma), self-applying on deploy.

## Out of scope (for now — deferred on purpose)
- **Sending email** (welcome / double opt-in / launch blast). Will be added via
  Resend or a manual provider *later*; this service only stores addresses today.
- **Auth** (email/password + Google/Apple, JWT/refresh) — Phase 2.
- **Product features** (cocktails, events, group-up, tracking, leaderboards,
  games, friends, parties) — Phase 3+.
- Admin UI / export tooling (export is a `psql`/SQL job for now).

## Target consumers
- `salut-landing` SSR server (server-to-server proxy) — the only caller today.
- `salut-app` (Phase 3) — the authenticated product.

## Success criteria (this phase)
- No waitlist email is ever lost; the table is the durable source of truth.
- Re-submitting an email is idempotent (no duplicate rows, stable position).
- A deploy applies pending migrations automatically with zero manual steps.
- Data stays on EU infra, no third parties, no IP stored (DSGVO — see below).

## Current data model
```
WaitlistSubscriber
  id              Int       @id @default(autoincrement())   // = signup position
  email           String    @unique                          // normalised lower-case
  createdAt       DateTime  @default(now())
  ref             String?                                    // acquisition source/referrer
  locale          String?                                    // 'de' | 'en' | …
  userAgent       String?                                    // truncated to 256 chars
  confirmedAt     DateTime?                                  // reserved for double opt-in
  unsubscribedAt  DateTime?                                  // reserved for opt-out
```
`confirmedAt` / `unsubscribedAt` are present but unused — they let us add double
opt-in and unsubscribe later without a destructive migration.

## DSGVO posture
We store **email + timestamp + truncated user-agent + optional referrer**. We do
**not** store IP addresses. Legal basis is consent (Art. 6(1)(a)); the landing's
Datenschutz page documents this. Keep it that way.

## Future data models (Phase 2+, not built yet)
Ported from the Flutter app: users/clients, friendships + friend requests,
drinks + categories, drinking sessions + history, parties + feed/public items,
and the new cocktails + regional-events models. Tracked in the master plan's
feature-parity map; each arrives with its own Prisma migration.

## API contract (frozen for the waitlist)
- `POST /waitlist` — body `{ email, ref?, locale? }` → `{ ok, position, alreadySubscribed? }`.
- `GET /waitlist/count` → `{ ok, count }`.
- Validation errors → `400` (NestJS ValidationPipe). Unknown fields are rejected.
The landing depends on this shape; change it in lockstep with the landing proxy.
