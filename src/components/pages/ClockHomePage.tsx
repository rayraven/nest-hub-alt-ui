import { useState } from 'react';
import { Droplets, Moon, Pause, Play, Sunrise, Sunset } from 'lucide-react';
import type {
  CalendarEvent,
  HouseholdNote,
  HubTimer,
  PageId,
  TimerColorKey,
  WeatherData,
} from '../../types/hub';
import { getAtmosphereStyles } from '../../services/weather';
import { AtmosphereOverlay } from '../AtmosphereOverlay';
import { WeatherIcon } from '../WeatherIcon';
import { formatRelativeUntil, formatTimerCompact } from '../../utils/format';

interface ClockHomePageProps {
  now: Date;
  clockFormat: '12h' | '24h';
  onToggleClockFormat: () => void;
  weather: WeatherData | null;
  weatherLoading: boolean;
  nextEvent: CalendarEvent | null;
  pinnedNote: HouseholdNote | null;
  timers: HubTimer[];
  onTogglePauseTimer: (id: string) => void;
  onStartQuickTimer: (label: string, seconds: number, color?: TimerColorKey) => void;
  onNavigate: (page: PageId) => void;
}

const HOME_PRESETS: { label: string; fullLabel: string; seconds: number; color: TimerColorKey }[] = [
  { label: '5m', fullLabel: '5 min timer', seconds: 300, color: 'mint' },
  { label: '10m', fullLabel: '10 min timer', seconds: 600, color: 'iris' },
  { label: '15m', fullLabel: 'Hash Browns', seconds: 900, color: 'butter' },
  { label: 'Pizza', fullLabel: 'Frozen Pizza', seconds: 960, color: 'peach' },
  { label: '20m', fullLabel: 'Croissants', seconds: 1200, color: 'sky' },
];

const TIMER_PILL_STYLES: Record<
  TimerColorKey,
  { bg: string; track: string; arc: string }
> = {
  peach: {
    bg: 'bg-[#f8c9b2] text-[#472011] dark:bg-[#492c20] dark:text-[#fcd8c4]',
    track: 'rgba(182, 92, 58, 0.25)',
    arc: '#c6623d',
  },
  mint: {
    bg: 'bg-[#c5dfd2] text-[#17362a] dark:bg-[#23382e] dark:text-[#cbe9da]',
    track: 'rgba(42, 102, 82, 0.25)',
    arc: '#2c6954',
  },
  iris: {
    bg: 'bg-[#d4d9f7] text-[#222659] dark:bg-[#2b2f4e] dark:text-[#d9dcff]',
    track: 'rgba(72, 78, 166, 0.25)',
    arc: '#4a52a8',
  },
  butter: {
    bg: 'bg-[#f7e4ad] text-[#4a370a] dark:bg-[#433617] dark:text-[#f8e5a2]',
    track: 'rgba(168, 122, 24, 0.25)',
    arc: '#b37e14',
  },
  sky: {
    bg: 'bg-[#cde4f3] text-[#18384d] dark:bg-[#203443] dark:text-[#cbe5f6]',
    track: 'rgba(38, 104, 148, 0.25)',
    arc: '#2b6f9c',
  },
  rose: {
    bg: 'bg-[#f4d2de] text-[#4f1d30] dark:bg-[#44222f] dark:text-[#f8cedc]',
    track: 'rgba(168, 66, 104, 0.25)',
    arc: '#a84268',
  },
};

function isPrecipCode(code: number): boolean {
  return (code >= 51 && code <= 86) || code >= 95;
}

function formatDaylightCountdown(targetMs: number, nowMs: number, label: string): string {
  const diffMins = Math.max(1, Math.round((targetMs - nowMs) / 60000));
  const hrs = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  if (hrs <= 0) return `${label} in ${mins}m`;
  if (mins === 0) return `${label} in ${hrs}h`;
  return `${label} in ${hrs}h ${mins}m`;
}

export function ClockHomePage({
  now,
  clockFormat,
  onToggleClockFormat,
  weather,
  weatherLoading,
  nextEvent,
  pinnedNote,
  timers,
  onTogglePauseTimer,
  onStartQuickTimer,
  onNavigate,
}: ClockHomePageProps) {
  const [dimClockOpen, setDimClockOpen] = useState(false);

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

  // Solar daylight arc from real sunrise/sunset (fallback 6:30–18:30 local)
  const nowMs = now.getTime();
  const dayStart = new Date(now);
  dayStart.setHours(6, 30, 0, 0);
  const dayEnd = new Date(now);
  dayEnd.setHours(18, 30, 0, 0);
  const riseMs =
    weather && Number.isFinite(weather.sunriseMs) ? weather.sunriseMs : dayStart.getTime();
  const setMs =
    weather && Number.isFinite(weather.sunsetMs) ? weather.sunsetMs : dayEnd.getTime();
  const solarSpan = Math.max(1, setMs - riseMs);
  const t = Math.max(0, Math.min(1, (nowMs - riseMs) / solarSpan));
  const solarPct = t * 100;
  const isBeforeSunrise = nowMs < riseMs;
  const isAfterSunset = nowMs >= setMs;
  const isNightNow = isBeforeSunrise || isAfterSunset;

  // Quadratic Bezier point along M 18 40 Q 140 2 262 40
  const sunX = (1 - t) * (1 - t) * 18 + 2 * (1 - t) * t * 140 + t * t * 262;
  const sunY = (1 - t) * (1 - t) * 40 + 2 * (1 - t) * t * 2 + t * t * 40;

  const daylightLine = isBeforeSunrise
    ? formatDaylightCountdown(riseMs, nowMs, 'Sunrise')
    : isAfterSunset
      ? weather?.sunrise && weather.sunrise !== '--'
        ? `Sunrise at ${weather.sunrise}`
        : 'After sunset'
      : formatDaylightCountdown(setMs, nowMs, 'Sunset');

  const sunriseLabel =
    weather?.sunrise && weather.sunrise !== '--' ? weather.sunrise : '06:30';
  const sunsetLabel =
    weather?.sunset && weather.sunset !== '--' ? weather.sunset : '18:30';

  const visibleTimers = [...timers]
    .sort((a, b) => {
      if (a.isComplete !== b.isComplete) return a.isComplete ? -1 : 1;
      if (a.isRunning !== b.isRunning) return a.isRunning ? -1 : 1;
      return a.remainingSeconds - b.remainingSeconds;
    })
    .slice(0, 2);

  const runningTimer = visibleTimers.find((item) => item.isRunning || item.isComplete) || null;

  const weatherKind = weather?.atmosphere || 'partly-cloudy';
  const weatherTheme = getAtmosphereStyles(weatherKind);
  const nextSixHours = weather?.hourly?.slice(0, 6) || [];
  const showPrecipRow =
    isPrecipCode(weather?.weatherCode ?? 0) ||
    nextSixHours.some((h) => h.precipChance > 0);

  return (
    <div className="flex h-full w-full items-center justify-center p-3.5 sm:p-5">
      <div className="grid h-full w-full max-w-6xl grid-cols-1 gap-3.5 md:grid-cols-[0.88fr_1.12fr] md:gap-4">
        {/* LEFT COLUMN: Clock + Solar Arc stacked above Active Timers */}
        <div className="grid min-h-0 grid-rows-[1.18fr_0.82fr] gap-3.5 md:gap-4">
          {/* Expressive Clock Card */}
          <div className="relative flex flex-col items-center justify-center rounded-[30px] bg-[#e8eef3] px-5 py-4 text-center text-[#1a2636] transition-colors duration-300 dark:bg-[#1f2836] dark:text-[#edf2f7]">
            {/* Subtle Dim Night Clock button */}
            <button
              type="button"
              onClick={() => setDimClockOpen(true)}
              aria-label="Open dim night clock"
              title="Dim night clock"
              className="absolute top-3 right-3 inline-flex h-[36px] w-[36px] items-center justify-center rounded-full bg-white/65 text-[#36506b] transition-colors hover:bg-white/90 hover:text-[#1a2636] active:scale-92 dark:bg-white/10 dark:text-[#a8bfd6] dark:hover:bg-white/20 dark:hover:text-white"
            >
              <Moon className="h-4 w-4" />
            </button>

            {/* Bigger room-readable digits — tap to flip 12h / 24h */}
            <button
              type="button"
              onClick={onToggleClockFormat}
              title={`Tap to switch to ${clockFormat === '12h' ? '24-hour' : '12-hour'} format`}
              className="m3-spring font-display flex items-baseline justify-center font-semibold tracking-tight tabular-nums leading-none transition-transform active:scale-[0.98]"
            >
              <span className="text-[clamp(4.4rem,10.6vw,7.25rem)] text-[#1a2636] dark:text-[#edf2f7]">
                {displayHours}
              </span>
              <span className="colon-pulse px-0.5 text-[clamp(3.8rem,9vw,6.1rem)] text-[#4a6078] dark:text-[#a2b6cc]">
                :
              </span>
              <span className="text-[clamp(4.4rem,10.6vw,7.25rem)] text-[#2f5e85] dark:text-[#8ec2eb]">
                {displayMinutes}
              </span>
              {clockFormat === '12h' && (
                <span className="ml-2 font-display text-[clamp(1.1rem,2.4vw,1.6rem)] font-semibold tracking-normal text-[#4a6078] dark:text-[#a2b6cc]">
                  {period}
                </span>
              )}
            </button>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 font-display text-base font-medium text-[#4a6078] dark:text-[#a2b6cc] sm:text-lg">
              <span>{dateString}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#1a3450] dark:text-[#d5e6f7]">
                {daylightLine}
              </span>
            </div>

            {/* Sunrise-to-Sunset Curved Arc with Glowing Sun Dot */}
            <div className="mt-2.5 w-full max-w-[336px]">
              <svg
                viewBox="0 0 280 50"
                className="h-[50px] w-full overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#f5b867" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#f5b867" stopOpacity="0" />
                  </radialGradient>
                </defs>
                {/* Faint full arc track */}
                <path
                  d="M 18 40 Q 140 2 262 40"
                  fill="none"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray="4 6"
                  className="stroke-[#2f5e85]/22 dark:stroke-[#8ec2eb]/24"
                />
                {/* Elapsed daylight arc */}
                {!isBeforeSunrise && (
                  <path
                    d="M 18 40 Q 140 2 262 40"
                    fill="none"
                    stroke="var(--warm-accent)"
                    strokeWidth="5"
                    strokeLinecap="round"
                    pathLength="100"
                    strokeDasharray={`${solarPct} 100`}
                    opacity={isAfterSunset ? 0.45 : 0.95}
                  />
                )}
                {/* Horizon base line */}
                <line
                  x1="10"
                  y1="42"
                  x2="270"
                  y2="42"
                  strokeWidth="1.5"
                  className="stroke-[#2f5e85]/18 dark:stroke-white/16"
                />
                {/* Glowing sun dot during daylight */}
                {!isNightNow && (
                  <>
                    <circle cx={sunX} cy={sunY} r="15" fill="url(#sunGlow)" />
                    <circle
                      cx={sunX}
                      cy={sunY}
                      r="6.5"
                      fill="#f8cb7e"
                      strokeWidth="2.5"
                      className="stroke-[#e8eef3] dark:stroke-[#1f2836]"
                    />
                  </>
                )}
              </svg>
              <div className="mt-1 flex items-center justify-between px-0.5 font-mono text-sm font-semibold tabular-nums text-[#334d68] dark:text-[#c6d8ec] sm:text-base">
                <span className="inline-flex items-center gap-1.5">
                  <Sunrise className="h-5 w-5 shrink-0 text-[var(--warm-accent)]" />
                  {sunriseLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  {sunsetLabel}
                  <Sunset className="h-5 w-5 shrink-0 text-[var(--warm-accent)]" />
                </span>
              </div>
            </div>
          </div>

          {/* Active Timers + Quick Chips */}
          <div className="flex min-h-0 flex-col justify-between gap-2.5 rounded-[30px] bg-[var(--surface-1)] px-4 py-3.5 sm:px-5 sm:py-4">
            <button
              type="button"
              onClick={() => onNavigate('timers')}
              className="w-fit font-display text-base font-semibold text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
            >
              Active Timers
            </button>

            {visibleTimers.length > 0 ? (
              <div
                className={`grid gap-2.5 ${
                  visibleTimers.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                }`}
              >
                {visibleTimers.map((timer) => {
                  const style = TIMER_PILL_STYLES[timer.color] || TIMER_PILL_STYLES.peach;
                  const radius = 19;
                  const circ = 2 * Math.PI * radius;
                  const frac = timer.isComplete
                    ? 0
                    : Math.max(0, Math.min(1, timer.remainingSeconds / Math.max(1, timer.totalSeconds)));
                  const dashOffset = circ * (1 - frac);

                  return (
                    <div
                      key={timer.id}
                      className={`flex items-center justify-between gap-2 rounded-[22px] px-3.5 py-2.5 ${style.bg}`}
                    >
                      <button
                        type="button"
                        onClick={() => onNavigate('timers')}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-xs font-semibold opacity-90 sm:text-sm">
                          {timer.label}
                        </p>
                        <p className="font-mono text-base font-semibold tabular-nums leading-tight sm:text-lg">
                          {timer.isComplete ? 'Done' : formatTimerCompact(timer.remainingSeconds)}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => onTogglePauseTimer(timer.id)}
                        aria-label={timer.isRunning ? `Pause ${timer.label}` : `Resume ${timer.label}`}
                        className="relative flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full transition-transform active:scale-92"
                      >
                        <svg className="h-full w-full -rotate-90" viewBox="0 0 44 44">
                          <circle
                            cx="22"
                            cy="22"
                            r={radius}
                            fill="none"
                            stroke={style.track}
                            strokeWidth="3.5"
                          />
                          <circle
                            cx="22"
                            cy="22"
                            r={radius}
                            fill="none"
                            stroke={style.arc}
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeDasharray={circ}
                            strokeDashoffset={dashOffset}
                            className="transition-all duration-300"
                          />
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center">
                          {timer.isRunning ? (
                            <Pause className="h-3.5 w-3.5 fill-current" />
                          ) : (
                            <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-current" />
                          )}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center rounded-[20px] bg-[var(--surface-2)]/70 px-4 py-3 text-center text-sm text-[var(--ink-muted)]">
                No timers running — tap a quick chip below
              </div>
            )}

            {/* Quick Timer Chips */}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {HOME_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onStartQuickTimer(preset.fullLabel, preset.seconds, preset.color)}
                  className="m3-spring flex h-[42px] items-center justify-center rounded-full bg-[var(--surface-2)] px-1.5 font-display text-xs font-semibold text-[var(--ink)] transition-all hover:bg-[var(--accent-container)] hover:text-[var(--on-accent-container)] active:scale-94 sm:text-sm"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Big Animated Weather Hero + 2-Up Event & Pinned Note */}
        <div className="grid min-h-0 grid-rows-[1.48fr_0.52fr] gap-3.5 md:gap-4">
          {/* Big Weather-Reactive Animated Hero Card */}
          <button
            type="button"
            onClick={() => onNavigate('weather')}
            className="m3-spring relative flex min-h-0 flex-col justify-between overflow-hidden rounded-[30px] text-left transition-transform active:scale-[0.99]"
            style={{ background: weatherTheme.background, color: weatherTheme.textColor }}
          >
            <AtmosphereOverlay kind={weatherKind} />

            {/* Upper Weather Summary */}
            <div className="relative z-10 flex flex-1 flex-col justify-end px-6 pt-5 pb-3">
              {weather ? (
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-display text-[clamp(3.25rem,7vw,4.5rem)] font-medium leading-none tracking-tight tabular-nums">
                    {weather.currentTemp}°
                  </span>
                  <div className="flex items-center gap-2">
                    <WeatherIcon
                      code={weather.weatherCode}
                      isDay={weather.isDay}
                      className="h-7 w-7 opacity-95"
                    />
                    <span className="font-display text-lg font-medium sm:text-2xl">
                      {weather.conditionLabel} · {weather.locationName}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-display text-2xl font-medium">
                      {weatherLoading ? 'Loading weather…' : 'Open weather'}
                    </p>
                    <p className="text-sm opacity-80">Tap to choose a city</p>
                  </div>
                  <WeatherIcon code={2} isDay className="h-10 w-10 opacity-85" />
                </div>
              )}
            </div>

            {/* Bottom 6-Hour Forecast Strip with Rain/Snow % */}
            <div className="relative z-10 grid grid-cols-6 divide-x divide-white/10 bg-black/22 px-2 py-3 backdrop-blur-sm">
              {nextSixHours.length > 0
                ? nextSixHours.map((hr) => (
                    <div
                      key={hr.time}
                      className="flex flex-col items-center justify-center gap-1 px-1 text-center"
                    >
                      <span className="text-[11px] font-medium opacity-85 sm:text-xs">
                        {hr.hourLabel}
                      </span>
                      <span className="font-display text-base font-semibold tabular-nums leading-none sm:text-lg">
                        {hr.temp}°
                      </span>
                      <WeatherIcon
                        code={hr.weatherCode}
                        isDay={weather?.isDay ?? true}
                        className="h-4 w-4 opacity-90"
                      />
                      {showPrecipRow && (
                        <span className="inline-flex min-h-[14px] items-center gap-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#8cd9ff] sm:text-[11px]">
                          {hr.precipChance > 0 ? (
                            <>
                              <Droplets className="h-2.5 w-2.5 shrink-0" />
                              {hr.precipChance}%
                            </>
                          ) : (
                            '\u00A0'
                          )}
                        </span>
                      )}
                    </div>
                  ))
                : Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="flex flex-col items-center gap-1.5 py-1 opacity-40">
                      <span className="h-2.5 w-8 rounded-full bg-white/40" />
                      <span className="h-4 w-7 rounded-full bg-white/40" />
                    </div>
                  ))}
            </div>
          </button>

          {/* Bottom 2-Up Row: Next Event & Pinned Note */}
          <div className="grid min-h-0 grid-cols-2 gap-3.5 md:gap-4">
            {/* Next Event Card */}
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="m3-spring flex min-h-0 flex-col justify-center rounded-[28px] bg-[#a8b6ff] px-5 py-3.5 text-left text-[#181f4d] transition-transform active:scale-[0.985] dark:bg-[#2a3159] dark:text-[#e6e9ff]"
            >
              {nextEvent ? (
                <>
                  <p className="truncate font-display text-base font-semibold leading-snug sm:text-lg">
                    Next Event · {nextEvent.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs font-medium opacity-85 sm:text-sm">
                    {nextEvent.isAllDay
                      ? 'All day'
                      : new Date(nextEvent.startMs).toLocaleTimeString([], {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                    {' · '}
                    {nextEvent.startMs <= nowMs
                      ? 'Now'
                      : formatRelativeUntil(nextEvent.startMs, nowMs)}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-display text-base font-semibold sm:text-lg">Next Event</p>
                  <p className="mt-0.5 text-xs opacity-80 sm:text-sm">Clear schedule ahead</p>
                </>
              )}
            </button>

            {/* Pinned Note Card */}
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="m3-spring flex min-h-0 flex-col justify-center rounded-[28px] bg-[#f7e58d] px-5 py-3.5 text-left text-[#3a2d05] transition-transform active:scale-[0.985] dark:bg-[#493b1a] dark:text-[#fbe8a6]"
            >
              <p className="text-xs font-semibold opacity-80 sm:text-sm">
                {pinnedNote?.pinned ? 'Pinned Note ·' : 'Household Note ·'}
              </p>
              <p className="mt-0.5 line-clamp-2 font-display text-sm font-semibold leading-snug sm:text-base">
                {pinnedNote ? pinnedNote.text : 'Tap to leave a note for the house'}
              </p>
            </button>
          </div>
        </div>
      </div>

      {/* Dim Full-Screen Night Clock Mode (tap anywhere to exit) */}
      {dimClockOpen && (
        <button
          type="button"
          onClick={() => setDimClockOpen(false)}
          aria-label="Exit dim night clock"
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#0d0a08] text-[#d8b498] transition-opacity"
        >
          <div className="font-display flex items-baseline justify-center font-semibold tracking-tight tabular-nums leading-none">
            <span className="text-[clamp(6.5rem,21vw,14rem)]">{displayHours}</span>
            <span className="colon-pulse px-2 text-[clamp(5.5rem,17vw,12rem)] opacity-60">:</span>
            <span className="text-[clamp(6.5rem,21vw,14rem)] text-[#6e9cc0]">{displayMinutes}</span>
            {clockFormat === '12h' && (
              <span className="ml-3 text-[clamp(1.6rem,4vw,2.6rem)] font-medium opacity-55">
                {period}
              </span>
            )}
          </div>
          <p className="mt-4 font-display text-xl font-medium opacity-55">
            {dateString}
            {weather ? ` · ${weather.currentTemp}°` : ''}
          </p>
          {runningTimer && (
            <p className="mt-3 font-mono text-base tabular-nums opacity-50">
              {runningTimer.label} ·{' '}
              {runningTimer.isComplete ? 'Done' : formatTimerCompact(runningTimer.remainingSeconds)}
            </p>
          )}
          <span className="mt-10 text-xs font-medium opacity-30">Tap anywhere to wake</span>
        </button>
      )}
    </div>
  );
}
