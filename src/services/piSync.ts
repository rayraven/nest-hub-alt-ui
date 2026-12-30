import type { CalendarEvent, HouseholdNote, HubPreferences, HubTimer } from '../types/hub';

export interface SyncedHubState {
  preferences?: Partial<Omit<HubPreferences, 'previewFrame'>>;
  events?: CalendarEvent[];
  notes?: HouseholdNote[];
  timers?: HubTimer[];
  updatedAt?: number;
}

export async function fetchPiState(signal?: AbortSignal): Promise<{
  available: boolean;
  state: SyncedHubState | null;
}> {
  try {
    const res = await fetch('/api/state', {
      signal,
      cache: 'no-store',
    });
    if (!res.ok) return { available: false, state: null };
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { available: false, state: null };
    }
    const data = (await res.json()) as SyncedHubState;
    if (!data || typeof data !== 'object') {
      return { available: true, state: null };
    }
    const hasAny =
      data.preferences !== undefined ||
      Array.isArray(data.events) ||
      Array.isArray(data.notes) ||
      Array.isArray(data.timers);
    return { available: true, state: hasAny ? data : null };
  } catch {
    return { available: false, state: null };
  }
}

export async function savePiState(payload: SyncedHubState): Promise<number | null> {
  try {
    const res = await fetch('/api/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; updatedAt?: number };
    return typeof data?.updatedAt === 'number' ? data.updatedAt : null;
  } catch {
    return null;
  }
}
