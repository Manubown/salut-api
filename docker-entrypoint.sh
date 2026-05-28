#!/bin/sh
set -e

echo "[salut-api] applying database migrations..."
npx prisma migrate deploy

echo "[salut-api] starting server..."
exec node dist/main.js
