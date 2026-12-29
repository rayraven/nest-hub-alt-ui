import type { CalendarEvent, HouseholdNote, HubPreferences, HubTimer } from '../types/hub';

const PREFS_KEY = 'hearthhub_preferences_v1';
const NOTES_KEY = 'hearthhub_notes_v1';
const TIMERS_KEY = 'hearthhub_timers_v1';
const EVENTS_KEY = 'hearthhub_events_v1';

export const DEFAULT_PREFERENCES: HubPreferences = {
  locationName: 'San Francisco',
  latitude: 37.7749,
  longitude: -122.4194,
  tempUnit: 'F',
  themeMode: 'auto',
  clockFormat: '12h',
  previewFrame: false,
};

export function loadPreferences(): HubPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...(JSON.parse(raw) as Partial<HubPreferences>) };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: HubPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadNotes(): HouseholdNote[] {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HouseholdNote[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveNotes(notes: HouseholdNote[]): void {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadTimers(): HubTimer[] {
  try {
    const raw = localStorage.getItem(TIMERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HubTimer[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTimers(timers: HubTimer[]): void {
  try {
    localStorage.setItem(TIMERS_KEY, JSON.stringify(timers.slice(0, 8)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadEvents(): CalendarEvent[] {
  try {
    const raw = localStorage.getItem(EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CalendarEvent[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEvents(events: CalendarEvent[]): void {
  try {
    localStorage.setItem(EVENTS_KEY, JSON.stringify(events.slice(0, 300)));
  } catch {
    // Ignore storage quota errors
  }
}
