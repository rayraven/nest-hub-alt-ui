import { useState } from 'react';
import { Pause, Play, Plus, RotateCcw, Trash2, Volume2, X } from 'lucide-react';
import type { HubTimer, TimerColorKey } from '../../types/hub';
import { SimpleKeyboard } from '../SimpleKeyboard';
import { formatTimerCompact } from '../../utils/format';

interface TimersPageProps {
  timers: HubTimer[];
  soundReady: boolean;
  onUnlockSound: () => void;
  onStartTimer: (label: string, seconds: number, color?: TimerColorKey) => void;
  onTogglePause: (id: string) => void;
  onAddMinute: (id: string) => void;
  onReset: (id: string) => void;
  onRemove: (id: string) => void;
}

const TIMER_STYLES: Record<
  TimerColorKey,
  { card: string; track: string; arc: string; btn: string }
> = {
  peach: {
    card: 'bg-[#fae1d2] text-[#4e2212] dark:bg-[#46291e] dark:text-[#fcd8c4]',
    track: 'rgba(182, 92, 58, 0.22)',
    arc: '#c6623d',
    btn: 'bg-[#c6623d] text-white dark:bg-[#ea9673] dark:text-[#331509]',
  },
  mint: {
    card: 'bg-[#cfe0d7] text-[#17362a] dark:bg-[#22362d] dark:text-[#cae8d9]',
    track: 'rgba(42, 102, 82, 0.22)',
    arc: '#2c6954',
    btn: 'bg-[#2c6954] text-white dark:bg-[#7cc2a8] dark:text-[#0d261d]',
  },
  iris: {
    card: 'bg-[#d8dcf7] text-[#222659] dark:bg-[#2b2e4d] dark:text-[#d8dbfc]',
    track: 'rgba(72, 78, 166, 0.22)',
    arc: '#4a52a8',
    btn: 'bg-[#4a52a8] text-white dark:bg-[#9aa1f2] dark:text-[#171a3e]',
  },
  butter: {
    card: 'bg-[#f8e7b2] text-[#4a370a] dark:bg-[#433617] dark:text-[#f8e5a2]',
    track: 'rgba(168, 122, 24, 0.22)',
    arc: '#b37e14',
    btn: 'bg-[#b37e14] text-white dark:bg-[#ebbf58] dark:text-[#302104]',
  },
  sky: {
    card: 'bg-[#d2e7f4] text-[#18384d] dark:bg-[#203443] dark:text-[#cbe5f6]',
    track: 'rgba(38, 104, 148, 0.22)',
    arc: '#2b6f9c',
    btn: 'bg-[#2b6f9c] text-white dark:bg-[#82c2ed] dark:text-[#0f2636]',
  },
  rose: {
    card: 'bg-[#f6d6e0] text-[#4f1d30] dark:bg-[#44222f] dark:text-[#f8cedc]',
    track: 'rgba(168, 66, 104, 0.22)',
    arc: '#a84268',
    btn: 'bg-[#a84268] text-white dark:bg-[#ea96b6] dark:text-[#361120]',
  },
};

const PRESETS: { label: string; short: string; seconds: number; color: TimerColorKey; tileTone: string }[] = [
  { label: 'Tea', short: '3m', seconds: 180, color: 'peach', tileTone: 'bg-[#fae1d2] text-[#4e2212] dark:bg-[#46291e] dark:text-[#fcd8c4]' },
  { label: 'Steep', short: '5m', seconds: 300, color: 'mint', tileTone: 'bg-[#cfe0d7] text-[#17362a] dark:bg-[#22362d] dark:text-[#cae8d9]' },
  { label: 'Eggs', short: '8m', seconds: 480, color: 'butter', tileTone: 'bg-[#f8e7b2] text-[#4a370a] dark:bg-[#433617] dark:text-[#f8e5a2]' },
  { label: 'Pasta', short: '10m', seconds: 600, color: 'mint', tileTone: 'bg-[#cfe0d7] text-[#17362a] dark:bg-[#22362d] dark:text-[#cae8d9]' },
  { label: 'Oven', short: '15m', seconds: 900, color: 'iris', tileTone: 'bg-[#d8dcf7] text-[#222659] dark:bg-[#2b2e4d] dark:text-[#d8dbfc]' },
  { label: 'Bake', short: '30m', seconds: 1800, color: 'sky', tileTone: 'bg-[#d2e7f4] text-[#18384d] dark:bg-[#203443] dark:text-[#cbe5f6]' },
  { label: 'Roast', short: '45m', seconds: 2700, color: 'rose', tileTone: 'bg-[#f6d6e0] text-[#4f1d30] dark:bg-[#44222f] dark:text-[#f8cedc]' },
];

export function TimersPage({
  timers,
  soundReady,
  onUnlockSound,
  onStartTimer,
  onTogglePause,
  onAddMinute,
  onReset,
  onRemove,
}: TimersPageProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const [labelKeyboardOpen, setLabelKeyboardOpen] = useState(false);
  const [customLabel, setCustomLabel] = useState('');
  const [digits, setDigits] = useState('0500'); // MMSS

  const pressDigit = (d: string) => {
    setDigits((prev) => (prev + d).slice(-4));
  };

  const handleStartCustom = () => {
    const padded = digits.padStart(4, '0');
    const mins = parseInt(padded.slice(0, 2), 10);
    const secs = parseInt(padded.slice(2, 4), 10);
    const total = mins * 60 + secs;
    if (total <= 0) return;
    onStartTimer(customLabel.trim() || 'Timer', total);
    setCustomLabel('');
    setDigits('0500');
    setCustomOpen(false);
  };

  const paddedDigits = digits.padStart(4, '0');

  return (
    <div className="flex h-full w-full flex-col justify-between gap-3 overflow-y-auto p-3 sm:p-4">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--ink)]">
          Quick Timers
        </h1>
        {!soundReady && (
          <button
            type="button"
            onClick={onUnlockSound}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--accent-container)] px-4 text-xs font-semibold text-[var(--on-accent-container)]"
          >
            <Volume2 className="h-4 w-4" />
            Enable chime sound
          </button>
        )}
      </div>

      {/* Active Timer Cards Grid */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center">
        {timers.length === 0 ? (
          <div className="flex w-full max-w-xl flex-col items-center justify-center rounded-[32px] bg-[var(--surface-1)] px-8 py-12 text-center">
            <p className="font-display text-2xl font-semibold text-[var(--ink)]">
              No active timers
            </p>
            <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
              Tap any preset below or create a custom duration to start counting down.
            </p>
          </div>
        ) : (
          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {timers.slice(0, 6).map((timer) => {
              const style = TIMER_STYLES[timer.color] || TIMER_STYLES.peach;
              const radius = 70;
              const circ = 2 * Math.PI * radius;
              const fraction = timer.isComplete
                ? 0
                : Math.max(0, Math.min(1, timer.remainingSeconds / Math.max(1, timer.totalSeconds)));
              const offset = circ * (1 - fraction);

              return (
                <div
                  key={timer.id}
                  className={`relative flex flex-col items-center justify-between rounded-[32px] p-5 transition-transform ${style.card}`}
                >
                  <button
                    type="button"
                    onClick={() => onRemove(timer.id)}
                    aria-label={`Delete ${timer.label} timer`}
                    className="absolute top-3.5 right-3.5 inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-black/10 opacity-75 transition-opacity hover:opacity-100 dark:bg-white/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>

                  <div className="relative flex h-[176px] w-[176px] items-center justify-center">
                    <svg className="h-full w-full -rotate-90" viewBox="0 0 176 176">
                      <circle
                        cx="88"
                        cy="88"
                        r={radius}
                        fill="none"
                        stroke={style.track}
                        strokeWidth="14"
                      />
                      <circle
                        cx="88"
                        cy="88"
                        r={radius}
                        fill="none"
                        stroke={style.arc}
                        strokeWidth="14"
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        strokeDashoffset={offset}
                        className="transition-all duration-300"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                      <span className="max-w-[110px] truncate text-sm font-medium opacity-80">
                        {timer.label}
                      </span>
                      <span className="font-mono text-3xl font-semibold tabular-nums">
                        {timer.isComplete ? 'Done' : formatTimerCompact(timer.remainingSeconds)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onAddMinute(timer.id)}
                      className="inline-flex h-[48px] min-w-[68px] items-center justify-center rounded-full bg-white/75 px-4 text-sm font-semibold text-[#1f1a17] transition-transform active:scale-95 dark:bg-black/25 dark:text-white"
                    >
                      +1m
                    </button>
                    <button
                      type="button"
                      onClick={() => onTogglePause(timer.id)}
                      aria-label={timer.isRunning ? 'Pause timer' : 'Resume timer'}
                      className={`inline-flex h-[48px] w-[48px] items-center justify-center rounded-full transition-transform active:scale-95 ${style.btn}`}
                    >
                      {timer.isRunning ? (
                        <Pause className="h-5 w-5" />
                      ) : (
                        <Play className="h-5 w-5 translate-x-[1px]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onReset(timer.id)}
                      aria-label="Reset timer"
                      className="inline-flex h-[48px] w-[48px] items-center justify-center rounded-full bg-white/75 text-[#1f1a17] transition-transform active:scale-95 dark:bg-black/25 dark:text-white"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Preset Tiles */}
      <div className="mx-auto grid w-full max-w-6xl grid-cols-4 gap-2.5 sm:grid-cols-8">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onStartTimer(preset.label, preset.seconds, preset.color)}
            className={`m3-spring flex min-h-[68px] flex-col items-center justify-center rounded-3xl px-2 py-2.5 transition-transform active:scale-95 ${preset.tileTone}`}
          >
            <span className="font-display text-lg font-semibold leading-tight tabular-nums">
              {preset.short}
            </span>
            <span className="text-xs opacity-80">{preset.label}</span>
          </button>
        ))}

        <button
          type="button"
          onClick={() => setCustomOpen(true)}
          className="m3-spring flex min-h-[68px] flex-col items-center justify-center rounded-3xl bg-[var(--surface-2)] px-2 py-2.5 text-[var(--ink)] transition-transform hover:bg-[var(--surface-3)] active:scale-95"
        >
          <Plus className="h-5 w-5" />
          <span className="text-xs font-medium">Custom</span>
        </button>
      </div>

      {/* Custom Timer Keypad Modal */}
      {customOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setCustomOpen(false)}
        >
          <div
            className="max-h-[94vh] w-full max-w-sm overflow-y-auto rounded-[28px] bg-[var(--surface-1)] p-5 text-[var(--ink)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">Custom Timer</h2>
              <button
                type="button"
                onClick={() => setCustomOpen(false)}
                aria-label="Close custom timer"
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[var(--surface-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              type="text"
              readOnly
              value={customLabel}
              onClick={() => setLabelKeyboardOpen(true)}
              onFocus={() => setLabelKeyboardOpen(true)}
              maxLength={24}
              placeholder="Tap to name timer (e.g. Croissants)"
              className="mb-4 h-[46px] w-full cursor-pointer rounded-2xl bg-[var(--surface-2)] px-4 text-sm text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />

            <div className="mb-4 rounded-2xl bg-[var(--surface-2)] py-3 text-center font-mono text-4xl font-semibold tabular-nums">
              {paddedDigits.slice(0, 2)}:{paddedDigits.slice(2, 4)}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'].map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    if (key === '⌫') setDigits((prev) => '0' + prev.slice(0, -1));
                    else if (key === '00') setDigits((prev) => (prev + '00').slice(-4));
                    else pressDigit(key);
                  }}
                  className="h-[52px] rounded-2xl bg-[var(--surface-2)] font-display text-xl font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface-3)] active:scale-95"
                >
                  {key}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleStartCustom}
              className="mt-4 h-[50px] w-full rounded-full bg-[var(--accent)] font-display text-base font-semibold text-[var(--on-accent)] transition-opacity hover:opacity-92"
            >
              Start Timer
            </button>
          </div>
        </div>
      )}

      <SimpleKeyboard
        isOpen={labelKeyboardOpen}
        label="Label"
        value={customLabel}
        placeholder="Croissants, Bread, Tea"
        maxLength={24}
        onChange={setCustomLabel}
        onDone={() => setLabelKeyboardOpen(false)}
      />
    </div>
  );
}
