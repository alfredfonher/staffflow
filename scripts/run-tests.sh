#!/bin/bash

set -euo pipefail

# Root-compatible test runner. Prefer `pnpm test` or `pnpm ops test` from the repo root.
# Usage: ./scripts/run-tests.sh [api|web|all]

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

TEST_TYPE="${1:-all}"

echo "╔════════════════════════════════════════════════════════════════════════╗"
echo "║                     🧪 EJECUTANDO TESTS - STAFFFLOW                     ║"
echo "╚════════════════════════════════════════════════════════════════════════╝"
echo ""

# Colores
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

run_web_tests() {
    echo -e "${BLUE}🧪 Ejecutando tests de Web...${NC}"
    cd "$PROJECT_ROOT"
    pnpm --dir apps/web test
}

run_api_tests() {
    echo -e "${BLUE}🧪 Ejecutando tests de API...${NC}"
    cd "$PROJECT_ROOT"
    pnpm --dir apps/api test
}

case "$TEST_TYPE" in
    web)
        run_web_tests
        ;;
    api)
        run_api_tests
        ;;
    all)
        run_web_tests
        echo ""
        run_api_tests
        ;;
    *)
        echo "Uso: $0 [api|web|all]"
        echo ""
        echo "Ejemplos:"
        echo "  $0 web    # Ejecuta tests de Web"
        echo "  $0 api    # Ejecuta tests de API"
        echo "  $0 all    # Ejecuta todos los tests"
        exit 1
        ;;
esac

echo ""
echo -e "${GREEN}✅ Tests completados${NC}"
