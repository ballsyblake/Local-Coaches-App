#!/bin/sh
# Container start-up: get the database ready, then serve.
set -e

case "${DATABASE_URL}" in
  libsql:*|https:*|wss:*)
    echo "[boot] database: hosted (${DATABASE_URL%%\?*})"
    ;;
  "")
    # Self-hosting without Turso: mount a disk at DATA_DIR.
    DATA_DIR="${DATA_DIR:-/data}"
    export DATABASE_URL="file:${DATA_DIR}/coach-finder.db"
    mkdir -p "${DATA_DIR}"
    echo "[boot] database: local file in ${DATA_DIR} (mount a disk here)"
    ;;
esac

# Migrations, reference data, sample localities if empty, ADMIN_EMAILS. One
# Node process, because on a host that sleeps idle instances every second here
# lands on whoever opens the site next. Anything slow (a full locality import)
# must not go here: the host kills a deploy whose port doesn't open in time.
./node_modules/.bin/tsx scripts/boot.ts

echo "[boot] starting server on port ${PORT:-3000}"
exec ./node_modules/.bin/next start --port "${PORT:-3000}" --hostname 0.0.0.0
