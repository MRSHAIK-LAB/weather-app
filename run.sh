#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "============================================================"
echo "  AeroPulse Weather - One-Click Setup & Launcher (Mac/Linux)"
echo "============================================================"
echo

# --- 1. Check Python 3.10+ ---
if ! command -v python3 >/dev/null 2>&1; then
  echo "[ERROR] python3 is not installed."
  echo "Download Python 3.10+ from: https://www.python.org/downloads/"
  exit 1
fi

if ! python3 -c "import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)"; then
  echo "[ERROR] Python 3.10+ is required. Found: $(python3 --version)"
  echo "Download Python 3.10+ from: https://www.python.org/downloads/"
  exit 1
fi
echo "[OK] $(python3 --version)"

# --- 2. Check Node.js 18+ and npm ---
if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js is not installed."
  echo "Download Node.js 18 LTS+ from: https://nodejs.org/"
  exit 1
fi

if ! node -e "const major = parseInt(process.versions.node.split('.')[0], 10); process.exit(major >= 18 ? 0 : 1);"; then
  echo "[ERROR] Node.js 18+ is required. Found: $(node -v)"
  echo "Download Node.js 18 LTS+ from: https://nodejs.org/"
  exit 1
fi
echo "[OK] Node.js $(node -v)"

if ! command -v npm >/dev/null 2>&1; then
  echo "[ERROR] npm is not installed. Please install Node.js from: https://nodejs.org/"
  exit 1
fi

# --- 3. Backend Setup ---
echo
echo "--- Setting up Backend ---"
cd "$ROOT_DIR/backend"

if [ ! -d "venv" ]; then
  echo "Creating Python virtual environment in backend/venv..."
  python3 -m venv venv
fi

# shellcheck disable=SC1091
source venv/bin/activate
echo "Installing backend Python dependencies..."
pip install -r requirements.txt

if [ ! -f ".env" ]; then
  if [ -f ".env.example" ]; then
    cp .env.example .env
    echo "[OK] Created backend/.env from .env.example"
  else
    echo "[ERROR] backend/.env.example is missing."
    exit 1
  fi
else
  echo "[OK] backend/.env already exists."
fi

# --- 4. Frontend Setup ---
echo
echo "--- Setting up Frontend ---"
cd "$ROOT_DIR/frontend"

if [ ! -d "node_modules" ]; then
  echo "Installing frontend npm packages..."
  npm install
else
  echo "[OK] frontend/node_modules already exists."
fi

if [ ! -f ".env" ]; then
  if [ -f ".env.example" ]; then
    cp .env.example .env
  else
    echo "VITE_API_BASE_URL=http://localhost:8000" > .env
  fi
  echo "[OK] Created frontend/.env (VITE_API_BASE_URL=http://localhost:8000)"
else
  echo "[OK] frontend/.env already exists."
fi

# --- 5. Start Backend & Frontend in separate terminal windows (or background fallback) ---
echo
echo "--- Starting Backend and Frontend Servers ---"
BACKEND_CMD="cd '$ROOT_DIR/backend' && source venv/bin/activate && uvicorn app.main:app --reload --port 8000"
FRONTEND_CMD="cd '$ROOT_DIR/frontend' && npm run dev -- --port 5173"

LAUNCHED_IN_TERMINALS=0
OS_NAME="$(uname -s)"

if [ "$OS_NAME" = "Darwin" ] && command -v osascript >/dev/null 2>&1; then
  osascript -e "tell application \"Terminal\" to do script \"$BACKEND_CMD\"" >/dev/null
  osascript -e "tell application \"Terminal\" to do script \"$FRONTEND_CMD\"" >/dev/null
  LAUNCHED_IN_TERMINALS=1
elif command -v gnome-terminal >/dev/null 2>&1; then
  gnome-terminal -- bash -c "$BACKEND_CMD; exec bash" &
  gnome-terminal -- bash -c "$FRONTEND_CMD; exec bash" &
  LAUNCHED_IN_TERMINALS=1
elif command -v konsole >/dev/null 2>&1; then
  konsole -e bash -c "$BACKEND_CMD; exec bash" &
  konsole -e bash -c "$FRONTEND_CMD; exec bash" &
  LAUNCHED_IN_TERMINALS=1
elif command -v xterm >/dev/null 2>&1; then
  xterm -hold -e bash -c "$BACKEND_CMD" &
  xterm -hold -e bash -c "$FRONTEND_CMD" &
  LAUNCHED_IN_TERMINALS=1
else
  echo "No GUI terminal emulator detected; starting both servers in background..."
  (cd "$ROOT_DIR/backend" && source venv/bin/activate && uvicorn app.main:app --reload --port 8000) &
  BACKEND_PID=$!
  (cd "$ROOT_DIR/frontend" && npm run dev -- --port 5173) &
  FRONTEND_PID=$!
  trap 'kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true' EXIT INT TERM
fi

echo "Waiting for backend health check at http://localhost:8000/api/health ..."
READY=0
for _ in $(seq 1 45); do
  if curl -fsS http://localhost:8000/api/health >/dev/null 2>&1; then
    READY=1
    break
  fi
  sleep 1
done

if [ "$READY" -ne 1 ]; then
  echo "[ERROR] Backend did not respond at http://localhost:8000/api/health within 45 seconds."
  exit 1
fi
echo "[OK] Backend is healthy!"

for _ in $(seq 1 20); do
  if curl -fsS http://localhost:5173 >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

echo "Opening http://localhost:5173 in your default browser..."
if [ "$OS_NAME" = "Darwin" ]; then
  open "http://localhost:5173" >/dev/null 2>&1 || true
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "http://localhost:5173" >/dev/null 2>&1 || true
fi

echo
echo "============================================================"
echo "  Both servers are running!"
echo "  - Frontend: http://localhost:5173"
echo "  - Backend:  http://localhost:8000/docs"
echo "============================================================"

if [ "$LAUNCHED_IN_TERMINALS" -eq 0 ]; then
  echo "Press Ctrl+C to stop both servers."
  wait
fi
