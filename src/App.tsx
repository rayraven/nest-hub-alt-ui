import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchWeather, getAtmosphereStyles } from './services/weather';
import { isSoundUnlocked, playTimerChime, unlockSound } from './services/sound';
import {
  loadEvents,
  loadNotes,
  loadPreferences,
  loadTimers,
  saveEvents,
  saveNotes,
  savePreferences,
  saveTimers,
} from './utils/storage';
import type {
  CalendarEvent,
  HouseholdNote,
  HubPreferences,
  HubTimer,
  NoteColor,
  PageId,
  ThemeMode,
  TimerColorKey,
  WeatherData,
} from './types/hub';
import { formatTimerCompact } from './utils/format';
import { BottomNavRail } from './components/BottomNavRail';
import { CastGuideModal } from './components/CastGuideModal';
import { ClockHomePage } from './components/pages/ClockHomePage';
import { WeatherPage } from './components/pages/WeatherPage';
import { CalendarPage } from './components/pages/CalendarPage';
import { TimersPage } from './components/pages/TimersPage';
import { NotesPage } from './components/pages/NotesPage';
import { KitchenPage } from './components/pages/KitchenPage';
import { RadioPage } from './components/pages/RadioPage';
import { RADIO_STATIONS, type RadioStation } from './data/radio';
import { subscribeRadioMetadata, type RadioNowPlaying } from './services/radioMeta';
import { fetchPiState, savePiState, type SyncedHubState } from './services/piSync';
import type { RadioStatus } from './types/hub';

const PAGE_ORDER: PageId[] = [
  'weather',
  'clock',
  'calendar',
  'timers',
  'notes',
  'kitchen',
  'radio',
];
const TIMER_CYCLE: TimerColorKey[] = ['peach', 'mint', 'iris', 'butter', 'sky', 'rose'];

function isNightClockWindow(date: Date): boolean {
  const hour = date.getHours();
  return hour >= 23 || hour < 6;
}

const NIGHT_REDIM_IDLE_MS = 2 * 60 * 1000;

export default function App() {
  // Preferences & UI shell
  const [prefs, setPrefs] = useState<HubPreferences>(() => loadPreferences());
  const [activePage, setActivePage] = useState<PageId>('weather');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [soundReady, setSoundReady] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [dimClockOpen, setDimClockOpen] = useState(() => isNightClockWindow(new Date()));

  // Weather state (Open-Meteo, zero API key / zero sign-in)
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  // Local Calendar, Timers & Household Notes (localStorage backed)
  const [events, setEvents] = useState<CalendarEvent[]>(() => loadEvents());
  const [timers, setTimers] = useState<HubTimer[]>(() => loadTimers());
  const [notes, setNotes] = useState<HouseholdNote[]>(() => loadNotes());

  // Persistent Live Radio state (keeps playing across all pages)
  const [radioStation, setRadioStation] = useState<RadioStation | null>(RADIO_STATIONS[0]);
  const [radioStatus, setRadioStatus] = useState<RadioStatus>('idle');
  const [radioError, setRadioError] = useState<string | null>(null);
  const [radioNowPlaying, setRadioNowPlaying] = useState<RadioNowPlaying | null>(null);
  const radioAudioRef = useRef<HTMLAudioElement | null>(null);
  const radioAttemptRef = useRef<{ stationId: string; usedBackup: boolean }>({
    stationId: '',
    usedBackup: false,
  });

  const carouselRef = useRef<HTMLDivElement | null>(null);
  const colorCursorRef = useRef(0);
  const toastTimeoutRef = useRef<number | null>(null);
  const chimedIdsRef = useRef<Set<string>>(new Set());
  const scrollRafRef = useRef<number | null>(null);
  const prevNightWindowRef = useRef<boolean>(isNightClockWindow(new Date()));

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const updatePrefs = useCallback((patch: Partial<HubPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  }, []);

  // Live clock tick: only re-render when the minute actually changes (clock has no seconds)
  useEffect(() => {
    const checkMinute = () => {
      const next = new Date();
      setNow((prev) =>
        prev.getMinutes() === next.getMinutes() &&
        prev.getHours() === next.getHours() &&
        prev.getDate() === next.getDate()
          ? prev
          : next
      );
    };
    const id = window.setInterval(checkMinute, 5000);
    return () => window.clearInterval(id);
  }, []);

  const inNightWindow = isNightClockWindow(now);

  // Auto-open dim full-screen clock from 11 PM to 6 AM; auto-close at 6 AM
  useEffect(() => {
    const wasInNightWindow = prevNightWindowRef.current;
    prevNightWindowRef.current = inNightWindow;

    if (inNightWindow && !wasInNightWindow) {
      setDimClockOpen(true);
    } else if (!inNightWindow && wasInNightWindow) {
      setDimClockOpen(false);
    }
  }, [inNightWindow]);

  // During 11 PM – 6 AM, if user tapped to wake, return to dim clock after 2 minutes idle
  useEffect(() => {
    if (dimClockOpen || !inNightWindow) return;
    let idleTimer = window.setTimeout(() => setDimClockOpen(true), NIGHT_REDIM_IDLE_MS);
    const resetIdle = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => setDimClockOpen(true), NIGHT_REDIM_IDLE_MS);
    };
    window.addEventListener('pointerdown', resetIdle, { passive: true });
    window.addEventListener('keydown', resetIdle, { passive: true });
    return () => {
      window.clearTimeout(idleTimer);
      window.removeEventListener('pointerdown', resetIdle);
      window.removeEventListener('keydown', resetIdle);
    };
  }, [dimClockOpen, inNightWindow]);

  // Screen Wake Lock API (keeps Nest Hub/tablet screen awake where supported)
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const acquire = async () => {
      if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
      try {
        lock = await navigator.wakeLock.request('screen');
        setWakeLockActive(true);
        lock.addEventListener('release', () => setWakeLockActive(false));
      } catch {
        setWakeLockActive(false);
      }
    };
    void acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible') void acquire();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      void lock?.release();
    };
  }, []);

  // Compute effective dark mode (Auto uses live sunrise/sunset from weather!)
  const isDarkEffective = useMemo(() => {
    if (prefs.themeMode === 'night') return true;
    if (prefs.themeMode === 'day') return false;
    const nowMs = now.getTime();
    if (weather && Number.isFinite(weather.sunriseMs) && Number.isFinite(weather.sunsetMs)) {
      return nowMs < weather.sunriseMs || nowMs >= weather.sunsetMs;
    }
    const h = now.getHours();
    return h < 7 || h >= 19;
  }, [prefs.themeMode, weather, now]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkEffective);
  }, [isDarkEffective]);

  // Persist local data
  useEffect(() => {
    saveEvents(events);
  }, [events]);

  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  useEffect(() => {
    saveTimers(timers);
  }, [timers]);

  // Pi 4 persistent state sync (auto-no-ops in preview where /api/state isn't served)
  const piAvailableRef = useRef(false);
  const piHydratedRef = useRef(false);
  const lastSyncedAtRef = useRef(0);
  const pendingSaveRef = useRef(false);
  const skipNextSaveRef = useRef(false);
  const latestStateRef = useRef({ prefs, events, notes, timers });
  latestStateRef.current = { prefs, events, notes, timers };

  const applyRemoteState = useCallback((remote: SyncedHubState) => {
    skipNextSaveRef.current = true;
    if (remote.preferences) {
      const { ...remotePrefs } = remote.preferences;
      setPrefs((prev) => {
        const next = { ...prev, ...remotePrefs, previewFrame: prev.previewFrame };
        savePreferences(next);
        return next;
      });
    }
    if (Array.isArray(remote.events)) {
      setEvents(remote.events);
      saveEvents(remote.events);
    }
    if (Array.isArray(remote.notes)) {
      setNotes(remote.notes);
      saveNotes(remote.notes);
    }
    if (Array.isArray(remote.timers)) {
      setTimers(remote.timers);
      saveTimers(remote.timers);
    }
    if (typeof remote.updatedAt === 'number') {
      lastSyncedAtRef.current = remote.updatedAt;
    }
  }, []);

  const buildSyncedPayload = useCallback((): SyncedHubState => {
    const cur = latestStateRef.current;
    const { previewFrame: _ignore, ...syncablePrefs } = cur.prefs;
    return {
      preferences: syncablePrefs,
      events: cur.events,
      notes: cur.notes,
      timers: cur.timers,
    };
  }, []);

  // Initial hydrate from Pi (or push existing localStorage data on first run) + 15s cross-device poll
  useEffect(() => {
    const controller = new AbortController();

    const init = async () => {
      const { available, state } = await fetchPiState(controller.signal);
      if (controller.signal.aborted) return;
      piAvailableRef.current = available;
      piHydratedRef.current = true;

      if (!available) return;

      if (state) {
        applyRemoteState(state);
      } else {
        // First run on Pi: seed Pi JSON file from whatever is already in localStorage
        const updatedAt = await savePiState(buildSyncedPayload());
        if (updatedAt) lastSyncedAtRef.current = updatedAt;
      }
    };

    void init();

    const pollId = window.setInterval(() => {
      if (!piAvailableRef.current || pendingSaveRef.current || document.visibilityState !== 'visible') {
        return;
      }
      void fetchPiState().then(({ available, state }) => {
        if (!available || !state || pendingSaveRef.current) return;
        const remoteUpdated = typeof state.updatedAt === 'number' ? state.updatedAt : 0;
        if (remoteUpdated > lastSyncedAtRef.current) {
          applyRemoteState(state);
        }
      });
    }, 15_000);

    return () => {
      controller.abort();
      window.clearInterval(pollId);
    };
  }, [applyRemoteState, buildSyncedPayload]);

  // Only sync timers when user actions/completion change them — never on 500ms countdown ticks
  const timerSyncKey = useMemo(
    () =>
      timers
        .map((t) =>
          t.isRunning
            ? `${t.id}:R:${t.endTimestamp}:${t.label}:${t.totalSeconds}:${t.color}`
            : `${t.id}:P:${t.remainingSeconds}:${t.isComplete}:${t.label}:${t.totalSeconds}:${t.color}`
        )
        .join('|'),
    [timers]
  );

  const prefsSyncKey = useMemo(
    () =>
      `${prefs.locationName}|${prefs.latitude}|${prefs.longitude}|${prefs.tempUnit}|${prefs.themeMode}|${prefs.clockFormat}`,
    [
      prefs.locationName,
      prefs.latitude,
      prefs.longitude,
      prefs.tempUnit,
      prefs.themeMode,
      prefs.clockFormat,
    ]
  );

  // Debounced auto-save to Pi whenever preferences, events, notes, or timer actions change
  useEffect(() => {
    if (!piHydratedRef.current || !piAvailableRef.current) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    pendingSaveRef.current = true;
    const timeoutId = window.setTimeout(() => {
      void savePiState(buildSyncedPayload()).then((updatedAt) => {
        pendingSaveRef.current = false;
        if (updatedAt) lastSyncedAtRef.current = updatedAt;
      });
    }, 400);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [prefsSyncKey, events, notes, timerSyncKey, buildSyncedPayload]);

  // Unlock audio automatically on the first user interaction anywhere on the Hub
  useEffect(() => {
    const unlockOnce = () => {
      void unlockSound().then((ok) => {
        if (ok || isSoundUnlocked()) setSoundReady(true);
      });
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true, passive: true });
    window.addEventListener('keydown', unlockOnce, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  // Precision timer countdown loop (only runs while at least one timer is actively running)
  const hasRunningTimer = useMemo(
    () => timers.some((t) => t.isRunning && Boolean(t.endTimestamp)),
    [timers]
  );

  useEffect(() => {
    if (!hasRunningTimer) return;
    const id = window.setInterval(() => {
      const currentMs = Date.now();

      setTimers((prev) => {
        let changed = false;
        const next = prev.map((t) => {
          if (!t.isRunning || !t.endTimestamp) return t;
          const remaining = Math.max(0, Math.ceil((t.endTimestamp - currentMs) / 1000));
          if (remaining === t.remainingSeconds && remaining > 0) return t;
          changed = true;
          if (remaining === 0) {
            return {
              ...t,
              remainingSeconds: 0,
              isRunning: false,
              isComplete: true,
              endTimestamp: null,
            };
          }
          return { ...t, remainingSeconds: remaining };
        });
        return changed ? next : prev;
      });
    }, 500);
    return () => window.clearInterval(id);
  }, [hasRunningTimer]);

  // Trigger chime & toast reliably whenever any timer transitions to complete (outside state updater)
  const didInitChimesRef = useRef(false);
  useEffect(() => {
    if (!didInitChimesRef.current) {
      didInitChimesRef.current = true;
      for (const timer of timers) {
        if (timer.isComplete) chimedIdsRef.current.add(timer.id);
      }
      return;
    }
    for (const timer of timers) {
      if (timer.isComplete && !chimedIdsRef.current.has(timer.id)) {
        chimedIdsRef.current.add(timer.id);
        playTimerChime();
        showToast(`${timer.label} timer finished`);
      } else if (!timer.isComplete && chimedIdsRef.current.has(timer.id)) {
        chimedIdsRef.current.delete(timer.id);
      }
    }
    const activeIds = new Set(timers.map((t) => t.id));
    for (const id of chimedIdsRef.current) {
      if (!activeIds.has(id)) chimedIdsRef.current.delete(id);
    }
  }, [timers, showToast]);

  // Weather fetcher (runs immediately with zero sign-in)
  const loadWeather = useCallback(async () => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const data = await fetchWeather(
        prefs.latitude,
        prefs.longitude,
        prefs.tempUnit,
        prefs.locationName
      );
      setWeather(data);
    } catch (err) {
      setWeatherError(err instanceof Error ? err.message : 'Could not load live weather.');
    } finally {
      setWeatherLoading(false);
    }
  }, [prefs.latitude, prefs.longitude, prefs.tempUnit, prefs.locationName]);

  useEffect(() => {
    void loadWeather();
    const interval = window.setInterval(() => void loadWeather(), 20 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [loadWeather]);

  // Navigation helpers
  const scrollToPage = useCallback((page: PageId) => {
    setActivePage(page);
    const el = carouselRef.current;
    if (!el) return;
    const idx = PAGE_ORDER.indexOf(page);
    if (idx < 0) return;
    el.scrollTo({ left: idx * el.clientWidth, behavior: 'smooth' });
  }, []);

  const handleCarouselScroll = () => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const el = carouselRef.current;
      if (!el || el.clientWidth === 0) return;
      const idx = Math.round(el.scrollLeft / el.clientWidth);
      const clamped = Math.max(0, Math.min(PAGE_ORDER.length - 1, idx));
      const nextPage = PAGE_ORDER[clamped];
      setActivePage((prev) => (prev === nextPage ? prev : nextPage));
    });
  };

  // Keyboard arrow navigation
  useEffect(() => {
    if (settingsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const idx = PAGE_ORDER.indexOf(activePage);
      if (e.key === 'ArrowRight' && idx < PAGE_ORDER.length - 1) {
        scrollToPage(PAGE_ORDER[idx + 1]);
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        scrollToPage(PAGE_ORDER[idx - 1]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePage, settingsOpen, scrollToPage]);

  // Sound unlock helper (plays a quick audible chime so you can verify Hub volume)
  const handleUnlockSound = async () => {
    const ok = await unlockSound();
    setSoundReady(ok || isSoundUnlocked());
    playTimerChime();
    showToast('Timer chime sound enabled');
  };

  // Calendar event actions
  const saveEvent = (saved: CalendarEvent) => {
    setEvents((prev) => {
      const exists = prev.some((e) => e.id === saved.id);
      const next = exists ? prev.map((e) => (e.id === saved.id ? saved : e)) : [...prev, saved];
      return next.sort((a, b) => a.startMs - b.startMs);
    });
    showToast('Event saved');
  };

  const deleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    showToast('Event deleted');
  };

  // Timer actions
  const startTimer = useCallback(
    (label: string, seconds: number, color?: TimerColorKey) => {
      void unlockSound().then((ok) => {
        if (ok) setSoundReady(true);
      });
      const assignedColor =
        color || TIMER_CYCLE[colorCursorRef.current++ % TIMER_CYCLE.length];
      const endTimestamp = Date.now() + seconds * 1000;
      const newTimer: HubTimer = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label,
        totalSeconds: seconds,
        remainingSeconds: seconds,
        endTimestamp,
        isRunning: true,
        isComplete: false,
        color: assignedColor,
      };
      setTimers((prev) => [newTimer, ...prev].slice(0, 6));
      showToast(`Started ${label}`);
    },
    [showToast]
  );

  const togglePauseTimer = (id: string) => {
    setTimers((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        if (t.isComplete) {
          return {
            ...t,
            remainingSeconds: t.totalSeconds,
            endTimestamp: Date.now() + t.totalSeconds * 1000,
            isRunning: true,
            isComplete: false,
          };
        }
        if (t.isRunning) {
          return { ...t, isRunning: false, endTimestamp: null };
        }
        return {
          ...t,
          isRunning: true,
          endTimestamp: Date.now() + t.remainingSeconds * 1000,
        };
      })
    );
  };

  const addMinuteTimer = (id: string) => {
    setTimers((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextRem = t.remainingSeconds + 60;
        return {
          ...t,
          totalSeconds: Math.max(t.totalSeconds, nextRem),
          remainingSeconds: nextRem,
          isComplete: false,
          endTimestamp: t.isRunning ? Date.now() + nextRem * 1000 : null,
        };
      })
    );
  };

  const resetTimer = (id: string) => {
    setTimers((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              remainingSeconds: t.totalSeconds,
              isRunning: false,
              isComplete: false,
              endTimestamp: null,
            }
          : t
      )
    );
  };

  const removeTimer = (id: string) => {
    setTimers((prev) => prev.filter((t) => t.id !== id));
  };

  // Notes actions
  const addNote = (payload: {
    text: string;
    authorName: string;
    color: NoteColor;
    pinned: boolean;
  }) => {
    const ts = Date.now();
    const note: HouseholdNote = {
      id: `${ts}-${Math.random().toString(36).slice(2, 6)}`,
      ...payload,
      completed: false,
      createdAt: ts,
      updatedAt: ts,
    };
    setNotes((prev) => [note, ...prev]);
    showToast('Note posted');
  };

  const toggleNotePin = (id: string) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned, updatedAt: Date.now() } : n))
    );
  };

  const toggleNoteComplete = (id: string) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, completed: !n.completed, updatedAt: Date.now() } : n
      )
    );
  };

  const deleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    showToast('Note deleted');
  };

  const cycleTheme = () => {
    const order: ThemeMode[] = ['auto', 'day', 'night'];
    const next = order[(order.indexOf(prefs.themeMode) + 1) % order.length];
    updatePrefs({ themeMode: next });
    showToast(
      next === 'auto'
        ? 'Theme: Auto (sunrise/sunset)'
        : next === 'day'
          ? 'Theme: Light Day'
          : 'Theme: Warm Night'
    );
  };

  // Persistent live radio controls
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audio.volume = 1;
    radioAudioRef.current = audio;

    const onPlaying = () => {
      setRadioStatus('playing');
      setRadioError(null);
    };
    const onWaiting = () => {
      setRadioStatus((prev) => (prev === 'idle' ? 'idle' : 'loading'));
    };
    const onError = () => {
      const attempt = radioAttemptRef.current;
      const station = RADIO_STATIONS.find((s) => s.id === attempt.stationId);
      if (station?.backupUrl && !attempt.usedBackup) {
        attempt.usedBackup = true;
        audio.src = station.backupUrl;
        void audio.play().catch(() => {
          setRadioStatus('error');
          setRadioError(
            station.httpOnly && window.location.protocol === 'https:'
              ? 'This stream is HTTP-only — play it on your Pi 4 Nest Hub.'
              : 'Could not connect right now. Tap play to retry.'
          );
        });
        return;
      }
      setRadioStatus('error');
      setRadioError(
        station?.httpOnly && window.location.protocol === 'https:'
          ? 'This stream is HTTP-only — play it on your Pi 4 Nest Hub.'
          : 'Could not connect right now. Tap play to retry.'
      );
    };

    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('error', onError);
    return () => {
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('error', onError);
      audio.pause();
      audio.src = '';
    };
  }, []);

  // Live song metadata for the active playing station
  useEffect(() => {
    if (!radioStation || (radioStatus !== 'playing' && radioStatus !== 'loading')) {
      setRadioNowPlaying(null);
      return;
    }
    setRadioNowPlaying(null);
    return subscribeRadioMetadata(radioStation.id, setRadioNowPlaying);
  }, [radioStation, radioStatus]);

  const stopRadio = () => {
    const audio = radioAudioRef.current;
    if (audio) {
      audio.pause();
      audio.src = '';
    }
    setRadioStatus('idle');
    setRadioError(null);
  };

  const playRadioStation = (station: RadioStation) => {
    const audio = radioAudioRef.current;
    if (!audio) return;
    setRadioStation(station);
    setRadioError(null);
    setRadioStatus('loading');
    radioAttemptRef.current = { stationId: station.id, usedBackup: false };
    audio.src = station.url;
    void audio.play().catch(() => {
      if (station.httpOnly && window.location.protocol === 'https:') {
        setRadioStatus('error');
        setRadioError('This stream is HTTP-only — play it on your Pi 4 Nest Hub.');
      }
    });
  };

  const handleSelectStation = (station: RadioStation) => {
    if (radioStation?.id === station.id && (radioStatus === 'playing' || radioStatus === 'loading')) {
      stopRadio();
      return;
    }
    playRadioStation(station);
  };

  const handleToggleRadioPlay = () => {
    if (radioStatus === 'playing' || radioStatus === 'loading') {
      stopRadio();
    } else {
      playRadioStation(radioStation || RADIO_STATIONS[0]);
    }
  };

  const nextEvent = useMemo(() => {
    const nowMs = now.getTime();
    return events.find((ev) => ev.endMs > nowMs) || null;
  }, [events, now]);

  const activeTimer = useMemo(() => {
    return (
      timers.find((t) => t.isComplete) ||
      timers.find((t) => t.isRunning) ||
      timers[0] ||
      null
    );
  }, [timers]);

  const pinnedNote = useMemo(() => {
    const activeNotes = notes.filter((n) => !n.completed);
    return (
      activeNotes.find((n) => n.pinned) ||
      activeNotes[0] ||
      notes.find((n) => n.pinned) ||
      notes[0] ||
      null
    );
  }, [notes]);

  const weatherTheme = getAtmosphereStyles(weather?.atmosphere || 'partly-cloudy');

  const shellContent = (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[var(--canvas)] text-[var(--ink)] transition-colors duration-300">
      {/* Horizontal Touch Swipe Carousel */}
      <main
        ref={carouselRef}
        onScroll={handleCarouselScroll}
        className="no-scrollbar flex min-h-0 w-full flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden scroll-smooth"
      >
        <section className="h-full w-full shrink-0 snap-start snap-always overflow-hidden">
          <WeatherPage
            now={now}
            clockFormat={prefs.clockFormat}
            onToggleClockFormat={() => {
              const next = prefs.clockFormat === '12h' ? '24h' : '12h';
              updatePrefs({ clockFormat: next });
              showToast(`Clock: ${next === '12h' ? '12-hour' : '24-hour'}`);
            }}
            weather={weather}
            loading={weatherLoading}
            error={weatherError}
            unit={prefs.tempUnit}
            onRefresh={() => void loadWeather()}
            onSelectLocation={(loc) =>
              updatePrefs({
                locationName: loc.name,
                latitude: loc.latitude,
                longitude: loc.longitude,
              })
            }
            onToggleUnit={() => updatePrefs({ tempUnit: prefs.tempUnit === 'F' ? 'C' : 'F' })}
            isActive={!dimClockOpen && activePage === 'weather'}
          />
        </section>

        <section className="h-full w-full shrink-0 snap-start snap-always overflow-hidden">
          <ClockHomePage
            now={now}
            clockFormat={prefs.clockFormat}
            onToggleClockFormat={() => {
              const next = prefs.clockFormat === '12h' ? '24h' : '12h';
              updatePrefs({ clockFormat: next });
              showToast(`Clock: ${next === '12h' ? '12-hour' : '24-hour'}`);
            }}
            weather={weather}
            weatherLoading={weatherLoading}
            nextEvent={nextEvent}
            pinnedNote={pinnedNote}
            timers={timers}
            onTogglePauseTimer={togglePauseTimer}
            onStartQuickTimer={(label, seconds, color) => startTimer(label, seconds, color)}
            onNavigate={scrollToPage}
            isActive={!dimClockOpen && activePage === 'clock'}
            onOpenDimClock={() => setDimClockOpen(true)}
          />
        </section>

        <section className="h-full w-full shrink-0 snap-start snap-always overflow-hidden">
          <CalendarPage
            now={now}
            events={events}
            onSaveEvent={saveEvent}
            onDeleteEvent={deleteEvent}
          />
        </section>

        <section className="h-full w-full shrink-0 snap-start snap-always overflow-hidden">
          <TimersPage
            timers={timers}
            soundReady={soundReady}
            onUnlockSound={() => void handleUnlockSound()}
            onStartTimer={startTimer}
            onTogglePause={togglePauseTimer}
            onAddMinute={addMinuteTimer}
            onReset={resetTimer}
            onRemove={removeTimer}
          />
        </section>

        <section className="h-full w-full shrink-0 snap-start snap-always overflow-hidden">
          <NotesPage
            notes={notes}
            defaultAuthor="Home"
            onAddNote={addNote}
            onTogglePin={toggleNotePin}
            onToggleComplete={toggleNoteComplete}
            onDeleteNote={deleteNote}
          />
        </section>

        <section className="h-full w-full shrink-0 snap-start snap-always overflow-hidden">
          <KitchenPage
            onSendToTimer={(label, seconds) => startTimer(label, seconds)}
          />
        </section>

        <section className="h-full w-full shrink-0 snap-start snap-always overflow-hidden">
          <RadioPage
            currentStation={radioStation}
            status={radioStatus}
            errorMsg={radioError}
            nowPlaying={radioNowPlaying}
            onSelectStation={handleSelectStation}
            onTogglePlay={handleToggleRadioPlay}
          />
        </section>
      </main>

      {/* Unified Kitchen Helper-Style Bottom Pill Navigation Rail */}
      <BottomNavRail
        activePage={activePage}
        onSelectPage={scrollToPage}
        themeMode={prefs.themeMode}
        onCycleTheme={cycleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
        previewFrame={prefs.previewFrame}
        onTogglePreviewFrame={() => updatePrefs({ previewFrame: !prefs.previewFrame })}
        activeTimer={activeTimer}
        radioStationName={radioStation?.shortName || null}
        radioStatus={radioStatus}
        weatherMode={activePage === 'weather'}
        weatherPillBg={weatherTheme.pillBg}
        weatherPillInk={weatherTheme.pillInk}
      />

      {/* Ephemeral Toast Notification */}
      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-[76px] left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#1f1a17]/95 px-5 py-2.5 text-sm font-medium text-white shadow-lg dark:bg-[#f5eae0] dark:text-[#1f1a17]"
        >
          {toast}
        </div>
      )}

      {/* Dim Full-Screen Night Clock (auto 11 PM – 6 AM or manual Moon button; tap anywhere to wake) */}
      {dimClockOpen && (() => {
        const h = now.getHours();
        const dimHours =
          prefs.clockFormat === '24h' ? String(h).padStart(2, '0') : String(h % 12 || 12);
        const dimMinutes = String(now.getMinutes()).padStart(2, '0');
        const dimPeriod = h >= 12 ? 'PM' : 'AM';
        const dimDate = now.toLocaleDateString([], {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        });
        return (
          <button
            type="button"
            onClick={() => setDimClockOpen(false)}
            aria-label="Exit dim night clock"
            className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#000000] text-[#b4967d]"
          >
            <div className="font-display flex items-baseline justify-center font-semibold tracking-tight tabular-nums leading-none">
              <span className="text-[clamp(6.5rem,21vw,14rem)]">{dimHours}</span>
              <span className="colon-pulse px-2 text-[clamp(5.5rem,17vw,12rem)] opacity-55">:</span>
              <span className="text-[clamp(6.5rem,21vw,14rem)] text-[#5d87ab]">{dimMinutes}</span>
              {prefs.clockFormat === '12h' && (
                <span className="ml-3 text-[clamp(1.6rem,4vw,2.6rem)] font-medium opacity-50">
                  {dimPeriod}
                </span>
              )}
            </div>
            <p className="mt-4 font-display text-xl font-medium opacity-50">
              {dimDate}
              {weather ? ` · ${weather.currentTemp}°` : ''}
            </p>
            {activeTimer && (activeTimer.isRunning || activeTimer.isComplete) && (
              <p className="mt-3 font-mono text-base tabular-nums opacity-45">
                {activeTimer.label} ·{' '}
                {activeTimer.isComplete ? 'Done' : formatTimerCompact(activeTimer.remainingSeconds)}
              </p>
            )}
            <span className="mt-10 text-xs font-medium opacity-25">Tap anywhere to wake</span>
          </button>
        );
      })()}

      {/* Settings & Raspberry Pi 4 Cast Guide Modal */}
      <CastGuideModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        prefs={prefs}
        onUpdatePrefs={updatePrefs}
        wakeLockActive={wakeLockActive}
        soundReady={soundReady}
        onUnlockSound={() => void handleUnlockSound()}
      />
    </div>
  );

  // Desktop optional exact 1024×600 Google Nest Hub 7" preview frame
  if (prefs.previewFrame) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#141210] p-6">
        <p className="text-xs font-medium text-white/60">
          Google Nest Hub 7&quot; Preview · 1024 × 600
        </p>
        <div className="h-[600px] w-[1024px] max-w-full overflow-hidden rounded-[28px] shadow-2xl ring-8 ring-[#2a2623]">
          {shellContent}
        </div>
      </div>
    );
  }

  return shellContent;
}
