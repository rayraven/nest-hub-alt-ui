let audioCtx: AudioContext | null = null;
let chimeAudioUrl: string | null = null;
let chimeAudioEl: HTMLAudioElement | null = null;
let soundUnlocked = false;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

/**
 * Generates a crisp, kitchen-audible 16-bit PCM WAV bell chime (D5 -> G5 -> C6, twice)
 * entirely in memory so it works offline on Raspberry Pi + DashCast HTML5 audio output.
 */
function buildChimeWavUrl(): string | null {
  if (chimeAudioUrl) return chimeAudioUrl;
  if (typeof window === 'undefined' || typeof Blob === 'undefined') return null;

  const sampleRate = 22050;
  const durationSec = 2.05;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  // WAV header
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  // Two gentle rising bell chimes (D5 -> G5 -> C6)
  const hits: { freq: number; start: number; len: number; amp: number }[] = [
    { freq: 587.33, start: 0.0, len: 0.72, amp: 0.34 },
    { freq: 783.99, start: 0.16, len: 0.72, amp: 0.32 },
    { freq: 1046.5, start: 0.32, len: 0.85, amp: 0.3 },
    { freq: 587.33, start: 1.0, len: 0.75, amp: 0.38 },
    { freq: 783.99, start: 1.16, len: 0.75, amp: 0.36 },
    { freq: 1046.5, start: 1.32, len: 0.72, amp: 0.34 },
  ];

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;
    for (const hit of hits) {
      const dt = t - hit.start;
      if (dt < 0 || dt > hit.len) continue;
      const attack = Math.min(1, dt / 0.015);
      const decay = Math.exp(-dt * 4.2);
      // Fundamental + soft harmonic overtone for warm bell clarity
      sample +=
        hit.amp *
        attack *
        decay *
        (0.8 * Math.sin(2 * Math.PI * hit.freq * dt) +
          0.2 * Math.sin(2 * Math.PI * hit.freq * 2 * dt));
    }
    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, clamped * 0x7fff, true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  chimeAudioUrl = URL.createObjectURL(blob);
  return chimeAudioUrl;
}

function getChimeAudioElement(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!chimeAudioEl) {
    const url = buildChimeWavUrl();
    if (!url) return null;
    chimeAudioEl = new Audio(url);
    chimeAudioEl.preload = 'auto';
    chimeAudioEl.volume = 0.9;
  }
  return chimeAudioEl;
}

function playWebAudioFallback(): void {
  const ctx = getContext();
  if (!ctx) return;
  const trigger = () => {
    const notes = [
      { freq: 587.33, offset: 0 },
      { freq: 783.99, offset: 0.16 },
      { freq: 1046.5, offset: 0.32 },
      { freq: 587.33, offset: 1.0 },
      { freq: 783.99, offset: 1.16 },
      { freq: 1046.5, offset: 1.32 },
    ];
    const base = ctx.currentTime;
    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, base + note.offset);
      gain.gain.setValueAtTime(0.001, base + note.offset);
      gain.gain.exponentialRampToValueAtTime(0.36, base + note.offset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, base + note.offset + 0.72);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(base + note.offset);
      osc.stop(base + note.offset + 0.75);
    }
  };

  if (ctx.state === 'suspended') {
    void ctx.resume().then(trigger).catch(() => {});
  } else {
    trigger();
  }
}

export function isSoundUnlocked(): boolean {
  return soundUnlocked || audioCtx?.state === 'running';
}

export async function unlockSound(): Promise<boolean> {
  const ctx = getContext();
  let ok = false;

  if (ctx) {
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.02);
      if (ctx.state === 'running') ok = true;
    } catch {
      // Ignore Web Audio errors; HTMLAudio fallback handles playback
    }
  }

  // Prime HTML5 <audio> element on gesture for DashCast / Nest Hub routing
  const el = getChimeAudioElement();
  if (el) {
    try {
      const prevVol = el.volume;
      el.volume = 0.001;
      const playPromise = el.play();
      if (playPromise) {
        await playPromise;
      }
      el.pause();
      el.currentTime = 0;
      el.volume = prevVol;
      ok = true;
    } catch {
      // Keep trying on subsequent gestures
    }
  }

  if (ok) soundUnlocked = true;
  return ok;
}

export function playTimerChime(): void {
  const el = getChimeAudioElement();
  if (el) {
    try {
      el.pause();
      el.currentTime = 0;
      el.volume = 0.9;
      const promise = el.play();
      if (promise) {
        promise.catch(() => {
          playWebAudioFallback();
        });
      }
      return;
    } catch {
      // Fall through to Web Audio
    }
  }
  playWebAudioFallback();
}
