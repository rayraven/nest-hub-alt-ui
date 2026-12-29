import { useEffect, useState } from 'react';
import { Delete } from 'lucide-react';

interface SimpleKeyboardProps {
  isOpen: boolean;
  label: string;
  value: string;
  placeholder?: string;
  maxLength?: number;
  onChange: (nextValue: string) => void;
  onDone: () => void;
}

const NUMBER_ROW = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
const TOP_ROW = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
const MID_ROW = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
const BOT_ROW = ['Z', 'X', 'C', 'V', 'B', 'N', 'M'];

export function SimpleKeyboard({
  isOpen,
  label,
  value,
  placeholder,
  maxLength = 200,
  onChange,
  onDone,
}: SimpleKeyboardProps) {
  const [shifted, setShifted] = useState(true);

  // Reset auto-shift when opened on an empty field
  useEffect(() => {
    if (isOpen) {
      setShifted(value.length === 0);
    }
  }, [isOpen, label]);

  // Allow physical keyboard input too when testing on desktop
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        onDone();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        onChange(value.slice(0, -1));
      } else if (e.key === ' ') {
        e.preventDefault();
        if (value.length < maxLength) onChange(value + ' ');
      } else if (/^[a-zA-Z0-9]$/.test(e.key)) {
        e.preventDefault();
        if (value.length < maxLength) onChange(value + e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, value, maxLength, onChange, onDone]);

  if (!isOpen) return null;

  const appendChar = (char: string, isLetter: boolean) => {
    if (value.length >= maxLength) return;
    const output = isLetter ? (shifted ? char.toUpperCase() : char.toLowerCase()) : char;
    onChange(value + output);
    if (isLetter && shifted) setShifted(false);
  };

  const handleBackspace = () => {
    onChange(value.slice(0, -1));
  };

  const handleSpace = () => {
    if (value.length >= maxLength) return;
    onChange(value + ' ');
  };

  const keyBase =
    'm3-spring flex h-[48px] select-none items-center justify-center rounded-full bg-white font-display text-lg font-semibold text-[#1f1a17] shadow-xs transition-transform active:scale-92 dark:bg-[#3a312b] dark:text-[#f7efe6]';

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col justify-end bg-black/35 backdrop-blur-[2px]"
      onClick={onDone}
      role="dialog"
      aria-modal="true"
      aria-label={`On-screen keyboard for ${label}`}
    >
      <div
        className="w-full rounded-t-[32px] bg-[#efe9df] px-3 pt-3.5 pb-4 text-[#1f1a17] shadow-2xl dark:bg-[#231d19] dark:text-[#f7efe6] sm:px-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Live Field Preview */}
        <div className="mx-auto mb-3 flex w-full max-w-4xl items-center justify-between gap-3 px-1">
          <div className="flex min-w-0 flex-1 items-center gap-3 rounded-full border border-black/15 bg-white/85 px-5 py-2.5 dark:border-white/15 dark:bg-[#191411]">
            <span className="shrink-0 text-xs font-semibold text-[var(--ink-muted)]">
              {label}
            </span>
            <span className="truncate font-display text-base font-medium sm:text-lg">
              {value ? (
                <>
                  <span>{value}</span>
                  <span className="ml-0.5 inline-block h-5 w-[2px] animate-pulse bg-[var(--accent)] align-middle" />
                </>
              ) : (
                <span className="text-[var(--ink-muted)] opacity-75">
                  {placeholder || 'Tap keys below'}
                </span>
              )}
            </span>
          </div>
          <span className="hidden shrink-0 font-mono text-xs text-[var(--ink-muted)] sm:inline">
            {value.length}/{maxLength}
          </span>
        </div>

        {/* Keys Stack: Numbers + Letters only */}
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-2">
          {/* Row 1: Numbers 1-0 */}
          <div className="grid grid-cols-10 gap-1.5 sm:gap-2">
            {NUMBER_ROW.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => appendChar(num, false)}
                className={keyBase}
              >
                {num}
              </button>
            ))}
          </div>

          {/* Row 2: Q-P */}
          <div className="grid grid-cols-10 gap-1.5 sm:gap-2">
            {TOP_ROW.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => appendChar(ch, true)}
                className={keyBase}
              >
                {shifted ? ch : ch.toLowerCase()}
              </button>
            ))}
          </div>

          {/* Row 3: A-L */}
          <div className="mx-auto grid w-[92%] grid-cols-9 gap-1.5 sm:gap-2">
            {MID_ROW.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => appendChar(ch, true)}
                className={keyBase}
              >
                {shifted ? ch : ch.toLowerCase()}
              </button>
            ))}
          </div>

          {/* Row 4: Shift + Z-M + Backspace */}
          <div className="grid grid-cols-[1.55fr_repeat(7,1fr)_1.75fr] gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setShifted((s) => !s)}
              className={`m3-spring flex h-[48px] select-none items-center justify-center rounded-full px-2 font-display text-sm font-semibold transition-all active:scale-94 sm:text-base ${
                shifted
                  ? 'bg-[#d4ccc0] text-[#1f1a17] ring-2 ring-[#2c4a42]/45 dark:bg-[#4e4239] dark:text-white dark:ring-[#f2b48c]/60'
                  : 'bg-[#dfd8cc] text-[#554b41] dark:bg-[#312924] dark:text-[#cabcb0]'
              }`}
            >
              Shift
            </button>
            {BOT_ROW.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => appendChar(ch, true)}
                className={keyBase}
              >
                {shifted ? ch : ch.toLowerCase()}
              </button>
            ))}
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Backspace"
              className="m3-spring flex h-[48px] select-none items-center justify-center gap-1.5 rounded-full bg-[#f09782] px-2 font-display text-sm font-semibold text-[#38140b] transition-transform active:scale-94 dark:bg-[#b85a47] dark:text-[#fff3ef] sm:text-base"
            >
              <Delete className="h-4 w-4 shrink-0 sm:hidden" />
              <span className="hidden sm:inline">Backspace</span>
            </button>
          </div>

          {/* Row 5: Space + Done */}
          <div className="grid grid-cols-[1fr_132px] gap-2 sm:grid-cols-[1fr_180px]">
            <button
              type="button"
              onClick={handleSpace}
              className="m3-spring flex h-[48px] select-none items-center justify-center rounded-full bg-white font-display text-base font-medium text-[#1f1a17] shadow-xs transition-transform active:scale-[0.98] dark:bg-[#3a312b] dark:text-[#f7efe6]"
            >
              Space
            </button>
            <button
              type="button"
              onClick={onDone}
              className="m3-spring flex h-[48px] select-none items-center justify-center rounded-full bg-[#2c4a42] font-display text-base font-semibold text-white transition-transform active:scale-95 dark:bg-[#f2b48c] dark:text-[#1f1611]"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
