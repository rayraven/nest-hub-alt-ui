#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PORT="${PORT:-8080}"
INTERVAL="${INTERVAL:-180}"
CATT_ENV="$HOME/catt-env"
CATT="$CATT_ENV/bin/catt"

echo "=== HearthHub Raspberry Pi 4 Setup ==="
echo "App directory : $APP_DIR"
echo "HTTP port     : $PORT"
echo

# 1. Check Node.js
if ! command -v npm >/dev/null 2>&1; then
  echo "Error: Node.js/npm not found. Install Node.js 20+ first, then re-run this script."
  echo "Example: curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt install -y nodejs"
  exit 1
fi

# 2. Build static site
echo "[1/5] Building HearthHub..."
cd "$APP_DIR"
npm install --no-audit --no-fund
npm run build

# 3. Install catt in isolated Python venv (works cleanly on Pi OS Bookworm / PEP 668)
echo "[2/5] Setting up catt in $CATT_ENV..."
if [ ! -x "$CATT" ]; then
  sudo apt-get update -qq
  sudo apt-get install -y -qq python3-venv python3-pip
  python3 -m venv "$CATT_ENV"
  "$CATT_ENV/bin/pip" install --quiet --upgrade pip catt
fi

# 4. Determine Pi LAN IP & target Nest Hub name
PI_IP="$(hostname -I | awk '{print $1}')"
URL="http://${PI_IP}:${PORT}"

HUB="${1:-${HUB:-}}"
if [ -z "$HUB" ]; then
  echo
  echo "[3/5] Scanning your Wi-Fi for Google Nest Hub devices..."
  "$CATT" scan || true
  echo
  read -r -p "Enter your Nest Hub's exact device name: " HUB
fi

if [ -z "$HUB" ]; then
  echo "Error: Nest Hub device name is required."
  exit 1
fi

chmod +x "$APP_DIR/scripts/cast-keepalive.sh"

# 5. Create systemd services (web server + idle-only cast keep-alive)
echo "[4/5] Installing systemd services..."

sudo tee /etc/systemd/system/hearthhub-web.service >/dev/null << EOF
[Unit]
Description=HearthHub Static Web Server
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=$USER
WorkingDirectory=$APP_DIR
ExecStart=/usr/bin/python3 -m http.server $PORT --bind 0.0.0.0 --directory $APP_DIR/dist
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

sudo tee /etc/systemd/system/hearthhub-cast.service >/dev/null << EOF
[Unit]
Description=HearthHub Nest Hub Cast Keep-Alive
After=network-online.target hearthhub-web.service
Wants=network-online.target hearthhub-web.service

[Service]
Type=simple
User=$USER
Environment="CATT=$CATT"
Environment="HUB=$HUB"
Environment="URL=$URL"
Environment="INTERVAL=$INTERVAL"
ExecStart=/usr/bin/env bash $APP_DIR/scripts/cast-keepalive.sh
Restart=always
RestartSec=15

[Install]
WantedBy=multi-user.target
EOF

# 6. Enable and start both services immediately
echo "[5/5] Starting HearthHub services..."
sudo systemctl daemon-reload
sudo systemctl enable --now hearthhub-web.service
sleep 2
sudo systemctl enable --now hearthhub-cast.service

echo
echo "=== HearthHub is live! ==="
echo "Local URL     : $URL"
echo "Target Hub    : $HUB"
echo
echo "Useful commands:"
echo "  Check status : systemctl status hearthhub-web hearthhub-cast"
echo "  Cast logs    : journalctl -u hearthhub-cast -f"
echo "  Pause casting: sudo systemctl stop hearthhub-cast"
echo "  Update app   : git pull && npm run build && sudo systemctl restart hearthhub-web hearthhub-cast"
