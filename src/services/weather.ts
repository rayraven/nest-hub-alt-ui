import type { AtmosphereKind, CityResult, TempUnit, WeatherData } from '../types/hub';

export function getConditionLabel(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code === 1) return 'Mostly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 55) return 'Light Drizzle';
  if (code === 56 || code === 57) return 'Freezing Drizzle';
  if (code === 61 || code === 63) return 'Rain';
  if (code === 65) return 'Heavy Rain';
  if (code === 66 || code === 67) return 'Freezing Rain';
  if (code >= 71 && code <= 75) return 'Snowfall';
  if (code === 77) return 'Snow Grains';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code === 85 || code === 86) return 'Snow Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Fair';
}

export function resolveAtmosphere(
  code: number,
  isDay: boolean,
  sunriseMs: number,
  sunsetMs: number,
  nowMs = Date.now()
): AtmosphereKind {
  if (code >= 95) return 'storm';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code === 45 || code === 48) return 'fog';

  // Check golden hour / dusk window (±40 mins around sunrise or sunset)
  const fortyMin = 40 * 60 * 1000;
  if (
    (Number.isFinite(sunsetMs) && Math.abs(nowMs - sunsetMs) <= fortyMin) ||
    (Number.isFinite(sunriseMs) && Math.abs(nowMs - sunriseMs) <= fortyMin)
  ) {
    return 'sunset';
  }

  if (!isDay) return 'clear-night';
  if (code === 0 || code === 1) return 'clear-day';
  return 'partly-cloudy';
}

export function getAtmosphereStyles(kind: AtmosphereKind): {
  background: string;
  textColor: string;
  mutedColor: string;
  cardBg: string;
  cardBorder: string;
  curveColor: string;
  pillBg: string;
  pillInk: string;
} {
  switch (kind) {
    case 'clear-day':
      return {
        background:
          'linear-gradient(155deg, #2d73b8 0%, #589bd6 45%, #f0be82 100%)',
        textColor: '#ffffff',
        mutedColor: 'rgba(255, 255, 255, 0.84)',
        cardBg: 'rgba(255, 255, 255, 0.18)',
        cardBorder: 'rgba(255, 255, 255, 0.25)',
        curveColor: '#fff4d8',
        pillBg: 'rgba(255, 255, 255, 0.9)',
        pillInk: '#1b4772',
      };
    case 'partly-cloudy':
      return {
        background:
          'linear-gradient(160deg, #3c6282 0%, #5e86a4 52%, #a6bac8 100%)',
        textColor: '#ffffff',
        mutedColor: 'rgba(255, 255, 255, 0.84)',
        cardBg: 'rgba(255, 255, 255, 0.16)',
        cardBorder: 'rgba(255, 255, 255, 0.24)',
        curveColor: '#e4f2ff',
        pillBg: 'rgba(255, 255, 255, 0.9)',
        pillInk: '#25435c',
      };
    case 'rain':
      return {
        background:
          'linear-gradient(160deg, #1b2f45 0%, #2c4b63 50%, #3d6371 100%)',
        textColor: '#f4f8fb',
        mutedColor: 'rgba(232, 242, 250, 0.78)',
        cardBg: 'rgba(255, 255, 255, 0.12)',
        cardBorder: 'rgba(255, 255, 255, 0.18)',
        curveColor: '#bce4ff',
        pillBg: 'rgba(204, 232, 250, 0.92)',
        pillInk: '#142a3c',
      };
    case 'storm':
      return {
        background:
          'linear-gradient(160deg, #14192b 0%, #232c47 55%, #3c3a57 100%)',
        textColor: '#f3f2ff',
        mutedColor: 'rgba(222, 224, 248, 0.78)',
        cardBg: 'rgba(255, 255, 255, 0.1)',
        cardBorder: 'rgba(255, 255, 255, 0.16)',
        curveColor: '#c9c8ff',
        pillBg: 'rgba(218, 217, 255, 0.92)',
        pillInk: '#1c1d38',
      };
    case 'snow':
      return {
        background:
          'linear-gradient(160deg, #4b6178 0%, #7d96ad 55%, #c8d6e3 100%)',
        textColor: '#ffffff',
        mutedColor: 'rgba(255, 255, 255, 0.86)',
        cardBg: 'rgba(255, 255, 255, 0.2)',
        cardBorder: 'rgba(255, 255, 255, 0.3)',
        curveColor: '#ffffff',
        pillBg: 'rgba(255, 255, 255, 0.94)',
        pillInk: '#2f455c',
      };
    case 'fog':
      return {
        background:
          'linear-gradient(160deg, #525d66 0%, #7a868f 55%, #aeb8be 100%)',
        textColor: '#ffffff',
        mutedColor: 'rgba(255, 255, 255, 0.84)',
        cardBg: 'rgba(255, 255, 255, 0.18)',
        cardBorder: 'rgba(255, 255, 255, 0.26)',
        curveColor: '#f3f7fa',
        pillBg: 'rgba(255, 255, 255, 0.9)',
        pillInk: '#364048',
      };
    case 'sunset':
      return {
        background:
          'linear-gradient(160deg, #32264d 0%, #8f475e 48%, #e58e57 100%)',
        textColor: '#fff6f0',
        mutedColor: 'rgba(255, 238, 224, 0.84)',
        cardBg: 'rgba(255, 255, 255, 0.14)',
        cardBorder: 'rgba(255, 255, 255, 0.22)',
        curveColor: '#ffd4a3',
        pillBg: 'rgba(255, 232, 209, 0.94)',
        pillInk: '#4c261c',
      };
    case 'clear-night':
    default:
      return {
        background:
          'linear-gradient(160deg, #11162c 0%, #1d2648 52%, #2c355c 100%)',
        textColor: '#f2f0ff',
        mutedColor: 'rgba(220, 222, 248, 0.78)',
        cardBg: 'rgba(255, 255, 255, 0.1)',
        cardBorder: 'rgba(255, 255, 255, 0.16)',
        curveColor: '#d9d8ff',
        pillBg: 'rgba(222, 222, 255, 0.92)',
        pillInk: '#1b203d',
      };
  }
}

function formatClockTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatHourShort(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: 'numeric' }).replace(' ', '');
}

function formatDayShort(isoDate: string, idx: number): string {
  if (idx === 0) return 'Today';
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString([], { weekday: 'short' });
}

export async function fetchWeather(
  latitude: number,
  longitude: number,
  unit: TempUnit,
  locationName: string
): Promise<WeatherData> {
  const tempParam = unit === 'F' ? 'fahrenheit' : 'celsius';
  const windParam = unit === 'F' ? 'mph' : 'kmh';

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m'
  );
  url.searchParams.set('hourly', 'temperature_2m,precipitation_probability,weather_code');
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max'
  );
  url.searchParams.set('temperature_unit', tempParam);
  url.searchParams.set('wind_speed_unit', windParam);
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '7');

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`Weather service returned ${res.status}.`);
  }

  const data = await res.json();
  const current = data.current;
  const daily = data.daily;
  const hourly = data.hourly;

  const sunriseIso: string = daily.sunrise?.[0] || '';
  const sunsetIso: string = daily.sunset?.[0] || '';
  const sunriseMs = sunriseIso ? new Date(sunriseIso).getTime() : NaN;
  const sunsetMs = sunsetIso ? new Date(sunsetIso).getTime() : NaN;

  const nowMs = Date.now();
  const hourlyTimes: string[] = hourly.time || [];
  let startIdx = hourlyTimes.findIndex((t) => new Date(t).getTime() >= nowMs - 30 * 60 * 1000);
  if (startIdx < 0) startIdx = 0;

  const hourlyPoints = hourlyTimes.slice(startIdx, startIdx + 24).map((t, i) => {
    const idx = startIdx + i;
    return {
      time: t,
      hourLabel: i === 0 ? 'Now' : formatHourShort(t),
      temp: Math.round(hourly.temperature_2m?.[idx] ?? 0),
      precipChance: Math.round(hourly.precipitation_probability?.[idx] ?? 0),
      weatherCode: Number(hourly.weather_code?.[idx] ?? 0),
    };
  });

  const dailyPoints = (daily.time || []).slice(0, 7).map((d: string, i: number) => ({
    date: d,
    dayLabel: formatDayShort(d, i),
    high: Math.round(daily.temperature_2m_max?.[i] ?? 0),
    low: Math.round(daily.temperature_2m_min?.[i] ?? 0),
    precipChance: Math.round(daily.precipitation_probability_max?.[i] ?? 0),
    weatherCode: Number(daily.weather_code?.[i] ?? 0),
  }));

  const weatherCode = Number(current.weather_code ?? 0);
  const isDay = Boolean(current.is_day);

  return {
    locationName,
    latitude,
    longitude,
    unit,
    currentTemp: Math.round(current.temperature_2m ?? 0),
    feelsLike: Math.round(current.apparent_temperature ?? 0),
    humidity: Math.round(current.relative_humidity_2m ?? 0),
    windSpeed: Math.round(current.wind_speed_10m ?? 0),
    windUnit: unit === 'F' ? 'mph' : 'km/h',
    uvIndex: Math.round((daily.uv_index_max?.[0] ?? 0) * 10) / 10,
    weatherCode,
    conditionLabel: getConditionLabel(weatherCode),
    isDay,
    sunrise: sunriseIso ? formatClockTime(sunriseIso) : '--',
    sunset: sunsetIso ? formatClockTime(sunsetIso) : '--',
    sunriseMs,
    sunsetMs,
    atmosphere: resolveAtmosphere(weatherCode, isDay, sunriseMs, sunsetMs, nowMs),
    hourly: hourlyPoints,
    daily: dailyPoints,
    updatedAt: nowMs,
  };
}

export async function searchCities(query: string): Promise<CityResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', trimmed);
  url.searchParams.set('count', '6');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');
  const res = await fetch(url.toString());
  if (!res.ok) return [];
  const data = (await res.json()) as { results?: CityResult[] };
  return data.results || [];
}
