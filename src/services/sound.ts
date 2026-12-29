let audioCtx: AudioContext | null = null;
let soundUnlocked = false;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

export function isSoundUnlocked(): boolean {
  return soundUnlocked && audioCtx?.state === 'running';
}

export async function unlockSound(): Promise<boolean> {
  const ctx = getContext();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    // Silent tiny pulse to satisfy Cast browser autoplay policy
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.02);
    soundUnlocked = ctx.state === 'running';
    return soundUnlocked;
  } catch {
    return false;
  }
}

export function playTimerChime(): void {
  const ctx = getContext();
  if (!ctx || ctx.state !== 'running') return;

  const notes = [587.33, 783.99, 1046.5]; // Warm D5 -> G5 -> C6 bell chord
  const base = ctx.currentTime;

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, base + idx * 0.16);
    gain.gain.setValueAtTime(0.001, base + idx * 0.16);
    gain.gain.exponentialRampToValueAtTime(0.18, base + idx * 0.16 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, base + idx * 0.16 + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(base + idx * 0.16);
    osc.stop(base + idx * 0.16 + 0.95);
  });
}
