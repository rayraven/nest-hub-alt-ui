import type { CalendarInfo } from '../types/hub';

export const LOCAL_CALENDARS: CalendarInfo[] = [
  { id: 'personal', summary: 'Personal', primary: true, toneIndex: 1 },
  { id: 'work', summary: 'Work', toneIndex: 0 },
  { id: 'family', summary: 'Family', toneIndex: 2 },
  { id: 'home', summary: 'Home', toneIndex: 3 },
];
