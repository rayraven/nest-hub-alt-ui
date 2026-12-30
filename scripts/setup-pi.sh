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

# 1. Ensure Node.js 20+ is installed (auto-installs Node.js 22 LTS if missing/old)
NEED_NODE=0
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  NEED_NODE=1
else
  NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
  if [ "$NODE_MAJOR" -lt 20 ]; then
    NEED_NODE=1
  fi
fi

if [ "$NEED_NODE" -eq 1 ]; then
  echo "[0/5] Installing Node.js 22 LTS..."
  sudo apt-get update -qq
  sudo apt-get install -y -qq curl ca-certificates
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y -qq nodejs
fi

# 2. Build static site (retry-safe for Pi Wi-Fi & peer-dep clean)
echo "[1/5] Building HearthHub..."
cd "$APP_DIR"
npm install --no-audit --no-fund --legacy-peer-deps --maxsockets=4 --fetch-retries=5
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

mkdir -p "$APP_DIR/data"
chmod +x "$APP_DIR/scripts/cast-keepalive.sh" "$APP_DIR/scripts/serve-pi.py"

# 5. Stop any existing services cleanly before rewriting unit files
echo "[4/5] Installing systemd services..."
sudo systemctl stop hearthhub-cast.service hearthhub-web.service 2>/dev/null || true

sudo tee /etc/systemd/system/hearthhub-web.service >/dev/null << EOF
[Unit]
Description=HearthHub Static Web Server
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=$USER
WorkingDirectory=$APP_DIR
ExecStart=/usr/bin/python3 $APP_DIR/scripts/serve-pi.py --port $PORT --bind 0.0.0.0 --directory $APP_DIR/dist --data-dir $APP_DIR/data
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
echo "  Update app   : cd $APP_DIR && git pull && npm install && npm run build && sudo systemctl restart hearthhub-web hearthhub-cast"
echo "  Uninstall    : sudo systemctl disable --now hearthhub-cast hearthhub-web && sudo rm -f /etc/systemd/system/hearthhub-*.service && sudo systemctl daemon-reload"
