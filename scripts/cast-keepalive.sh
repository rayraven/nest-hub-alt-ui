#!/usr/bin/env bash
set -uo pipefail

CATT="${CATT:-$HOME/catt-env/bin/catt}"
HUB="${HUB:?Set HUB to your Google Nest Hub device name}"
URL="${URL:?Set URL to your HearthHub HTTP address}"
INTERVAL="${INTERVAL:-180}"

echo "[HearthHub] Keep-alive started -> Hub: '$HUB' | URL: $URL | Check every ${INTERVAL}s"

while true; do
  STATUS="$("$CATT" -d "$HUB" status 2>&1 || true)"
  IS_IDLE=0

  # Never interrupt DashCast (already showing HearthHub) or active media playback.
  if echo "$STATUS" | grep -qiE "DashCast|PLAYING|PAUSED|BUFFERING"; then
    echo "[HearthHub] $(date '+%H:%M:%S') Busy/active — leaving screen alone."
  elif [ -z "$STATUS" ] || echo "$STATUS" | grep -qiE "IDLE|STOPPED|No media|Nothing is playing|not casting|Backdrop|Ambient"; then
    IS_IDLE=1
  elif echo "$STATUS" | grep -qi "Volume:" && ! echo "$STATUS" | grep -qiE "Title:|State:|App:"; then
    # Some firmware/catt versions return only Volume lines when the Hub is idle
    IS_IDLE=1
  else
    echo "[HearthHub] $(date '+%H:%M:%S') Status: $STATUS"
  fi

  if [ "$IS_IDLE" -eq 1 ]; then
    echo "[HearthHub] $(date '+%H:%M:%S') Hub idle — casting $URL"
    "$CATT" -d "$HUB" cast_site "$URL" || \
      echo "[HearthHub] $(date '+%H:%M:%S') Cast attempt failed; retrying in ${INTERVAL}s"
  fi

  sleep "$INTERVAL"
done
