#!/bin/sh
set -e

if [ -z "$DATABASE_URL" ]; then
  echo "[salut-api] FATAL: DATABASE_URL is not set." >&2
  echo "[salut-api] Deploy this repo as a Docker Compose resource (so it is" >&2
  echo "[salut-api] composed from POSTGRES_USER/PASSWORD/DB), or set DATABASE_URL" >&2
  echo "[salut-api] in Coolify. Refusing to start." >&2
  exit 1
fi

# Apply migrations, retrying briefly so a not-yet-ready Postgres (cold start, or
# ordering when not behind compose's depends_on) doesn't crash the boot. The
# command sits in an `until` condition, so `set -e` won't abort on a failed try.
attempt=1
max_attempts=10
echo "[salut-api] applying database migrations..."
until npx prisma migrate deploy; do
  if [ "$attempt" -ge "$max_attempts" ]; then
    echo "[salut-api] FATAL: migrations failed after $max_attempts attempts." >&2
    exit 1
  fi
  echo "[salut-api] migrate failed (attempt $attempt/$max_attempts); retrying in 3s..." >&2
  attempt=$((attempt + 1))
  sleep 3
done

echo "[salut-api] starting server..."
exec node dist/main.js
