import { useState } from 'react';
import { Check, Copy, Radio, Volume2, X } from 'lucide-react';
import type { HubPreferences, TempUnit, ThemeMode } from '../types/hub';

interface CastGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefs: HubPreferences;
  onUpdatePrefs: (patch: Partial<HubPreferences>) => void;
  wakeLockActive: boolean;
  soundReady: boolean;
  onUnlockSound: () => void;
}

export function CastGuideModal({
  isOpen,
  onClose,
  prefs,
  onUpdatePrefs,
  wakeLockActive,
  soundReady,
  onUnlockSound,
}: CastGuideModalProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentUrl =
    typeof window !== 'undefined' ? window.location.origin : 'http://192.168.1.100:8080';

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const selfHostCmd = `npm install && npm run build\npython3 -m http.server 8080 --directory dist`;
  const installCmd = `sudo apt update && sudo apt install -y python3-venv\npython3 -m venv ~/catt-env\n~/catt-env/bin/pip install --upgrade catt\n~/catt-env/bin/catt scan\n~/catt-env/bin/catt -d "Kitchen Display" cast_site "${currentUrl}"`;
  const keepAliveScript = `#!/usr/bin/env bash
CATT="$HOME/catt-env/bin/catt"
HUB="Kitchen Display"
URL="${currentUrl}"

while true; do
  STATUS=$("$CATT" -d "$HUB" status 2>/dev/null || echo "IDLE")
  if echo "$STATUS" | grep -qiE "IDLE|STOPPED|No media|Nothing is playing"; then
    "$CATT" -d "$HUB" cast_site "$URL"
  fi
  sleep 180
done`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] bg-[var(--surface-1)] text-[var(--ink)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--outline-subtle)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Radio className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="font-display text-xl font-semibold">Settings & Pi 4 Cast Guide</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--ink)] transition-colors hover:bg-[var(--surface-3)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Display Preferences */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--ink-muted)]">Display preferences</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-[var(--surface-2)] p-3.5">
                <p className="mb-2 text-xs font-medium text-[var(--ink-muted)]">Appearance</p>
                <div className="flex gap-1">
                  {(['auto', 'day', 'night'] as ThemeMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onUpdatePrefs({ themeMode: mode })}
                      className={`min-h-[38px] flex-1 rounded-full text-xs font-semibold capitalize transition-colors ${
                        prefs.themeMode === mode
                          ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                          : 'text-[var(--ink-muted)] hover:bg-[var(--surface-3)]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--surface-2)] p-3.5">
                <p className="mb-2 text-xs font-medium text-[var(--ink-muted)]">Temperature</p>
                <div className="flex gap-1">
                  {(['F', 'C'] as TempUnit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => onUpdatePrefs({ tempUnit: u })}
                      className={`min-h-[38px] flex-1 rounded-full text-xs font-semibold transition-colors ${
                        prefs.tempUnit === u
                          ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                          : 'text-[var(--ink-muted)] hover:bg-[var(--surface-3)]'
                      }`}
                    >
                      °{u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--surface-2)] p-3.5">
                <p className="mb-2 text-xs font-medium text-[var(--ink-muted)]">Clock format</p>
                <div className="flex gap-1">
                  {(['12h', '24h'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => onUpdatePrefs({ clockFormat: fmt })}
                      className={`min-h-[38px] flex-1 rounded-full text-xs font-semibold transition-colors ${
                        prefs.clockFormat === fmt
                          ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                          : 'text-[var(--ink-muted)] hover:bg-[var(--surface-3)]'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ink-muted)]">
                <span>Screen Wake Lock: {wakeLockActive ? 'Active' : 'Browser dependent'}</span>
                <span aria-hidden="true">·</span>
                <span>Timer chime: {soundReady ? 'Unlocked' : 'Tap to unlock'}</span>
              </div>
              {!soundReady && (
                <button
                  type="button"
                  onClick={onUnlockSound}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--on-accent)]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Enable Sound
                </button>
              )}
            </div>
          </section>

          {/* Raspberry Pi 4 Self-Hosting + Casting Guide */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--ink-muted)]">
              Self-host & cast from your Raspberry Pi 4
            </h3>
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              Because HearthHub now requires zero sign-in, you can serve it directly over plain HTTP
              on your home Wi-Fi and cast `http://&lt;pi-ip&gt;:8080` straight to your Nest Hub.
            </p>

            <div className="space-y-2 rounded-2xl bg-[var(--surface-2)] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--ink-muted)]">
                  One-command setup (builds, serves &amp; keeps cast alive on boot)
                </span>
                <button
                  type="button"
                  onClick={() => copyText('oneshot', 'bash scripts/setup-pi.sh')}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-3 text-xs font-medium text-[var(--ink)]"
                >
                  {copiedId === 'oneshot' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedId === 'oneshot' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-[var(--ink)]">
                bash scripts/setup-pi.sh
              </pre>
            </div>

            <div className="space-y-2 rounded-2xl bg-[var(--surface-2)] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--ink-muted)]">
                  Or run manually: build &amp; serve locally on the Pi 4
                </span>
                <button
                  type="button"
                  onClick={() => copyText('host', selfHostCmd)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-3 text-xs font-medium text-[var(--ink)]"
                >
                  {copiedId === 'host' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedId === 'host' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-[var(--ink)]">
                {selfHostCmd}
              </pre>
            </div>

            <div className="space-y-2 rounded-2xl bg-[var(--surface-2)] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--ink-muted)]">
                  2. Install catt & cast to your Nest Hub
                </span>
                <button
                  type="button"
                  onClick={() => copyText('install', installCmd)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-3 text-xs font-medium text-[var(--ink)]"
                >
                  {copiedId === 'install' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedId === 'install' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-[var(--ink)]">
                {installCmd}
              </pre>
            </div>

            <div className="space-y-2 rounded-2xl bg-[var(--surface-2)] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--ink-muted)]">
                  3. Idle-only keep-alive script (won&apos;t interrupt Spotify/YouTube)
                </span>
                <button
                  type="button"
                  onClick={() => copyText('loop', keepAliveScript)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-3 text-xs font-medium text-[var(--ink)]"
                >
                  {copiedId === 'loop' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedId === 'loop' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-[var(--ink)]">
                {keepAliveScript}
              </pre>
            </div>

            <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
              Everything (events, notes, timers, location, theme) saves locally in the browser with
              no accounts or expired tokens. Use the built-in on-screen keyboard to add events,
              notes, timer labels, or search cities directly on the Nest Hub.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
