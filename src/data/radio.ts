export interface RadioStation {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  location: string;
  url: string;
  backupUrl?: string;
  httpOnly?: boolean;
  featured?: boolean;
  cardClass: string;
  accentClass: string;
}

export const RADIO_STATIONS: RadioStation[] = [
  {
    id: 'london-telugu',
    name: 'London Telugu Radio',
    shortName: 'London Telugu',
    tagline: 'Telugu hits, shows & community radio',
    location: 'London, UK',
    url: 'https://c8.radioboss.fm/stream/33',
    backupUrl: 'https://c14.radioboss.fm:8033/stream',
    featured: true,
    cardClass:
      'bg-[#fce2b8] text-[#452a05] dark:bg-[#493418] dark:text-[#fce7c0]',
    accentClass:
      'bg-[#b56d16] text-white dark:bg-[#f0b459] dark:text-[#2b1a03]',
  },
  {
    id: 'telugu-one',
    name: 'Telugu One Radio (TORi)',
    shortName: 'TORi',
    tagline: 'Live news, talk & classic Telugu music',
    location: 'Global · Hyderabad',
    url: 'http://173.203.133.187:9700/;stream/1',
    backupUrl: 'http://173.203.133.187:9700/;',
    httpOnly: true,
    featured: true,
    cardClass:
      'bg-[#d5dff9] text-[#1c2654] dark:bg-[#262e4e] dark:text-[#dde4ff]',
    accentClass:
      'bg-[#3c50a6] text-white dark:bg-[#95a7f0] dark:text-[#161c3d]',
  },
  {
    id: 'telugu-hits',
    name: 'Telugu Hits',
    shortName: 'Telugu Hits',
    tagline: 'Non-stop Telugu chartbusters',
    location: 'Online · HD MP3',
    url: 'https://stream.zeno.fm/ysucrq37uwzuv',
    cardClass:
      'bg-[#f6d5cb] text-[#4e2012] dark:bg-[#462920] dark:text-[#fcd8cc]',
    accentClass:
      'bg-[#be5b3b] text-white dark:bg-[#ee9c80] dark:text-[#33140a]',
  },
  {
    id: 'melody-telugu',
    name: 'Melody Radio Telugu',
    shortName: 'Melody Telugu',
    tagline: 'Calm & evergreen Telugu melodies',
    location: 'Online · MP3',
    url: 'https://a1.asurahosting.com:9580/radio.mp3',
    cardClass:
      'bg-[#cee2d7] text-[#163628] dark:bg-[#22372c] dark:text-[#cbe8d8]',
    accentClass:
      'bg-[#2b6b4f] text-white dark:bg-[#7fc7a5] dark:text-[#0d261b]',
  },
];
