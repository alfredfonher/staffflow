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

cleanup() {
  echo ""
  echo "Stopping application services..."
  if [ -n "${API_PID:-}" ]; then
    kill "$API_PID" 2>/dev/null || true
    wait "$API_PID" 2>/dev/null || true
  fi
  if [ -n "${WEB_PID:-}" ]; then
    kill "$WEB_PID" 2>/dev/null || true
    wait "$WEB_PID" 2>/dev/null || true
  fi
}

trap cleanup EXIT INT TERM

echo "Starting built StaffFlow services..."
echo "Web: http://localhost:${WEB_PORT}"
echo "API: http://localhost:${API_PORT:-5001}"
echo "Database: use DATABASE_URL or the DB_* variables from .env."

(cd "$PROJECT_ROOT/apps/api" && pnpm start) &
API_PID=$!

(cd "$PROJECT_ROOT/apps/web" && pnpm start) &
WEB_PID=$!

wait "$API_PID" "$WEB_PID"
