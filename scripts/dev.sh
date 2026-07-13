#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

if [ -f "$PROJECT_ROOT/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$PROJECT_ROOT/.env"
  set +a
fi

WEB_PORT="${WEB_PORT:-5000}"
API_PORT="${API_PORT:-5001}"

cleanup() {
  echo ""
  echo "Stopping development services..."
  if [ -n "${API_PID:-}" ]; then
    kill "$API_PID" 2>/dev/null || true
    wait "$API_PID" 2>/dev/null || true
  fi
  if [ -n "${WEB_PID:-}" ]; then
    kill "$WEB_PID" 2>/dev/null || true
    wait "$WEB_PID" 2>/dev/null || true
  fi
}

run_clean() {
  env \
    -u npm_config_allow_builds \
    -u npm_config_verify_deps_before_run \
    -u npm_config_recursive \
    -u npm_config__jsr_registry \
    -u npm_config_manage_package_manager_versions \
    -u npm_config_dir \
    "$@"
}

trap cleanup EXIT INT TERM

cd "$PROJECT_ROOT"

echo "Starting StaffFlow from the monorepo root..."
echo "Web: http://localhost:${WEB_PORT}"
echo "API: http://localhost:${API_PORT}"
echo "Database: use DATABASE_URL or the DB_* variables from .env."

(cd "$PROJECT_ROOT/apps/api" && run_clean ./node_modules/.bin/ts-node -r tsconfig-paths/register src/main.ts) &
API_PID=$!

(cd "$PROJECT_ROOT/apps/web" && run_clean ./node_modules/.bin/next dev -p "${WEB_PORT}") &
WEB_PID=$!

wait "$API_PID" "$WEB_PID"
