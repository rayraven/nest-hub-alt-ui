import { CalendarDays, Timer } from 'lucide-react';
import type { CalendarEvent, HubTimer, PageId, WeatherData } from '../../types/hub';
import { WeatherIcon } from '../WeatherIcon';
import { formatRelativeUntil, formatTimerCompact } from '../../utils/format';

interface ClockHomePageProps {
  now: Date;
  clockFormat: '12h' | '24h';
  weather: WeatherData | null;
  weatherLoading: boolean;
  nextEvent: CalendarEvent | null;
  calendarLoading: boolean;
  activeTimer: HubTimer | null;
  onStartQuickTimer: (label: string, seconds: number) => void;
  onNavigate: (page: PageId) => void;
}

const HOME_PRESETS = [
  { label: '3m', fullLabel: '3 min timer', seconds: 180 },
  { label: '5m', fullLabel: '5 min timer', seconds: 300 },
  { label: '10m', fullLabel: '10 min timer', seconds: 600 },
  { label: '15m', fullLabel: '15 min timer', seconds: 900 },
];

export function ClockHomePage({
  now,
  clockFormat,
  weather,
  weatherLoading,
  nextEvent,
  calendarLoading,
  activeTimer,
  onStartQuickTimer,
  onNavigate,
}: ClockHomePageProps) {
  const rawHours = now.getHours();
  const displayHours =
    clockFormat === '24h'
      ? String(rawHours).padStart(2, '0')
      : String(rawHours % 12 || 12);
  const displayMinutes = String(now.getMinutes()).padStart(2, '0');
  const period = rawHours >= 12 ? 'PM' : 'AM';
  const dateString = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const ringRadius = 31;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const progress = activeTimer
    ? activeTimer.isComplete
      ? 0
      : Math.max(0, Math.min(1, activeTimer.remainingSeconds / Math.max(1, activeTimer.totalSeconds)))
    : 0;
  const dashOffset = ringCircumference * (1 - progress);

  return (
    <div className="flex h-full w-full items-center justify-center p-4 sm:p-6">
      <div className="grid h-full w-full max-w-6xl grid-cols-1 gap-4 md:grid-cols-[1.18fr_0.82fr] md:gap-5">
        {/* Left: Oversized Expressive Clock */}
        <div className="flex flex-col items-center justify-center rounded-[32px] bg-[var(--surface-1)] px-6 py-6 text-center transition-colors duration-300">
          <div className="font-display flex items-baseline justify-center font-semibold tracking-tight tabular-nums leading-none">
            <span className="text-[clamp(4.75rem,14vw,10.5rem)] text-[var(--ink)]">
              {displayHours}
            </span>
            <span className="px-1 text-[clamp(4rem,12vw,9rem)] text-[var(--ink-muted)] opacity-65">
              :
            </span>
            <span className="text-[clamp(4.75rem,14vw,10.5rem)] text-[var(--warm-accent)]">
              {displayMinutes}
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2.5 font-display text-lg font-medium text-[var(--ink-muted)] md:text-2xl">
            {clockFormat === '12h' && <span>{period}</span>}
            {clockFormat === '12h' && <span aria-hidden="true">·</span>}
            <span>{dateString}</span>
          </div>
        </div>

        {/* Right: Weather Glance + Next Calendar Event + Quick Timers */}
        <div className="grid grid-rows-[auto_1fr_auto] gap-3.5 md:gap-4">
          {/* Weather Glance */}
          <button
            type="button"
            onClick={() => onNavigate('weather')}
            className="m3-spring flex min-h-[84px] items-center justify-between gap-4 rounded-[28px] bg-[var(--surface-1)] px-6 py-4 text-left transition-transform duration-150 hover:bg-[var(--surface-2)] active:scale-[0.985]"
          >
            {weather ? (
              <>
                <div className="min-w-0">
                  <div className="font-display text-3xl font-semibold tabular-nums text-[var(--ink)] md:text-4xl">
                    {weather.currentTemp}° · {weather.conditionLabel}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-[var(--ink-muted)]">
                    {weather.locationName}
                    {weather.daily[0] && (
                      <span>
                        {' '}
                        · H {weather.daily[0].high}° / L {weather.daily[0].low}°
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#f9e7be] text-[#a26213] dark:bg-[#49381d] dark:text-[#f8cf76]">
                  <WeatherIcon
                    code={weather.weatherCode}
                    isDay={weather.isDay}
                    className="h-8 w-8"
                  />
                </div>
              </>
            ) : (
              <div className="flex w-full items-center justify-between">
                <div>
                  <p className="font-display text-xl font-medium text-[var(--ink)]">
                    {weatherLoading ? 'Loading live weather…' : 'Open weather'}
                  </p>
                  <p className="text-sm text-[var(--ink-muted)]">Tap to view forecast</p>
                </div>
                <WeatherIcon code={2} isDay className="h-8 w-8 text-[var(--ink-muted)]" />
              </div>
            )}
          </button>

          {/* Next Google Calendar Event */}
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="m3-spring flex flex-col justify-center rounded-[28px] bg-[var(--surface-1)] px-6 py-4 text-left transition-transform duration-150 hover:bg-[var(--surface-2)] active:scale-[0.985]"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-muted)]">
              <CalendarDays className="h-4 w-4 text-[var(--accent)]" />
              <span>Next event</span>
            </div>
            {calendarLoading && !nextEvent ? (
              <div className="mt-2.5 space-y-2">
                <div className="h-6 w-3/4 animate-pulse rounded-full bg-[var(--surface-2)]" />
                <div className="h-4 w-1/2 animate-pulse rounded-full bg-[var(--surface-2)]" />
              </div>
            ) : nextEvent ? (
              <div className="mt-1.5 min-w-0">
                <p className="truncate font-display text-2xl font-semibold text-[var(--ink)]">
                  {nextEvent.title}
                </p>
                <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
                  {nextEvent.isAllDay
                    ? 'All day'
                    : new Date(nextEvent.startMs).toLocaleTimeString([], {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                  <span aria-hidden="true"> · </span>
                  {nextEvent.startMs <= now.getTime()
                    ? 'Happening now'
                    : formatRelativeUntil(nextEvent.startMs, now.getTime())}
                  {nextEvent.location && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span className="truncate">{nextEvent.location}</span>
                    </>
                  )}
                </p>
              </div>
            ) : (
              <p className="mt-1.5 font-display text-xl font-medium text-[var(--ink-muted)]">
                Clear schedule ahead
              </p>
            )}
          </button>

          {/* Quick Timers Launcher (replacing Focus) */}
          <div className="flex items-center justify-between gap-4 rounded-[28px] bg-[var(--surface-1)] px-5 py-4">
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onNavigate('timers')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)]"
                >
                  <Timer className="h-4 w-4 text-[var(--warm-accent)]" />
                  Quick Timers
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {HOME_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onStartQuickTimer(preset.fullLabel, preset.seconds)}
                    className="m3-spring inline-flex h-[48px] min-w-[56px] flex-1 items-center justify-center rounded-full bg-[var(--surface-2)] px-3 font-display text-sm font-semibold text-[var(--ink)] transition-all duration-150 hover:bg-[var(--accent-container)] hover:text-[var(--on-accent-container)] active:scale-95"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {activeTimer && (
              <button
                type="button"
                onClick={() => onNavigate('timers')}
                className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full transition-transform active:scale-95"
                title={`Open ${activeTimer.label} timer`}
              >
                <svg className="h-full w-full -rotate-90" viewBox="0 0 76 76">
                  <circle
                    cx="38"
                    cy="38"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--surface-3)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="38"
                    cy="38"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--warm-accent)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center px-1 text-center">
                  <span className="max-w-[54px] truncate text-[10px] font-medium text-[var(--ink-muted)]">
                    {activeTimer.label}
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ink)]">
                    {activeTimer.isComplete
                      ? 'Done'
                      : formatTimerCompact(activeTimer.remainingSeconds)}
                  </span>
                </div>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
