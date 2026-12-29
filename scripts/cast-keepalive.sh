#!/usr/bin/env bash
set -uo pipefail

CATT="${CATT:-$HOME/catt-env/bin/catt}"
HUB="${HUB:?Set HUB to your Google Nest Hub device name}"
URL="${URL:?Set URL to your HearthHub HTTP address}"
INTERVAL="${INTERVAL:-180}"

echo "[HearthHub] Keep-alive started -> Hub: '$HUB' | URL: $URL | Check every ${INTERVAL}s"

while true; do
  STATUS="$("$CATT" -d "$HUB" status 2>/dev/null || echo "IDLE")"

  # Only re-cast when the Nest Hub is idle/stopped so we never interrupt music or video.
  if echo "$STATUS" | grep -qiE "IDLE|STOPPED|No media|Nothing is playing|not casting"; then
    echo "[HearthHub] $(date '+%H:%M:%S') Hub idle — casting $URL"
    "$CATT" -d "$HUB" cast_site "$URL" >/dev/null 2>&1 || \
      echo "[HearthHub] $(date '+%H:%M:%S') Cast attempt failed; retrying in ${INTERVAL}s"
  fi

  sleep "$INTERVAL"
done
