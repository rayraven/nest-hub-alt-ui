import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface SimpleTimePickerProps {
  isOpen: boolean;
  label: string;
  value: string; // 24-hour "HH:mm"
  onChange: (nextTime: string) => void;
  onClose: () => void;
}

const HOURS_12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTE_PRESETS = [0, 15, 30, 45];

function parseTime24(value: string): { hour12: number; minute: number; period: 'AM' | 'PM' } {
  const [hStr = '9', mStr = '0'] = value.split(':');
  const h24 = Math.max(0, Math.min(23, Number(hStr) || 0));
  const minute = Math.max(0, Math.min(59, Number(mStr) || 0));
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const hour12 = h24 % 12 || 12;
  return { hour12, minute, period };
}

function toTime24(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  let h24 = hour12 % 12;
  if (period === 'PM') h24 += 12;
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function formatTimeDisplay(value: string): string {
  const { hour12, minute, period } = parseTime24(value);
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

export function SimpleTimePicker({
  isOpen,
  label,
  value,
  onChange,
  onClose,
}: SimpleTimePickerProps) {
  const [hour12, setHour12] = useState(9);
  const [minute, setMinute] = useState(0);
  const [period, setPeriod] = useState<'AM' | 'PM'>('AM');

  useEffect(() => {
    if (isOpen) {
      const parsed = parseTime24(value);
      setHour12(parsed.hour12);
      setMinute(parsed.minute);
      setPeriod(parsed.period);
    }
  }, [isOpen, value]);

  if (!isOpen) return null;

  const nudgeMinute = (delta: number) => {
    setMinute((m) => (m + delta + 60) % 60);
  };

  const handleConfirm = () => {
    onChange(toTime24(hour12, minute, period));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Choose ${label}`}
    >
      <div
        className="w-full max-w-md space-y-4 rounded-[32px] bg-[var(--surface-1)] p-5 text-[var(--ink)] shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold">{label}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close time chooser"
            className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Readout + AM/PM Pill */}
        <div className="flex items-center justify-between gap-3 rounded-[24px] bg-[var(--surface-2)] px-5 py-3">
          <span className="font-display text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl">
            {hour12}:{String(minute).padStart(2, '0')}
          </span>
          <div className="flex items-center gap-1 rounded-full bg-[var(--surface-1)] p-1">
            {(['AM', 'PM'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`min-h-[40px] min-w-[54px] rounded-full font-display text-sm font-semibold transition-colors ${
                  period === p
                    ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Hour Grid (1–12) */}
        <div className="space-y-1.5">
          <p className="px-1 text-xs font-semibold text-[var(--ink-muted)]">Hour</p>
          <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
            {HOURS_12.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHour12(h)}
                className={`m3-spring flex h-[46px] items-center justify-center rounded-full font-display text-base font-semibold tabular-nums transition-transform active:scale-94 ${
                  hour12 === h
                    ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                    : 'bg-[var(--surface-2)] text-[var(--ink)] hover:bg-[var(--surface-3)]'
                }`}
              >
                {h}
              </button>
            ))}
          </div>
        </div>

        {/* Minute Presets + Fine Tune */}
        <div className="space-y-1.5">
          <p className="px-1 text-xs font-semibold text-[var(--ink-muted)]">Minutes</p>
          <div className="grid grid-cols-[1fr_repeat(4,1.15fr)_1fr] gap-1.5">
            <button
              type="button"
              onClick={() => nudgeMinute(-5)}
              aria-label="Subtract 5 minutes"
              className="flex h-[46px] items-center justify-center rounded-full bg-[var(--surface-2)] font-mono text-xs font-semibold text-[var(--ink-muted)] hover:bg-[var(--surface-3)] hover:text-[var(--ink)] active:scale-94"
            >
              −5
            </button>
            {MINUTE_PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMinute(m)}
                className={`m3-spring flex h-[46px] items-center justify-center rounded-full font-display text-sm font-semibold tabular-nums transition-transform active:scale-94 sm:text-base ${
                  minute === m
                    ? 'bg-[var(--accent-container)] text-[var(--on-accent-container)] ring-2 ring-[var(--accent)]/40'
                    : 'bg-[var(--surface-2)] text-[var(--ink)] hover:bg-[var(--surface-3)]'
                }`}
              >
                :{String(m).padStart(2, '0')}
              </button>
            ))}
            <button
              type="button"
              onClick={() => nudgeMinute(5)}
              aria-label="Add 5 minutes"
              className="flex h-[46px] items-center justify-center rounded-full bg-[var(--surface-2)] font-mono text-xs font-semibold text-[var(--ink-muted)] hover:bg-[var(--surface-3)] hover:text-[var(--ink)] active:scale-94"
            >
              +5
            </button>
          </div>
        </div>

        {/* Confirm */}
        <button
          type="button"
          onClick={handleConfirm}
          className="h-[48px] w-full rounded-full bg-[var(--accent)] font-display text-base font-semibold text-[var(--on-accent)] transition-transform active:scale-[0.98]"
        >
          Set Time
        </button>
      </div>
    </div>
  );
}
