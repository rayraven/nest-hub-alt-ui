import type { CalendarEvent, CalendarInfo } from '../types/hub';

export const LOCAL_CALENDARS: CalendarInfo[] = [
  { id: 'personal', summary: 'Personal', primary: true, toneIndex: 1 },
  { id: 'work', summary: 'Work', toneIndex: 0 },
  { id: 'family', summary: 'Family', toneIndex: 2 },
  { id: 'home', summary: 'Home', toneIndex: 3 },
];

function parseIcsDate(rawValue: string): { ms: number; isAllDay: boolean } | null {
  const val = rawValue.trim();
  // All-day format: YYYYMMDD
  if (/^\d{8}$/.test(val)) {
    const y = Number(val.slice(0, 4));
    const m = Number(val.slice(4, 6)) - 1;
    const d = Number(val.slice(6, 8));
    return { ms: new Date(y, m, d).getTime(), isAllDay: true };
  }
  // Date-time format: YYYYMMDDTHHmmss(Z)?
  const match = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  if (!match) return null;
  const [, y, m, d, hh, mm, ss = '00', isUtc] = match;
  if (isUtc) {
    return {
      ms: Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss)),
      isAllDay: false,
    };
  }
  return {
    ms: new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss)).getTime(),
    isAllDay: false,
  };
}

function unescapeIcsText(value: string): string {
  return value
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

export function parseIcsEvents(icsText: string, targetCalendarId = 'personal'): CalendarEvent[] {
  const cal = LOCAL_CALENDARS.find((c) => c.id === targetCalendarId) || LOCAL_CALENDARS[0];
  // Unfold RFC 5545 folded lines
  const unfolded = icsText.replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const events: CalendarEvent[] = [];
  let inEvent = false;
  let fields: Record<string, string> = {};

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      fields = {};
      continue;
    }
    if (line === 'END:VEVENT') {
      if (inEvent && fields.DTSTART) {
        const start = parseIcsDate(fields.DTSTART);
        if (start) {
          const endParsed = fields.DTEND ? parseIcsDate(fields.DTEND) : null;
          const endMs = endParsed
            ? endParsed.ms
            : start.isAllDay
              ? start.ms + 86400000
              : start.ms + 3600000;
          events.push({
            id: fields.UID
              ? `ics-${fields.UID.slice(0, 48)}`
              : `ics-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            calendarId: cal.id,
            calendarName: cal.summary,
            toneIndex: cal.toneIndex,
            title: fields.SUMMARY ? unescapeIcsText(fields.SUMMARY) : 'Untitled event',
            description: fields.DESCRIPTION ? unescapeIcsText(fields.DESCRIPTION) : undefined,
            location: fields.LOCATION ? unescapeIcsText(fields.LOCATION) : undefined,
            startMs: start.ms,
            endMs,
            isAllDay: start.isAllDay,
            attendeeCount: 0,
          });
        }
      }
      inEvent = false;
      continue;
    }
    if (!inEvent) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const rawKey = line.slice(0, colonIdx).split(';')[0].toUpperCase();
    const rawVal = line.slice(colonIdx + 1);
    if (!fields[rawKey]) {
      fields[rawKey] = rawVal;
    }
  }

  return events.sort((a, b) => a.startMs - b.startMs);
}
