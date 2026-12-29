import { useMemo, useState } from 'react';
import {
  CalendarDays,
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
  events: CalendarEvent[];
  onSaveEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
}

const EVENT_TONES = [
  {
    chipLight: 'bg-[#d6daf7] text-[#22255a]',
    chipDark: 'dark:bg-[#2c3054] dark:text-[#d9dcfb]',
    cardLight: 'bg-[#dfe2fa] text-[#1d204f]',
    cardDark: 'dark:bg-[#282b47] dark:text-[#e6e7fc]',
    progressBar: 'bg-[#4f56a8] dark:bg-[#9aa1f0]',
  },
  {
    chipLight: 'bg-[#cfe0d4] text-[#173928]',
    chipDark: 'dark:bg-[#22392c] dark:text-[#cae8d6]',
    cardLight: 'bg-[#d7e5da] text-[#163425]',
    cardDark: 'dark:bg-[#213328] dark:text-[#d6eedf]',
    progressBar: 'bg-[#2f6d4f] dark:bg-[#82cca6]',
  },
  {
    chipLight: 'bg-[#f8dfc0] text-[#4d2f0e]',
    chipDark: 'dark:bg-[#49321b] dark:text-[#fce0bc]',
    cardLight: 'bg-[#fae5cb] text-[#472b0c]',
    cardDark: 'dark:bg-[#3f2c1b] dark:text-[#fce3c5]',
    progressBar: 'bg-[#b56a25] dark:bg-[#f0b476]',
  },
  {
    chipLight: 'bg-[#f3d4de] text-[#4f1c31]',
    chipDark: 'dark:bg-[#462332] dark:text-[#f8cedd]',
    cardLight: 'bg-[#f7dce5] text-[#4a1b2e]',
    cardDark: 'dark:bg-[#3d212d] dark:text-[#f9d7e3]',
    progressBar: 'bg-[#a6446a] dark:bg-[#eb98b8]',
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

export function CalendarPage({
  events,
  onSaveEvent,
  onDeleteEvent,
}: CalendarPageProps) {
  const [selectedCalId, setSelectedCalId] = useState<string>('all');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CalendarEvent | null>(null);
  const [activeField, setActiveField] = useState<'title' | 'location' | 'description' | null>(null);
  const [activeTimeField, setActiveTimeField] = useState<'start' | 'end' | null>(null);

  // Composer form fields
  const [title, setTitle] = useState('');
  const [calendarId, setCalendarId] = useState('personal');
  const [dateStr, setDateStr] = useState(() => toDateInputValue(Date.now()));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [isAllDay, setIsAllDay] = useState(false);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  const nowMs = Date.now();
  const tomorrowMs = nowMs + 86400000;

  const filteredEvents = useMemo(() => {
    const base =
      selectedCalId === 'all'
        ? events
        : events.filter((ev) => ev.calendarId === selectedCalId);
    return [...base]
      .filter((ev) => ev.endMs >= nowMs - 15 * 60 * 1000)
      .sort((a, b) => a.startMs - b.startMs);
  }, [events, selectedCalId, nowMs]);

  const grouped = useMemo(() => {
    const today: CalendarEvent[] = [];
    const tomorrow: CalendarEvent[] = [];
    const upcoming: CalendarEvent[] = [];

    for (const ev of filteredEvents) {
      if (isSameDay(ev.startMs, nowMs)) today.push(ev);
      else if (isSameDay(ev.startMs, tomorrowMs)) tomorrow.push(ev);
      else upcoming.push(ev);
    }
    return { today, tomorrow, upcoming };
  }, [filteredEvents, nowMs, tomorrowMs]);

  const selectedEvent =
    filteredEvents.find((ev) => ev.id === selectedEventId) || filteredEvents[0] || null;

  const openCreate = () => {
    const nextHour = new Date();
    nextHour.setMinutes(0, 0, 0);
    nextHour.setHours(nextHour.getHours() + 1);
    const endHour = new Date(nextHour.getTime() + 3600000);

    setEditingId(null);
    setTitle('');
    setCalendarId(selectedCalId === 'all' ? 'personal' : selectedCalId);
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
    setSelectedEventId(saved.id);
    setComposerOpen(false);
  };

  const renderSection = (label: string, items: CalendarEvent[]) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-2.5">
        <p className="px-1 text-xs font-semibold text-[var(--ink-muted)]">{label}</p>
        {items.map((ev) => {
          const tone = EVENT_TONES[ev.toneIndex % EVENT_TONES.length];
          const isNow = ev.startMs <= nowMs && ev.endMs >= nowMs;
          const progress = isNow
            ? Math.max(
                6,
                Math.min(100, ((nowMs - ev.startMs) / Math.max(1, ev.endMs - ev.startMs)) * 100)
              )
            : 0;
          const isSelected = selectedEvent?.id === ev.id;

          return (
            <button
              key={ev.id}
              type="button"
              onClick={() => setSelectedEventId(ev.id)}
              className={`m3-spring flex w-full flex-col gap-2 rounded-[22px] px-5 py-4 text-left transition-all duration-150 active:scale-[0.99] ${tone.cardLight} ${tone.cardDark} ${
                isSelected ? 'ring-2 ring-[var(--accent)]' : ''
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-baseline gap-2.5">
                  <span className="font-mono text-sm font-medium tabular-nums opacity-85 shrink-0">
                    {formatEventTimeRange(ev.startMs, ev.endMs, ev.isAllDay)}
                  </span>
                  <span className="truncate font-display text-lg font-semibold">
                    {ev.title}
                  </span>
                  {isNow && <span className="text-xs font-semibold opacity-80">Now</span>}
                </div>
                {ev.location && (
                  <span className="max-w-[180px] truncate text-xs opacity-75">
                    {ev.location}
                  </span>
                )}
              </div>
              {isNow && (
                <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
                  <div
                    className={`h-full rounded-full ${tone.progressBar}`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-hidden p-4 sm:p-6">
      {/* Header & Filter Chips */}
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--ink)]">
            Calendar
          </h1>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCalId('all')}
              className={`min-h-[40px] rounded-full px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                selectedCalId === 'all'
                  ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                  : 'bg-[var(--surface-2)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              All
            </button>
            {LOCAL_CALENDARS.map((cal) => {
              const tone = EVENT_TONES[cal.toneIndex % EVENT_TONES.length];
              const isSelected = selectedCalId === cal.id;
              return (
                <button
                  key={cal.id}
                  type="button"
                  onClick={() => setSelectedCalId(cal.id)}
                  className={`min-h-[40px] rounded-full px-4 text-sm font-semibold transition-all whitespace-nowrap ${tone.chipLight} ${tone.chipDark} ${
                    isSelected ? 'ring-2 ring-[var(--ink)]/40' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  {cal.summary}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 font-display text-sm font-semibold text-[var(--on-accent)] transition-transform active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Add Event
        </button>
      </div>

      {/* Main Content Split */}
      <div className="mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-cols-1 gap-4 md:grid-cols-[1.45fr_0.95fr]">
        <div className="space-y-4 overflow-y-auto pr-1">
          {filteredEvents.length === 0 ? (
            <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-[28px] bg-[var(--surface-1)] p-8 text-center">
              <CalendarDays className="mb-3 h-10 w-10 text-[var(--ink-muted)] opacity-60" />
              <p className="font-display text-xl font-semibold text-[var(--ink)]">
                No upcoming events
              </p>
              <p className="mt-1 max-w-sm text-sm text-[var(--ink-muted)]">
                Tap Add Event to schedule something using the built-in keyboard—saved locally with
                zero sign-in.
              </p>
            </div>
          ) : (
            <>
              {renderSection(
                `Today · ${new Date(nowMs).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}`,
                grouped.today
              )}
              {renderSection(
                `Tomorrow · ${new Date(tomorrowMs).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}`,
                grouped.tomorrow
              )}
              {renderSection('Upcoming', grouped.upcoming)}
            </>
          )}
        </div>

        {/* Right Detail Panel */}
        <aside className="hidden min-h-0 flex-col justify-between overflow-y-auto rounded-[28px] bg-[var(--surface-1)] p-6 md:flex">
          {selectedEvent ? (
            <>
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    {selectedEvent.calendarName}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold leading-snug text-[var(--ink)]">
                    {selectedEvent.title}
                  </h2>
                </div>

                <div className="space-y-2.5 text-sm text-[var(--ink-muted)]">
                  <div className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span className="tabular-nums">
                      {new Date(selectedEvent.startMs).toLocaleDateString([], {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}{' '}
                      ·{' '}
                      {formatEventTimeRange(
                        selectedEvent.startMs,
                        selectedEvent.endMs,
                        selectedEvent.isAllDay
                      )}
                    </span>
                  </div>

                  {selectedEvent.location && (
                    <div className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{selectedEvent.location}</span>
                    </div>
                  )}
                </div>

                {selectedEvent.description && (
                  <p className="line-clamp-5 whitespace-pre-line text-sm leading-relaxed text-[var(--ink-muted)]">
                    {selectedEvent.description}
                  </p>
                )}
              </div>

              <div className="mt-6 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(selectedEvent)}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--surface-2)] px-4 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--surface-3)]"
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(selectedEvent)}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#fdeceb] px-4 text-sm font-semibold text-[#8c2c23] hover:opacity-90 dark:bg-[#49221e] dark:text-[#f8b9b3]"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-center text-sm text-[var(--ink-muted)]">
              Select an event to view or edit details.
            </div>
          )}
        </aside>
      </div>

      {/* Add / Edit Event Composer */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          onClick={() => setComposerOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md space-y-3.5 rounded-[32px] bg-[var(--surface-1)] p-6 text-[var(--ink)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">
                {editingId ? 'Edit Event' : 'New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close event form"
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[var(--surface-2)]"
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
              className="h-[46px] w-full cursor-pointer rounded-2xl bg-[var(--surface-2)] px-4 text-sm text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={calendarId}
                onChange={(e) => setCalendarId(e.target.value)}
                aria-label="Calendar category"
                className="h-[44px] rounded-2xl bg-[var(--surface-2)] px-3 text-sm font-medium outline-none"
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
                className="h-[44px] rounded-2xl bg-[var(--surface-2)] px-3 text-sm outline-none"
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
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTimeField('start')}
                  className="flex h-[48px] items-center justify-between rounded-2xl bg-[var(--surface-2)] px-4 text-left transition-colors hover:bg-[var(--surface-3)]"
                >
                  <span className="text-xs font-medium text-[var(--ink-muted)]">Start</span>
                  <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold tabular-nums text-[var(--ink)]">
                    <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {formatTimeDisplay(startTime)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTimeField('end')}
                  className="flex h-[48px] items-center justify-between rounded-2xl bg-[var(--surface-2)] px-4 text-left transition-colors hover:bg-[var(--surface-3)]"
                >
                  <span className="text-xs font-medium text-[var(--ink-muted)]">End</span>
                  <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold tabular-nums text-[var(--ink)]">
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
              className="h-[44px] w-full cursor-pointer rounded-2xl bg-[var(--surface-2)] px-4 text-sm text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />

            <textarea
              rows={2}
              readOnly
              maxLength={300}
              value={description}
              onClick={() => setActiveField('description')}
              onFocus={() => setActiveField('description')}
              placeholder="Notes (optional)"
              className="w-full cursor-pointer resize-none rounded-2xl bg-[var(--surface-2)] p-3.5 text-sm text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />

            <button
              type="submit"
              className="h-[48px] w-full rounded-full bg-[var(--accent)] font-display text-sm font-semibold text-[var(--on-accent)]"
            >
              {editingId ? 'Save Changes' : 'Add to Calendar'}
            </button>
          </form>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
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
                className="min-h-[44px] rounded-full bg-[var(--surface-2)] px-5 text-sm font-medium text-[var(--ink)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteEvent(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="min-h-[44px] rounded-full bg-[#b43b30] px-5 text-sm font-semibold text-white"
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
            // Bump end time +1 hour if it would fall at or before the new start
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
