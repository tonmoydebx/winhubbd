#!/bin/sh
set -e

echo "Applying database schema..."
npx prisma db push

if [ "${RUN_DB_SEED:-false}" = "true" ]; then
  echo "Seeding database..."
  npx prisma db seed
fi

echo "Starting WinHub BD..."
exec npx next start -H 0.0.0.0 -p 3000
