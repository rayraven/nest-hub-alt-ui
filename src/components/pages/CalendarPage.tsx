import { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { CalendarEvent, CalendarInfo } from '../../types/hub';
import { LOCAL_CALENDARS } from '../../services/calendar';
import { SimpleKeyboard } from '../SimpleKeyboard';
import { SimpleTimePicker, formatTimeDisplay } from '../SimpleTimePicker';
import { formatEventTimeRange, isSameDay } from '../../utils/format';

interface CalendarPageProps {
  now: Date;
  events: CalendarEvent[];
  onSaveEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const EVENT_TONES = [
  {
    dot: 'bg-[#4f56a8] dark:bg-[#9aa1f0]',
    cardLight: 'bg-[#dfe2fa] text-[#1d204f]',
    cardDark: 'dark:bg-[#282b47] dark:text-[#e6e7fc]',
  },
  {
    dot: 'bg-[#2f6d4f] dark:bg-[#82cca6]',
    cardLight: 'bg-[#d7e5da] text-[#163425]',
    cardDark: 'dark:bg-[#213328] dark:text-[#d6eedf]',
  },
  {
    dot: 'bg-[#b56a25] dark:bg-[#f0b476]',
    cardLight: 'bg-[#fae5cb] text-[#472b0c]',
    cardDark: 'dark:bg-[#3f2c1b] dark:text-[#fce3c5]',
  },
  {
    dot: 'bg-[#a6446a] dark:bg-[#eb98b8]',
    cardLight: 'bg-[#f7dce5] text-[#4a1b2e]',
    cardDark: 'dark:bg-[#3d212d] dark:text-[#f9d7e3]',
  },
];

function toDateInputValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toTimeInputValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface DayCell {
  key: string;
  date: Date;
  inMonth: boolean;
  isToday: boolean;
}

function buildMonthGrid(year: number, month: number, today: Date): DayCell[] {
  const firstOfMonth = new Date(year, month, 1);
  // Monday-first index: Mon=0 ... Sun=6
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - startOffset);

  const cells: DayCell[] = [];
  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i
    );
    cells.push({
      key: `${cellDate.getFullYear()}-${cellDate.getMonth()}-${cellDate.getDate()}`,
      date: cellDate,
      inMonth: cellDate.getMonth() === month,
      isToday: isSameDay(cellDate.getTime(), today.getTime()),
    });
  }
  return cells;
}

export function CalendarPage({
  now,
  events,
  onSaveEvent,
  onDeleteEvent,
}: CalendarPageProps) {
  const [viewMonthOffset, setViewMonthOffset] = useState(0);
  const [selectedDateMs, setSelectedDateMs] = useState<number | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CalendarEvent | null>(null);
  const [activeField, setActiveField] = useState<'title' | 'location' | 'description' | null>(null);
  const [activeTimeField, setActiveTimeField] = useState<'start' | 'end' | null>(null);

  // Composer form fields
  const [title, setTitle] = useState('');
  const [calendarId, setCalendarId] = useState('personal');
  const [dateStr, setDateStr] = useState(() => toDateInputValue(now.getTime()));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [isAllDay, setIsAllDay] = useState(false);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  const viewDate = useMemo(
    () => new Date(now.getFullYear(), now.getMonth() + viewMonthOffset, 1),
    [now, viewMonthOffset]
  );

  const monthLabel = viewDate.toLocaleDateString([], {
    month: 'long',
    year: 'numeric',
  });

  const monthCells = useMemo(
    () => buildMonthGrid(viewDate.getFullYear(), viewDate.getMonth(), now),
    [viewDate, now]
  );

  // Map YYYY-M-D -> event tone dots for quick glance on month cells
  const eventDotsByDay = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const ev of events) {
      const d = new Date(ev.startMs);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const existing = map.get(key) || [];
      if (existing.length < 3) {
        existing.push(ev.toneIndex);
        map.set(key, existing);
      }
    }
    return map;
  }, [events]);

  const nowMs = now.getTime();

  const visibleEvents = useMemo(() => {
    if (selectedDateMs !== null) {
      return [...events]
        .filter((ev) => isSameDay(ev.startMs, selectedDateMs))
        .sort((a, b) => a.startMs - b.startMs);
    }
    return [...events]
      .filter((ev) => ev.endMs >= nowMs - 15 * 60 * 1000)
      .sort((a, b) => a.startMs - b.startMs);
  }, [events, selectedDateMs, nowMs]);

  const openCreate = () => {
    const baseDate = selectedDateMs !== null ? new Date(selectedDateMs) : new Date(now);
    const nextHour = new Date(baseDate);
    if (selectedDateMs === null || isSameDay(selectedDateMs, nowMs)) {
      nextHour.setHours(now.getHours() + 1, 0, 0, 0);
    } else {
      nextHour.setHours(10, 0, 0, 0);
    }
    const endHour = new Date(nextHour.getTime() + 3600000);

    setEditingId(null);
    setTitle('');
    setCalendarId('personal');
    setDateStr(toDateInputValue(nextHour.getTime()));
    setStartTime(toTimeInputValue(nextHour.getTime()));
    setEndTime(toTimeInputValue(endHour.getTime()));
    setIsAllDay(false);
    setLocation('');
    setDescription('');
    setComposerOpen(true);
  };

  const openEdit = (ev: CalendarEvent) => {
    setEditingId(ev.id);
    setTitle(ev.title);
    setCalendarId(ev.calendarId);
    setDateStr(toDateInputValue(ev.startMs));
    setStartTime(toTimeInputValue(ev.startMs));
    setEndTime(toTimeInputValue(ev.endMs));
    setIsAllDay(ev.isAllDay);
    setLocation(ev.location || '');
    setDescription(ev.description || '');
    setComposerOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) return;

    const cal: CalendarInfo =
      LOCAL_CALENDARS.find((c) => c.id === calendarId) || LOCAL_CALENDARS[0];
    const [y, m, d] = dateStr.split('-').map(Number);

    let startMs: number;
    let endMs: number;

    if (isAllDay) {
      startMs = new Date(y, m - 1, d, 0, 0).getTime();
      endMs = new Date(y, m - 1, d, 23, 59, 59).getTime();
    } else {
      const [sh, sm] = startTime.split(':').map(Number);
      const [eh, em] = endTime.split(':').map(Number);
      startMs = new Date(y, m - 1, d, sh, sm).getTime();
      endMs = new Date(y, m - 1, d, eh, em).getTime();
      if (endMs <= startMs) {
        endMs = startMs + 3600000;
      }
    }

    const saved: CalendarEvent = {
      id: editingId || `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      calendarId: cal.id,
      calendarName: cal.summary,
      toneIndex: cal.toneIndex,
      title: cleanedTitle,
      location: location.trim() || undefined,
      description: description.trim() || undefined,
      startMs,
      endMs,
      isAllDay,
      attendeeCount: 0,
    };

    onSaveEvent(saved);
    setComposerOpen(false);
  };

  const handlePickDay = (cell: DayCell) => {
    const cellMs = cell.date.getTime();
    if (selectedDateMs !== null && isSameDay(selectedDateMs, cellMs)) {
      setSelectedDateMs(null);
    } else {
      setSelectedDateMs(cellMs);
    }
  };

  const listHeading =
    selectedDateMs !== null
      ? new Date(selectedDateMs).toLocaleDateString([], {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        })
      : 'Upcoming';

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden p-3 sm:p-4">
      <div className="grid h-full min-h-0 w-full max-w-6xl grid-cols-1 gap-3 md:grid-cols-[1.18fr_0.82fr] md:gap-4">
        {/* LEFT: Current Month Calendar Grid */}
        <section className="flex min-h-0 flex-col rounded-[28px] bg-[var(--surface-1)] p-3.5 sm:p-4">
          {/* Month Navigation Header */}
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="truncate font-display text-xl font-semibold tracking-tight text-[var(--ink)] sm:text-2xl">
                {monthLabel}
              </h1>
              {(viewMonthOffset !== 0 || selectedDateMs !== null) && (
                <button
                  type="button"
                  onClick={() => {
                    setViewMonthOffset(0);
                    setSelectedDateMs(null);
                  }}
                  className="shrink-0 rounded-full bg-[var(--accent-container)] px-3 py-1 text-xs font-semibold text-[var(--on-accent-container)]"
                >
                  Today
                </button>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMonthOffset((m) => m - 1)}
                aria-label="Previous month"
                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--ink)] transition-colors hover:bg-[var(--surface-3)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMonthOffset((m) => m + 1)}
                aria-label="Next month"
                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--ink)] transition-colors hover:bg-[var(--surface-3)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Weekday Row (Monday first) */}
          <div className="mb-1 grid grid-cols-7 text-center">
            {WEEKDAYS.map((day) => (
              <span
                key={day}
                className="py-0.5 text-xs font-semibold text-[var(--ink-muted)]"
              >
                {day}
              </span>
            ))}
          </div>

          {/* 6-Row Month Grid */}
          <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6 gap-1">
            {monthCells.map((cell) => {
              const dots = eventDotsByDay.get(cell.key) || [];
              const isSelected =
                selectedDateMs !== null && isSameDay(cell.date.getTime(), selectedDateMs);

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => handlePickDay(cell)}
                  aria-label={cell.date.toLocaleDateString([], {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  })}
                  className={`flex min-h-0 flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors ${
                    cell.isToday
                      ? 'bg-[var(--accent)] font-bold text-[var(--on-accent)] shadow-xs'
                      : isSelected
                        ? 'bg-[var(--accent-container)] font-semibold text-[var(--on-accent-container)] ring-2 ring-[var(--accent)]'
                        : cell.inMonth
                          ? 'text-[var(--ink)] hover:bg-[var(--surface-2)]'
                          : 'text-[var(--ink-muted)] opacity-38 hover:opacity-70'
                  }`}
                >
                  <span className="font-display text-base leading-none tabular-nums sm:text-lg">
                    {cell.date.getDate()}
                  </span>
                  <span className="flex h-[5px] items-center gap-[3px]">
                    {dots.map((toneIdx, idx) => (
                      <span
                        key={idx}
                        className={`h-[5px] w-[5px] rounded-full ${
                          cell.isToday
                            ? 'bg-current opacity-85'
                            : EVENT_TONES[toneIdx % EVENT_TONES.length].dot
                        }`}
                      />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* RIGHT: Upcoming or Selected Day Events */}
        <aside className="flex min-h-0 flex-col rounded-[28px] bg-[var(--surface-1)] p-3.5 sm:p-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <h2 className="truncate font-display text-lg font-semibold text-[var(--ink)] sm:text-xl">
                {listHeading}
              </h2>
              {selectedDateMs !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedDateMs(null)}
                  className="shrink-0 rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)]"
                >
                  All
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full bg-[var(--accent)] px-3.5 font-display text-xs font-semibold text-[var(--on-accent)] transition-transform active:scale-95 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5">
            {visibleEvents.length === 0 ? (
              <div className="flex h-full min-h-[140px] flex-col items-center justify-center rounded-[22px] bg-[var(--surface-2)]/55 p-5 text-center">
                <CalendarDays className="mb-2 h-8 w-8 text-[var(--ink-muted)] opacity-60" />
                <p className="font-display text-base font-semibold text-[var(--ink)]">
                  {selectedDateMs !== null ? 'No events this day' : 'Clear schedule'}
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  Tap Add to save a local reminder.
                </p>
              </div>
            ) : (
              visibleEvents.map((ev) => {
                const tone = EVENT_TONES[ev.toneIndex % EVENT_TONES.length];
                const isTodayEv = isSameDay(ev.startMs, nowMs);
                return (
                  <article
                    key={ev.id}
                    className={`rounded-[20px] p-3.5 ${tone.cardLight} ${tone.cardDark}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-base font-semibold leading-snug">
                          {ev.title}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs opacity-85 tabular-nums">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {selectedDateMs === null &&
                              (isTodayEv
                                ? 'Today · '
                                : `${new Date(ev.startMs).toLocaleDateString([], {
                                    weekday: 'short',
                                    day: 'numeric',
                                    month: 'short',
                                  })} · `)}
                            {formatEventTimeRange(ev.startMs, ev.endMs, ev.isAllDay)}
                          </span>
                        </p>
                        {ev.location && (
                          <p className="mt-0.5 flex items-center gap-1 truncate text-xs opacity-75">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{ev.location}</span>
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(ev)}
                          aria-label={`Edit ${ev.title}`}
                          className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full bg-black/10 transition-colors hover:bg-black/20 dark:bg-white/12"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(ev)}
                          aria-label={`Delete ${ev.title}`}
                          className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full bg-black/10 transition-colors hover:bg-black/20 dark:bg-white/12"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </aside>
      </div>

      {/* Add / Edit Event Composer */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3"
          onClick={() => setComposerOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            className="max-h-[94vh] w-full max-w-md space-y-2.5 overflow-y-auto rounded-[28px] bg-[var(--surface-1)] p-5 text-[var(--ink)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">
                {editingId ? 'Edit Event' : 'New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close event form"
                className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[var(--surface-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <input
              type="text"
              required
              readOnly
              maxLength={100}
              value={title}
              onClick={() => setActiveField('title')}
              onFocus={() => setActiveField('title')}
              placeholder="Tap to enter event title"
              className="h-[44px] w-full cursor-pointer rounded-2xl bg-[var(--surface-2)] px-4 text-sm text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={calendarId}
                onChange={(e) => setCalendarId(e.target.value)}
                aria-label="Calendar category"
                className="h-[42px] rounded-2xl bg-[var(--surface-2)] px-3 text-sm font-medium outline-none"
              >
                {LOCAL_CALENDARS.map((cal) => (
                  <option key={cal.id} value={cal.id}>
                    {cal.summary}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="h-[42px] rounded-2xl bg-[var(--surface-2)] px-3 text-sm outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--ink-muted)]">
              <input
                type="checkbox"
                checked={isAllDay}
                onChange={(e) => setIsAllDay(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              All-day event
            </label>

            {!isAllDay && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTimeField('start')}
                  className="flex h-[44px] items-center justify-between rounded-2xl bg-[var(--surface-2)] px-3.5 text-left transition-colors hover:bg-[var(--surface-3)]"
                >
                  <span className="text-xs font-medium text-[var(--ink-muted)]">Start</span>
                  <span className="inline-flex items-center gap-1 font-display text-sm font-semibold tabular-nums text-[var(--ink)]">
                    <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {formatTimeDisplay(startTime)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTimeField('end')}
                  className="flex h-[44px] items-center justify-between rounded-2xl bg-[var(--surface-2)] px-3.5 text-left transition-colors hover:bg-[var(--surface-3)]"
                >
                  <span className="text-xs font-medium text-[var(--ink-muted)]">End</span>
                  <span className="inline-flex items-center gap-1 font-display text-sm font-semibold tabular-nums text-[var(--ink)]">
                    <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {formatTimeDisplay(endTime)}
                  </span>
                </button>
              </div>
            )}

            <input
              type="text"
              readOnly
              maxLength={120}
              value={location}
              onClick={() => setActiveField('location')}
              onFocus={() => setActiveField('location')}
              placeholder="Location (optional)"
              className="h-[42px] w-full cursor-pointer rounded-2xl bg-[var(--surface-2)] px-4 text-sm text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />

            <textarea
              rows={2}
              readOnly
              maxLength={300}
              value={description}
              onClick={() => setActiveField('description')}
              onFocus={() => setActiveField('description')}
              placeholder="Notes (optional)"
              className="w-full cursor-pointer resize-none rounded-2xl bg-[var(--surface-2)] p-3 text-sm text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />

            <button
              type="submit"
              className="h-[46px] w-full rounded-full bg-[var(--accent)] font-display text-sm font-semibold text-[var(--on-accent)]"
            >
              {editingId ? 'Save Changes' : 'Add to Calendar'}
            </button>
          </form>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="w-full max-w-sm space-y-4 rounded-[28px] bg-[var(--surface-1)] p-6 text-[var(--ink)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-xl font-semibold">Delete this event?</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              &ldquo;{pendingDelete.title}&rdquo; will be removed from your local calendar.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="min-h-[42px] rounded-full bg-[var(--surface-2)] px-5 text-sm font-medium text-[var(--ink)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteEvent(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="min-h-[42px] rounded-full bg-[#b43b30] px-5 text-sm font-semibold text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <SimpleKeyboard
        isOpen={activeField !== null}
        label={
          activeField === 'title'
            ? 'Title'
            : activeField === 'location'
              ? 'Location'
              : 'Notes'
        }
        value={
          activeField === 'title'
            ? title
            : activeField === 'location'
              ? location
              : description
        }
        placeholder={
          activeField === 'title'
            ? 'Event title'
            : activeField === 'location'
              ? 'Where is it'
              : 'Optional note'
        }
        maxLength={activeField === 'description' ? 200 : 80}
        onChange={(nextVal) => {
          if (activeField === 'title') setTitle(nextVal);
          else if (activeField === 'location') setLocation(nextVal);
          else if (activeField === 'description') setDescription(nextVal);
        }}
        onDone={() => setActiveField(null)}
      />

      <SimpleTimePicker
        isOpen={activeTimeField !== null}
        label={activeTimeField === 'end' ? 'End Time' : 'Start Time'}
        value={activeTimeField === 'end' ? endTime : startTime}
        onChange={(nextVal) => {
          if (activeTimeField === 'end') {
            setEndTime(nextVal);
          } else {
            setStartTime(nextVal);
            const [sh, sm] = nextVal.split(':').map(Number);
            const [eh, em] = endTime.split(':').map(Number);
            if (eh * 60 + em <= sh * 60 + sm) {
              const nextEndHour = (sh + 1) % 24;
              setEndTime(`${String(nextEndHour).padStart(2, '0')}:${String(sm).padStart(2, '0')}`);
            }
          }
        }}
        onClose={() => setActiveTimeField(null)}
      />
    </div>
  );
}
