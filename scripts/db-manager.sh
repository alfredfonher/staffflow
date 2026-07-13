#!/bin/bash

# PostgreSQL helper.
# Usage: ./db-manager.sh [status|clean]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

if [ -f "$PROJECT_ROOT/.env" ]; then
    set -a
    # shellcheck disable=SC1091
    . "$PROJECT_ROOT/.env"
    set +a
fi

DB_PORT="${DB_PORT:-5003}"
DATABASE_URL="${DATABASE_URL:-postgresql://${DB_USER:-ice_user}:${DB_PASSWORD:-ice_password}@localhost:${DB_PORT}/${DB_NAME:-ice_db}?schema=public}"
PSQL_DATABASE_URL="${DATABASE_URL%%\?*}"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

show_status() {
    echo -e "${BLUE}Database status${NC}"
    echo ""

    if command -v psql > /dev/null 2>&1 && psql "$PSQL_DATABASE_URL" -c "SELECT 1" > /dev/null 2>&1; then
        echo -e "${GREEN}PostgreSQL is available${NC}"
        echo "   URL: $DATABASE_URL"
        echo ""
        echo -e "${BLUE}Tables:${NC}"
        psql "$PSQL_DATABASE_URL" -Atc "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;"
    else
        echo -e "${RED}PostgreSQL is not available${NC}"
        echo "   Set DATABASE_URL or the DB_* variables for a reachable local PostgreSQL instance."
    fi
}

clean_db() {
    echo -e "${YELLOW}Cleaning temporary Prisma files...${NC}"
    rm -rf "$PROJECT_ROOT/apps/api/.prisma" 2>/dev/null || true
    rm -rf "$PROJECT_ROOT/apps/api/node_modules/.prisma" 2>/dev/null || true
    echo -e "${GREEN}Cleanup complete${NC}"
}

case "${1:-status}" in
    status)
        show_status
        ;;
    clean)
        clean_db
        ;;
    *)
        echo "Usage: $0 [status|clean]"
        echo ""
        echo "Commands:"
        echo "  status   - Show database status (default)"
        echo "  clean    - Clean temporary Prisma files"
        exit 1
        ;;
esac
