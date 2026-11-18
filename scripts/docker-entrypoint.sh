#!/bin/sh
set -e

APP_PORT="${PORT:-3000}"

if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL is missing."
  echo "Set it in your deploy/host environment to a reachable Postgres URL, e.g."
  echo "  postgresql://USER:PASSWORD@HOST:5432/DBNAME?schema=public"
  exit 1
fi

if [ -z "${AUTH_SECRET:-}" ]; then
  echo "ERROR: AUTH_SECRET is missing. Set a long random secret in deploy env."
  exit 1
fi

echo "Applying database schema..."
npx prisma db push

if [ "${RUN_DB_SEED:-false}" = "true" ]; then
  echo "Seeding database..."
  npx prisma db seed
fi

echo "Starting WinHub BD on 0.0.0.0:${APP_PORT}..."
exec npx next start -H 0.0.0.0 -p "${APP_PORT}"
