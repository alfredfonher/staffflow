#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_ROOT"

cat <<'EOF'
Starting StaffFlow with a clean initial database setup.

WARNING: this command applies the Prisma schema and runs the root seed command.
The seed deletes business data and recreates the admin/catalog baseline.

Use `pnpm startup:resume` for normal restarts when you need to preserve data.
EOF

pnpm db:setup
pnpm seed
pnpm dev
