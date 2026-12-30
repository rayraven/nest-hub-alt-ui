import { useEffect, useMemo, useState } from 'react';
import { LocateFixed, MapPin, RefreshCw, Search, Sunrise, Sunset, X } from 'lucide-react';
import type { AtmosphereKind, CityResult, TempUnit, WeatherData } from '../../types/hub';
import { searchCities } from '../../services/weather';
import { AtmosphereOverlay } from '../AtmosphereOverlay';
import { CottageAmbientEffects } from '../CottageAmbientEffects';
import { SimpleKeyboard } from '../SimpleKeyboard';
import { WeatherIcon } from '../WeatherIcon';

import sunnyImg from '../../assets/images/cottage_sunny_1798643893279.jpg';
import morningImg from '../../assets/images/cottage_v3_morning_1798644375340.jpg';
import cloudyImg from '../../assets/images/cottage_v2_cloudy_1798644228393.jpg';
import cloudySunsetImg from '../../assets/images/cottage_v3_cloudy_sunset_1798644378397.jpg';
import cloudyNightImg from '../../assets/images/cottage_v4_cloudy_night_1798662105769.jpg';
import rainImg from '../../assets/images/cottage_v2_rain_1798644227180.jpg';
import rainDuskImg from '../../assets/images/cottage_v4_rain_dusk_1798662106189.jpg';
import rainNightImg from '../../assets/images/cottage_v4_rain_night_1798662104094.jpg';
import stormImg from '../../assets/images/cottage_v4_storm_1798662106879.jpg';
import snowImg from '../../assets/images/cottage_v2_snow_1798644228840.jpg';
import snowNightImg from '../../assets/images/cottage_v4_snow_night_1798662105626.jpg';
import sunsetImg from '../../assets/images/cottage_v2_sunset_1798644228221.jpg';
import nightImg from '../../assets/images/cottage_v4_night_1798662103863.jpg';

interface WeatherPageProps {
  now: Date;
  clockFormat: '12h' | '24h';
  onToggleClockFormat: () => void;
  weather: WeatherData | null;
  loading: boolean;
  error: string | null;
  unit: TempUnit;
  onRefresh: () => void;
  onSelectLocation: (loc: { name: string; latitude: number; longitude: number }) => void;
  onToggleUnit: () => void;
  isActive?: boolean;
}

type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';
type WeatherGroup = 'clear' | 'cloudy' | 'fog' | 'rain' | 'storm' | 'snow';

interface CottageSceneMeta {
  src: string;
  darkTopText: boolean;
  particlesKind?: AtmosphereKind;
  fogWash?: 'day' | 'night';
  isSnowGround?: boolean;
}

const SCENES = {
  morning: { src: morningImg, darkTopText: true },
  sunny: { src: sunnyImg, darkTopText: true },
  sunset: { src: sunsetImg, darkTopText: true },
  night: { src: nightImg, darkTopText: false, particlesKind: 'clear-night' as AtmosphereKind },
  cloudy: { src: cloudyImg, darkTopText: true },
  cloudySunset: { src: cloudySunsetImg, darkTopText: true },
  cloudyNight: { src: cloudyNightImg, darkTopText: false },
  rain: { src: rainImg, darkTopText: true, particlesKind: 'rain' as AtmosphereKind },
  rainDusk: { src: rainDuskImg, darkTopText: false, particlesKind: 'rain' as AtmosphereKind },
  rainNight: { src: rainNightImg, darkTopText: false, particlesKind: 'rain' as AtmosphereKind },
  storm: { src: stormImg, darkTopText: false, particlesKind: 'storm' as AtmosphereKind },
  snow: { src: snowImg, darkTopText: true, particlesKind: 'snow' as AtmosphereKind, isSnowGround: true },
  snowNight: { src: snowNightImg, darkTopText: false, particlesKind: 'snow' as AtmosphereKind, isSnowGround: true },
} satisfies Record<string, CottageSceneMeta>;

function getTimeOfDay(now: Date, weather: WeatherData | null): TimeOfDay {
  const nowMs = now.getTime();
  const sunriseMs = weather?.sunriseMs ?? NaN;
  const sunsetMs = weather?.sunsetMs ?? NaN;
  const min = 60 * 1000;

  const validPair =
    Number.isFinite(sunriseMs) &&
    Number.isFinite(sunsetMs) &&
    Math.abs(nowMs - sunriseMs) < 18 * 60 * min &&
    Math.abs(nowMs - sunsetMs) < 18 * 60 * min;

  if (validPair) {
    if (nowMs >= sunriseMs - 35 * min && nowMs <= sunriseMs + 75 * min) return 'dawn';
    if (nowMs >= sunsetMs - 65 * min && nowMs <= sunsetMs + 45 * min) return 'dusk';
    if (nowMs > sunriseMs + 75 * min && nowMs < sunsetMs - 65 * min) return 'day';
    return 'night';
  }

  const mins = now.getHours() * 60 + now.getMinutes();
  if (mins >= 5 * 60 + 30 && mins < 8 * 60 + 30) return 'dawn';
  if (mins >= 8 * 60 + 30 && mins < 17 * 60) return 'day';
  if (mins >= 17 * 60 && mins < 19 * 60 + 30) return 'dusk';
  return 'night';
}

function getWeatherGroup(code: number | undefined): WeatherGroup {
  if (code === undefined) return 'cloudy';
  if (code >= 95) return 'storm';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code === 45 || code === 48) return 'fog';
  if (code === 0 || code === 1) return 'clear';
  return 'cloudy';
}

function pickCottageScene(
  now: Date,
  weather: WeatherData | null
): { meta: CottageSceneMeta; timeOfDay: TimeOfDay; group: WeatherGroup } {
  const timeOfDay = getTimeOfDay(now, weather);
  const group = getWeatherGroup(weather?.weatherCode);

  if (group === 'clear') {
    const meta =
      timeOfDay === 'dawn'
        ? SCENES.morning
        : timeOfDay === 'dusk'
          ? SCENES.sunset
          : timeOfDay === 'night'
            ? SCENES.night
            : SCENES.sunny;
    return { meta, timeOfDay, group };
  }

  if (group === 'cloudy' || group === 'fog') {
    const fogWash = group === 'fog' ? (timeOfDay === 'night' ? 'night' : 'day') : undefined;
    const base =
      timeOfDay === 'dawn'
        ? SCENES.morning
        : timeOfDay === 'dusk'
          ? SCENES.cloudySunset
          : timeOfDay === 'night'
            ? SCENES.cloudyNight
            : SCENES.cloudy;
    return { meta: fogWash ? { ...base, fogWash } : base, timeOfDay, group };
  }

  if (group === 'rain') {
    const meta =
      timeOfDay === 'dusk'
        ? SCENES.rainDusk
        : timeOfDay === 'night'
          ? SCENES.rainNight
          : SCENES.rain;
    return { meta, timeOfDay, group };
  }

  if (group === 'storm') {
    const meta =
      timeOfDay === 'night' ? { ...SCENES.rainNight, particlesKind: 'storm' as AtmosphereKind } : SCENES.storm;
    return { meta, timeOfDay, group };
  }

  // snow
  return { meta: timeOfDay === 'night' ? SCENES.snowNight : SCENES.snow, timeOfDay, group };
}

export function WeatherPage({
  now,
  clockFormat,
  onToggleClockFormat,
  weather,
  loading,
  error,
  unit,
  onRefresh,
  onSelectLocation,
  onToggleUnit,
  isActive = true,
}: WeatherPageProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  const { meta: scene, timeOfDay, group } = pickCottageScene(now, weather);

  // Smooth 1.2s crossfade when weather or time-of-day transitions between scenes
  const [activeSrc, setActiveSrc] = useState(scene.src);
  const [prevSrc, setPrevSrc] = useState<string | null>(null);

  useEffect(() => {
    if (scene.src === activeSrc) return;
    setPrevSrc(activeSrc);
    setActiveSrc(scene.src);
    const id = window.setTimeout(() => setPrevSrc(null), 1300);
    return () => window.clearTimeout(id);
  }, [scene.src, activeSrc]);

  // Clock readout for bottom-left hero clock
  const rawHours = now.getHours();
  const displayHours =
    clockFormat === '24h'
      ? String(rawHours).padStart(2, '0')
      : String(rawHours % 12 || 12);
  const displayMinutes = String(now.getMinutes()).padStart(2, '0');
  const period = rawHours >= 12 ? 'PM' : 'AM';
  const dateString = now.toLocaleDateString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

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

  const weekRange = useMemo(() => {
    if (!weather?.daily?.length) return { min: 0, max: 100 };
    return {
      min: Math.min(...weather.daily.map((d) => d.low)),
      max: Math.max(...weather.daily.map((d) => d.high)),
    };
  }, [weather]);

  const topInk = scene.darkTopText ? 'text-[#1d2a3a]' : 'text-white';
  const topPillClass = scene.darkTopText
    ? 'bg-white/72 text-[#1d2a3a] border-white/70 hover:bg-white/88'
    : 'bg-[#222d44]/48 text-white border-white/25 hover:bg-[#222d44]/64';

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden px-4 py-3 sm:px-6 sm:py-3.5">
      {/* Live Storybook Cottage Scene + Locked 16:9 Ambient Effects */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden [container-type:size]"
      >
        <div
          className="absolute top-[82%] left-1/2 -translate-x-1/2 -translate-y-[82%]"
          style={{
            width: 'max(100cqw, 177.7778cqh)',
            height: 'max(100cqh, 56.25cqw)',
          }}
        >
          {prevSrc && (
            <img
              src={prevSrc}
              alt=""
              className="absolute inset-0 h-full w-full select-none"
            />
          )}
          <img
            key={activeSrc}
            src={activeSrc}
            alt=""
            className="absolute inset-0 h-full w-full select-none"
            style={prevSrc ? { animation: 'sceneFadeIn 1.2s ease-out both' } : undefined}
          />
          <CottageAmbientEffects
            active={isActive}
            hasWarmGlow={
              timeOfDay === 'dusk' ||
              timeOfDay === 'night' ||
              group === 'rain' ||
              group === 'storm' ||
              group === 'snow'
            }
            hasFireflies={
              (timeOfDay === 'dusk' || timeOfDay === 'night') &&
              (group === 'clear' || group === 'cloudy')
            }
            hasSkyWisps={
              group === 'cloudy' ||
              group === 'fog' ||
              group === 'rain' ||
              group === 'storm' ||
              (group === 'clear' && timeOfDay !== 'night')
            }
            hasValleyMist={
              group === 'fog' ||
              (timeOfDay === 'dawn' && (group === 'clear' || group === 'cloudy'))
            }
            hasLightning={group === 'storm'}
            isNight={timeOfDay === 'night'}
            moonPos={
              activeSrc === cloudyNightImg
                ? { left: '74.6%', top: '20.6%', size: '16%' }
                : activeSrc === nightImg
                  ? { left: '81.8%', top: '15.8%', size: '13%' }
                  : activeSrc === snowNightImg
                    ? { left: '75.5%', top: '18.2%', size: '13%' }
                    : null
            }
          />
        </div>
      </div>

      {/* Soft fog wash when weather is foggy */}
      {scene.fogWash && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${
            scene.fogWash === 'night' ? 'bg-[#8fa0b5]/20' : 'bg-[#e4eaef]/34'
          }`}
        />
      )}

      {/* Airy zero-blur readability washes at top and bottom (preserves soft watercolor art) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28"
        style={{
          background: scene.darkTopText
            ? 'linear-gradient(to bottom, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 100%)'
            : 'linear-gradient(to bottom, rgba(28,38,64,0.24) 0%, rgba(28,38,64,0) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44"
        style={{
          background: scene.isSnowGround
            ? 'linear-gradient(to top, rgba(30,44,64,0.56) 0%, rgba(30,44,64,0.24) 52%, rgba(30,44,64,0) 100%)'
            : 'linear-gradient(to top, rgba(24,34,48,0.52) 0%, rgba(24,34,48,0.22) 52%, rgba(24,34,48,0) 100%)',
        }}
      />

      {/* Retained Live Animated Weather Effects (rain, storm rain, snow, twinkling stars) */}
      {scene.particlesKind && (
        <AtmosphereOverlay kind={scene.particlesKind} active={isActive} particlesOnly />
      )}

      {/* Top Row: Live Temperature + Compact Stat Pills */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-start justify-between gap-3">
        <div className={`flex flex-col gap-1.5 ${topInk}`}>
          <div className="flex items-center gap-3">
            <span className="font-display text-[clamp(3.3rem,7.8vw,5.2rem)] font-semibold leading-none tracking-tight tabular-nums">
              {weather ? `${weather.currentTemp}°` : '--°'}
            </span>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {weather && (
                  <WeatherIcon
                    code={weather.weatherCode}
                    isDay={weather.isDay}
                    className="h-7 w-7"
                  />
                )}
                <span className="font-display text-xl font-semibold sm:text-2xl">
                  {weather ? weather.conditionLabel : loading ? 'Loading…' : 'Unavailable'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors sm:text-sm ${topPillClass}`}
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{weather?.locationName || 'Choose city'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleUnit}
                  className={`inline-flex min-h-[34px] items-center rounded-full border px-2.5 text-xs font-semibold transition-colors ${topPillClass}`}
                >
                  °{unit}
                </button>
                <button
                  type="button"
                  onClick={onRefresh}
                  aria-label="Refresh weather"
                  className={`inline-flex h-[34px] w-[34px] items-center justify-center rounded-full border transition-colors ${topPillClass}`}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
          </div>
          {error && (
            <p className="w-fit rounded-full bg-black/60 px-3.5 py-1 text-xs text-white">
              {error}
            </p>
          )}
        </div>

        {/* Right-side compact stat pills */}
        {weather && (
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <div
              className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-full border px-4 py-2 text-xs font-semibold tabular-nums sm:text-sm ${topPillClass}`}
            >
              <span>Feels {weather.feelsLike}°</span>
              <span aria-hidden="true" className="opacity-50">·</span>
              <span>Humidity {weather.humidity}%</span>
              <span aria-hidden="true" className="opacity-50">·</span>
              <span>
                Wind {weather.windSpeed} {weather.windUnit}
              </span>
            </div>

            <div
              className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-full border px-4 py-1.5 text-xs font-semibold tabular-nums sm:text-sm ${topPillClass}`}
            >
              <span>UV {weather.uvIndex}</span>
              <span aria-hidden="true" className="opacity-50">·</span>
              <span className="inline-flex items-center gap-1">
                <Sunrise className="h-4 w-4 text-amber-500" />
                {weather.sunrise}
              </span>
              <span aria-hidden="true" className="opacity-50">·</span>
              <span className="inline-flex items-center gap-1">
                <Sunset className="h-4 w-4 text-orange-500" />
                {weather.sunset}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Stack: Room-Readable Clock (bottom-left) + 7-Day Strip */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-2.5">
        {/* Bottom-Left Live Clock — balanced opposite the cottage on the right */}
        <div className="flex items-end justify-between">
          <button
            type="button"
            onClick={onToggleClockFormat}
            title={`Tap to switch to ${clockFormat === '12h' ? '24-hour' : '12-hour'} format`}
            className="m3-spring flex flex-col items-start text-left text-white [text-shadow:0_1px_10px_rgba(20,30,45,0.42)] transition-transform active:scale-[0.98]"
          >
            <span className="mb-0.5 font-display text-sm font-medium text-white/92 sm:text-base">
              {dateString}
            </span>
            <div className="font-display flex items-baseline font-semibold leading-none tracking-tight tabular-nums">
              <span className="text-[clamp(3.2rem,7.2vw,4.7rem)]">{displayHours}</span>
              <span className="colon-pulse px-0.5 text-[clamp(2.8rem,6.2vw,4rem)] opacity-85">
                :
              </span>
              <span className="text-[clamp(3.2rem,7.2vw,4.7rem)]">{displayMinutes}</span>
              {clockFormat === '12h' && (
                <span className="ml-2 text-lg font-semibold opacity-90 sm:text-xl">
                  {period}
                </span>
              )}
            </div>
          </button>
        </div>

        {/* Bottom 7-Day Forecast Strip */}
        {weather?.daily?.length ? (
          <div className="grid w-full grid-cols-4 gap-1.5 rounded-[26px] border border-white/20 bg-[#1c2838]/52 px-3 py-2 text-white sm:grid-cols-7 sm:gap-2 sm:px-3.5 sm:py-2.5">
            {weather.daily.map((day) => {
              const totalSpan = Math.max(1, weekRange.max - weekRange.min);
              const leftPct = ((day.low - weekRange.min) / totalSpan) * 100;
              const widthPct = Math.max(14, ((day.high - day.low) / totalSpan) * 100);
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center gap-1 rounded-xl px-1 py-0.5 text-center"
                >
                  <div className="flex items-center gap-1 text-xs font-semibold">
                    <span>{day.dayLabel}</span>
                    <WeatherIcon code={day.weatherCode} isDay className="h-3.5 w-3.5 opacity-95" />
                  </div>
                  <div className="flex w-full items-center gap-1 text-[11px] font-semibold tabular-nums sm:text-xs">
                    <span className="text-white/75">{day.low}°</span>
                    <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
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
      </div>

      {/* City Picker Modal */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-[28px] bg-[var(--surface-1)] p-5 text-[var(--ink)] shadow-xl"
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
                readOnly
                value={query}
                onClick={() => setKeyboardOpen(true)}
                onFocus={() => setKeyboardOpen(true)}
                placeholder="Tap to search city (e.g. London, Seattle)"
                className="h-[48px] w-full cursor-pointer rounded-2xl bg-[var(--surface-2)] pr-4 pl-10 text-sm text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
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

      <SimpleKeyboard
        isOpen={keyboardOpen}
        label="City"
        value={query}
        placeholder="London, Tokyo, Seattle"
        maxLength={40}
        onChange={(nextVal) => void handleSearch(nextVal)}
        onDone={() => setKeyboardOpen(false)}
      />
    </div>
  );
}
