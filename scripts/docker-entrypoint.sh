#!/bin/sh
set -e

APP_PORT="${PORT:-3000}"

if [ -z "${DATABASE_URL:-}" ]; then
  echo "ERROR: DATABASE_URL is missing."
  echo "Use docker compose (recommended) — it creates Postgres and sets DATABASE_URL for you."
  echo "Or set DATABASE_URL to a reachable Postgres URL."
  exit 1
fi

if [ -z "${AUTH_SECRET:-}" ]; then
  echo "ERROR: AUTH_SECRET is missing. Set a long random secret in deploy env / .env"
  exit 1
fi

echo "Applying database schema (creates tables if needed)..."
prisma db push

if [ "${RUN_DB_SEED:-false}" = "true" ]; then
  echo "Seeding database..."
  prisma db seed
fi

echo "Starting WinHub BD on 0.0.0.0:${APP_PORT}..."
export PORT="${APP_PORT}"
export HOSTNAME="${HOSTNAME:-0.0.0.0}"
exec node server.js
