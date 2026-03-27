#!/bin/bash
# ============================================================
# dev-mode.sh — Toggle ALL 3Drobe services between local & AWS
# ============================================================
# Usage:
#   ./dev-mode.sh local    Switch frontend + backend + scanner to localhost
#   ./dev-mode.sh aws      Switch everything back to AWS / production
#   ./dev-mode.sh status   Show current mode (default)
#
# After switching to local, start the services:
#   Terminal 1 (backend):  cd src/prototypes/backend  && npm run start:dev
#   Terminal 2 (scanner):  cd src/prototypes/scanner  && source .venv/bin/activate && python -m src.server
#   Terminal 3 (frontend): cd src/prototypes/frontend && npx expo start --web
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_ENV="$SCRIPT_DIR/src/prototypes/backend/.env"
FRONTEND_ENV="$SCRIPT_DIR/src/prototypes/frontend/.env"

# ---- AWS (production) URLs ----
AWS_SCANNER_URL="http://3.132.165.76:8000"
AWS_BACKEND_URL="http://3.151.178.116"
AWS_FRONTEND_API_URL="http://3.151.178.116"

# ---- Local URLs ----
LOCAL_SCANNER_URL="http://localhost:8000"
LOCAL_BACKEND_URL="http://localhost:3000"
LOCAL_FRONTEND_API_URL="http://localhost:3000"

# ---- Helpers ----
check_env() {
  if [ ! -f "$1" ]; then
    echo "Warning: $1 not found — skipping"
    return 1
  fi
  return 0
}

swap() {
  local file="$1" key="$2" value="$3"
  if grep -q "^${key}=" "$file" 2>/dev/null; then
    sed -i '' "s|^${key}=.*|${key}=${value}|" "$file"
  else
    echo "${key}=${value}" >> "$file"
  fi
}

# ---- Commands ----
case "${1:-status}" in

  local)
    echo "Switching to LOCAL mode..."
    echo ""

    if check_env "$BACKEND_ENV"; then
      swap "$BACKEND_ENV" "SCANNER_BASE_URL" "$LOCAL_SCANNER_URL"
      swap "$BACKEND_ENV" "BACKEND_URL"      "$LOCAL_BACKEND_URL"
      echo "  Backend .env:"
      echo "    SCANNER_BASE_URL=$LOCAL_SCANNER_URL"
      echo "    BACKEND_URL=$LOCAL_BACKEND_URL"
    fi

    echo ""

    if check_env "$FRONTEND_ENV"; then
      swap "$FRONTEND_ENV" "EXPO_PUBLIC_API_URL" "$LOCAL_FRONTEND_API_URL"
      echo "  Frontend .env:"
      echo "    EXPO_PUBLIC_API_URL=$LOCAL_FRONTEND_API_URL"
    fi

    echo ""
    echo "Start the services:"
    echo "  Terminal 1 (backend):  cd src/prototypes/backend  && npm run start:dev"
    echo "  Terminal 2 (scanner):  cd src/prototypes/scanner  && source .venv/bin/activate && python -m src.server"
    echo "  Terminal 3 (frontend): cd src/prototypes/frontend && npx expo start --web"
    ;;

  aws|remote|prod)
    echo "Switching to AWS mode..."
    echo ""

    if check_env "$BACKEND_ENV"; then
      swap "$BACKEND_ENV" "SCANNER_BASE_URL" "$AWS_SCANNER_URL"
      swap "$BACKEND_ENV" "BACKEND_URL"      "$AWS_BACKEND_URL"
      echo "  Backend .env:"
      echo "    SCANNER_BASE_URL=$AWS_SCANNER_URL"
      echo "    BACKEND_URL=$AWS_BACKEND_URL"
    fi

    echo ""

    if check_env "$FRONTEND_ENV"; then
      swap "$FRONTEND_ENV" "EXPO_PUBLIC_API_URL" "$AWS_FRONTEND_API_URL"
      echo "  Frontend .env:"
      echo "    EXPO_PUBLIC_API_URL=$AWS_FRONTEND_API_URL"
    fi

    echo ""
    echo "All services now point to AWS."
    ;;

  status|"")
    echo "Current configuration:"
    echo ""

    if check_env "$BACKEND_ENV"; then
      be_scanner=$(grep '^SCANNER_BASE_URL=' "$BACKEND_ENV" 2>/dev/null | cut -d= -f2-)
      be_backend=$(grep '^BACKEND_URL=' "$BACKEND_ENV" 2>/dev/null | cut -d= -f2-)
      echo "  Backend .env:"
      echo "    SCANNER_BASE_URL=$be_scanner"
      echo "    BACKEND_URL=$be_backend"
    fi

    echo ""

    if check_env "$FRONTEND_ENV"; then
      fe_api=$(grep '^EXPO_PUBLIC_API_URL=' "$FRONTEND_ENV" 2>/dev/null | cut -d= -f2-)
      echo "  Frontend .env:"
      echo "    EXPO_PUBLIC_API_URL=$fe_api"
    fi

    echo ""

    # Detect mode from backend scanner URL
    be_scanner=$(grep '^SCANNER_BASE_URL=' "$BACKEND_ENV" 2>/dev/null | cut -d= -f2-)
    if echo "$be_scanner" | grep -q "localhost"; then
      echo "  Mode: LOCAL"
    else
      echo "  Mode: AWS"
    fi
    ;;

  *)
    echo "Usage: $0 [local|aws|status]"
    echo ""
    echo "  local   — point all services to localhost"
    echo "  aws     — point all services to AWS (production)"
    echo "  status  — show current configuration (default)"
    exit 1
    ;;
esac
