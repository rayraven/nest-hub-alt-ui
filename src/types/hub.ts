export type PageId =
  | 'clock'
  | 'weather'
  | 'calendar'
  | 'timers'
  | 'notes'
  | 'kitchen'
  | 'radio';

export type RadioStatus = 'idle' | 'loading' | 'playing' | 'error';

export type ThemeMode = 'auto' | 'day' | 'night';

export type TempUnit = 'F' | 'C';

export type NoteColor = 'butter' | 'sage' | 'lavender' | 'peach';

export type AtmosphereKind =
  | 'clear-day'
  | 'partly-cloudy'
  | 'rain'
  | 'storm'
  | 'snow'
  | 'fog'
  | 'sunset'
  | 'clear-night';

export interface HourlyPoint {
  time: string;
  hourLabel: string;
  temp: number;
  precipChance: number;
  weatherCode: number;
}

export interface DailyPoint {
  date: string;
  dayLabel: string;
  high: number;
  low: number;
  precipChance: number;
  weatherCode: number;
}

export interface WeatherData {
  locationName: string;
  latitude: number;
  longitude: number;
  unit: TempUnit;
  currentTemp: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  windUnit: string;
  uvIndex: number;
  weatherCode: number;
  conditionLabel: string;
  isDay: boolean;
  sunrise: string;
  sunset: string;
  sunriseMs: number;
  sunsetMs: number;
  atmosphere: AtmosphereKind;
  hourly: HourlyPoint[];
  daily: DailyPoint[];
  updatedAt: number;
}

export interface CityResult {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export interface CalendarInfo {
  id: string;
  summary: string;
  primary?: boolean;
  backgroundColor?: string;
  toneIndex: number;
}

export interface CalendarEvent {
  id: string;
  calendarId: string;
  calendarName: string;
  toneIndex: number;
  title: string;
  description?: string;
  location?: string;
  hangoutLink?: string;
  htmlLink?: string;
  startMs: number;
  endMs: number;
  isAllDay: boolean;
  attendeeCount: number;
  organizerName?: string;
}

export type TimerColorKey = 'peach' | 'mint' | 'iris' | 'butter' | 'sky' | 'rose';

export interface HubTimer {
  id: string;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  endTimestamp: number | null;
  isRunning: boolean;
  isComplete: boolean;
  color: TimerColorKey;
}

export interface HouseholdNote {
  id: string;
  text: string;
  authorName: string;
  color: NoteColor;
  pinned: boolean;
  completed: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface HubPreferences {
  locationName: string;
  latitude: number;
  longitude: number;
  tempUnit: TempUnit;
  themeMode: ThemeMode;
  clockFormat: '12h' | '24h';
  previewFrame: boolean;
}
