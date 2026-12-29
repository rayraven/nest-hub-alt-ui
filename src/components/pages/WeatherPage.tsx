import { useMemo, useState } from 'react';
import { LocateFixed, MapPin, RefreshCw, Search, Sunrise, Sunset, X } from 'lucide-react';
import type { AtmosphereKind, CityResult, TempUnit, WeatherData } from '../../types/hub';
import { getAtmosphereStyles, searchCities } from '../../services/weather';
import { WeatherIcon } from '../WeatherIcon';

interface WeatherPageProps {
  weather: WeatherData | null;
  loading: boolean;
  error: string | null;
  unit: TempUnit;
  onRefresh: () => void;
  onSelectLocation: (loc: { name: string; latitude: number; longitude: number }) => void;
  onToggleUnit: () => void;
}

const RAIN_DROPS = Array.from({ length: 24 }, (_, i) => ({
  left: `${(i * 4.3 + (i % 3) * 1.7) % 100}%`,
  delay: `${(i * 0.27) % 2.4}s`,
  duration: `${1.05 + (i % 4) * 0.18}s`,
  height: `${18 + (i % 3) * 10}px`,
}));

const SNOW_FLAKES = Array.from({ length: 26 }, (_, i) => ({
  left: `${(i * 3.9 + (i % 5) * 1.3) % 100}%`,
  delay: `${(i * 0.45) % 5}s`,
  duration: `${5.5 + (i % 4) * 1.2}s`,
  size: `${3 + (i % 3) * 2}px`,
}));

const NIGHT_STARS = Array.from({ length: 22 }, (_, i) => ({
  left: `${(i * 4.7 + 3) % 96}%`,
  top: `${(i * 7.3 + 4) % 56}%`,
  delay: `${(i * 0.6) % 4}s`,
  size: `${2 + (i % 2) * 1.5}px`,
}));

function AtmosphereOverlay({ kind }: { kind: AtmosphereKind }) {
  if (kind === 'rain' || kind === 'storm') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="weather-anim absolute -top-20 -left-16 h-64 w-96 rounded-full bg-white/10 blur-3xl"
          style={{ animation: 'cloudFloat 14s ease-in-out infinite' }}
        />
        <div
          className="weather-anim absolute top-4 right-[-60px] h-56 w-80 rounded-full bg-teal-200/10 blur-3xl"
          style={{ animation: 'cloudFloat 18s ease-in-out infinite reverse' }}
        />
        {RAIN_DROPS.map((drop, i) => (
          <span
            key={i}
            className="weather-anim absolute top-0 w-[1.5px] rounded-full bg-sky-100/55"
            style={{
              left: drop.left,
              height: drop.height,
              animation: `rainFall ${drop.duration} linear ${drop.delay} infinite`,
            }}
          />
        ))}
      </div>
    );
  }
  if (kind === 'snow') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {SNOW_FLAKES.map((flake, i) => (
          <span
            key={i}
            className="weather-anim absolute top-0 rounded-full bg-white/80"
            style={{
              left: flake.left,
              width: flake.size,
              height: flake.size,
              animation: `snowDrift ${flake.duration} linear ${flake.delay} infinite`,
            }}
          />
        ))}
      </div>
    );
  }
  if (kind === 'clear-night') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {NIGHT_STARS.map((star, i) => (
          <span
            key={i}
            className="weather-anim absolute rounded-full bg-white"
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              animation: `starTwinkle 3.8s ease-in-out ${star.delay} infinite`,
            }}
          />
        ))}
      </div>
    );
  }
  if (kind === 'clear-day' || kind === 'sunset') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="weather-anim absolute -top-24 right-10 h-72 w-72 rounded-full bg-amber-100/25 blur-3xl"
          style={{ animation: 'cloudFloat 16s ease-in-out infinite' }}
        />
      </div>
    );
  }
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="weather-anim absolute -top-12 left-8 h-52 w-80 rounded-full bg-white/15 blur-3xl"
        style={{ animation: 'cloudFloat 15s ease-in-out infinite' }}
      />
      <div
        className="weather-anim absolute top-10 right-12 h-48 w-72 rounded-full bg-white/12 blur-3xl"
        style={{ animation: 'cloudFloat 19s ease-in-out infinite reverse' }}
      />
    </div>
  );
}

export function WeatherPage({
  weather,
  loading,
  error,
  unit,
  onRefresh,
  onSelectLocation,
  onToggleUnit,
}: WeatherPageProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  const atmosphereKind: AtmosphereKind = weather?.atmosphere || 'partly-cloudy';
  const theme = getAtmosphereStyles(atmosphereKind);

  const handleSearch = async (value: string) => {
    setQuery(value);
    if (value.trim().length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    try {
      const found = await searchCities(value);
      setResults(found);
    } finally {
      setSearching(false);
    }
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setGeoNotice('Geolocation is not available in this browser.');
      return;
    }
    setGeoNotice('Finding your location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoNotice(null);
        onSelectLocation({
          name: 'Current Location',
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
        });
        setPickerOpen(false);
      },
      () => {
        setGeoNotice('Location permission denied. Search for a city instead.');
      }
    );
  };

  // Sample 7 points across the next 24 hours for a sleek, legible sparkline
  const hourlySample = useMemo(() => {
    if (!weather?.hourly?.length) return [];
    const step = Math.max(1, Math.floor((weather.hourly.length - 1) / 6));
    const sampled = [];
    for (let i = 0; i < weather.hourly.length && sampled.length < 7; i += step) {
      sampled.push(weather.hourly[i]);
    }
    return sampled;
  }, [weather]);

  const curveGeometry = useMemo(() => {
    if (hourlySample.length < 2) return null;
    const width = 760;
    const height = 78;
    const padX = 28;
    const padY = 16;
    const temps = hourlySample.map((p) => p.temp);
    const min = Math.min(...temps);
    const max = Math.max(...temps);
    const span = Math.max(2, max - min);

    const points = hourlySample.map((p, idx) => {
      const x = padX + (idx / (hourlySample.length - 1)) * (width - padX * 2);
      const y = height - padY - ((p.temp - min) / span) * (height - padY * 2);
      return { x, y, ...p };
    });

    // Smooth quadratic bezier curve
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const cx = (prev.x + curr.x) / 2;
      d += ` Q ${cx} ${prev.y}, ${cx} ${(prev.y + curr.y) / 2} T ${curr.x} ${curr.y}`;
    }

    return { width, height, points, pathD: d };
  }, [hourlySample]);

  const weekRange = useMemo(() => {
    if (!weather?.daily?.length) return { min: 0, max: 100 };
    return {
      min: Math.min(...weather.daily.map((d) => d.low)),
      max: Math.max(...weather.daily.map((d) => d.high)),
    };
  }, [weather]);

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden px-5 py-4 transition-all duration-700 sm:px-7 sm:py-5"
      style={{ background: theme.background, color: theme.textColor }}
    >
      <AtmosphereOverlay kind={atmosphereKind} />

      {/* Top row: Hero Temperature + Frosted Stat Pills */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-4">
            <span className="font-display text-[clamp(3.75rem,9vw,6.25rem)] font-semibold leading-none tracking-tight tabular-nums">
              {weather ? `${weather.currentTemp}°` : '--°'}
            </span>
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                {weather && (
                  <WeatherIcon
                    code={weather.weatherCode}
                    isDay={weather.isDay}
                    className="h-9 w-9"
                  />
                )}
                <span className="font-display text-2xl font-medium md:text-3xl">
                  {weather ? weather.conditionLabel : loading ? 'Loading…' : 'Unavailable'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium backdrop-blur-md transition-colors hover:bg-white/25"
                  style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{weather?.locationName || 'Choose city'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleUnit}
                  className="inline-flex min-h-[38px] items-center rounded-full border px-3 text-xs font-semibold backdrop-blur-md transition-colors hover:bg-white/25"
                  style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                >
                  °{unit}
                </button>
                <button
                  type="button"
                  onClick={onRefresh}
                  aria-label="Refresh weather"
                  className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border backdrop-blur-md transition-colors hover:bg-white/25"
                  style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
          </div>
          {error && (
            <p className="rounded-2xl bg-black/30 px-3.5 py-2 text-xs text-white backdrop-blur">
              {error}
            </p>
          )}
        </div>

        {/* Frosted right-side stat tiles */}
        {weather && (
          <div className="flex flex-col items-start gap-2.5 sm:items-end">
            <div
              className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-full border px-5 py-3 text-sm font-medium backdrop-blur-md tabular-nums"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
            >
              <span>Feels {weather.feelsLike}°</span>
              <span aria-hidden="true" style={{ color: theme.mutedColor }}>
                ·
              </span>
              <span>Humidity {weather.humidity}%</span>
              <span aria-hidden="true" style={{ color: theme.mutedColor }}>
                ·
              </span>
              <span>
                Wind {weather.windSpeed} {weather.windUnit}
              </span>
            </div>

            <div
              className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-full border px-5 py-2.5 text-sm font-medium backdrop-blur-md tabular-nums"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
            >
              <span>UV {weather.uvIndex}</span>
              <span aria-hidden="true" style={{ color: theme.mutedColor }}>
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sunrise className="h-4 w-4" />
                {weather.sunrise}
              </span>
              <span aria-hidden="true" style={{ color: theme.mutedColor }}>
                ·
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sunset className="h-4 w-4" />
                {weather.sunset}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Middle: Sleek 24-Hour Temperature & Precipitation Curve */}
      {curveGeometry && (
        <div className="relative z-10 mx-auto my-2 w-full max-w-6xl">
          <div className="grid grid-cols-7 text-center">
            {curveGeometry.points.map((pt) => (
              <span
                key={pt.time}
                className="font-display text-lg font-semibold tabular-nums md:text-xl"
              >
                {pt.temp}°
              </span>
            ))}
          </div>
          <svg
            viewBox={`0 0 ${curveGeometry.width} ${curveGeometry.height}`}
            preserveAspectRatio="none"
            className="h-[68px] w-full overflow-visible md:h-[82px]"
          >
            <path
              d={curveGeometry.pathD}
              fill="none"
              stroke={theme.curveColor}
              strokeWidth="4"
              strokeLinecap="round"
            />
            {curveGeometry.points.map((pt) => (
              <circle key={pt.time} cx={pt.x} cy={pt.y} r="4.5" fill={theme.curveColor} />
            ))}
          </svg>
          <div className="grid grid-cols-7 text-center text-xs tabular-nums">
            {curveGeometry.points.map((pt) => (
              <div key={pt.time} className="space-y-0.5">
                <p className="font-semibold" style={{ color: theme.curveColor }}>
                  {pt.precipChance > 0 ? `${pt.precipChance}%` : '\u00A0'}
                </p>
                <p style={{ color: theme.mutedColor }}>{pt.hourLabel}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom: 7-Day Forecast Strip with Thermal Range Bars */}
      {weather?.daily?.length ? (
        <div
          className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-4 gap-2 rounded-[28px] border p-3 backdrop-blur-md sm:grid-cols-7 sm:gap-2.5 sm:p-4"
          style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
        >
          {weather.daily.map((day) => {
            const totalSpan = Math.max(1, weekRange.max - weekRange.min);
            const leftPct = ((day.low - weekRange.min) / totalSpan) * 100;
            const widthPct = Math.max(14, ((day.high - day.low) / totalSpan) * 100);
            return (
              <div
                key={day.date}
                className="flex flex-col items-center gap-1.5 rounded-2xl px-1.5 py-1 text-center"
              >
                <div className="flex items-center gap-1 text-xs font-semibold sm:text-sm">
                  <span>{day.dayLabel}</span>
                  <WeatherIcon code={day.weatherCode} isDay className="h-3.5 w-3.5 opacity-90" />
                </div>
                <div className="flex w-full items-center gap-1.5 text-xs font-medium tabular-nums">
                  <span style={{ color: theme.mutedColor }}>{day.low}°</span>
                  <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/20">
                    <div
                      className="absolute top-0 h-full rounded-full"
                      style={{
                        left: `${Math.min(86, Math.max(0, leftPct))}%`,
                        width: `${Math.min(100 - leftPct, widthPct)}%`,
                        background: 'linear-gradient(90deg, #8ec5ff 0%, #f6c465 100%)',
                      }}
                    />
                  </div>
                  <span>{day.high}°</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* City Picker Modal */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[28px] bg-[var(--surface-1)] p-5 text-[var(--ink)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Weather Location</h3>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close location picker"
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[var(--surface-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative mb-3">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => void handleSearch(e.target.value)}
                placeholder="Search city (e.g. London, Tokyo, Seattle)"
                className="h-[48px] w-full rounded-2xl bg-[var(--surface-2)] pr-4 pl-10 text-sm text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>

            <button
              type="button"
              onClick={handleUseLocation}
              className="mb-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent-container)] px-4 text-sm font-semibold text-[var(--on-accent-container)]"
            >
              <LocateFixed className="h-4 w-4" />
              Use my current location
            </button>

            {geoNotice && (
              <p className="mb-2 text-xs text-[var(--ink-muted)]">{geoNotice}</p>
            )}

            <div className="max-h-56 space-y-1.5 overflow-y-auto">
              {searching && (
                <p className="px-2 py-3 text-sm text-[var(--ink-muted)]">Searching…</p>
              )}
              {!searching &&
                results.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => {
                      onSelectLocation({
                        name: city.name,
                        latitude: city.latitude,
                        longitude: city.longitude,
                      });
                      setPickerOpen(false);
                    }}
                    className="flex min-h-[48px] w-full flex-col justify-center rounded-2xl bg-[var(--surface-2)] px-4 py-2 text-left transition-colors hover:bg-[var(--surface-3)]"
                  >
                    <span className="text-sm font-semibold">{city.name}</span>
                    <span className="text-xs text-[var(--ink-muted)]">
                      {[city.admin1, city.country].filter(Boolean).join(', ')}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
