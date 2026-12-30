export interface RadioNowPlaying {
  title: string;
  subtitle?: string;
}

const POLL_INTERVAL_MS = 20_000;

function cleanText(raw: string): string {
  return raw
    .replace(/\uFFFD/g, '')
    .replace(/\?{3,}/g, '')
    .replace(/\s*\[[^\]]*isongs[^\]]*\]\s*/gi, ' ')
    .replace(/\s*\|\s*/g, ' · ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitArtistTitle(raw: string): RadioNowPlaying {
  const cleaned = cleanText(raw);
  if (!cleaned) return { title: '' };

  // Pattern like "Artist - 02 - Song" or "Artist - Song"
  const parts = cleaned
    .split(/\s+[-–—]\s+/)
    .map((p) => p.replace(/^\d{1,2}\s*$/, '').trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    const title = parts[parts.length - 1];
    const artist = parts.slice(0, -1).join(' · ');
    return { title, subtitle: artist || undefined };
  }

  return { title: cleaned };
}

async function fetchLondonTelugu(signal: AbortSignal): Promise<RadioNowPlaying | null> {
  const res = await fetch('https://c14.radioboss.fm:8033/status-json.xsl', {
    signal,
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    icestats?: {
      source?:
        | { listenurl?: string; title?: string; artist?: string }
        | Array<{ listenurl?: string; title?: string; artist?: string }>;
    };
  };
  const rawSource = data?.icestats?.source;
  const sources = Array.isArray(rawSource) ? rawSource : rawSource ? [rawSource] : [];
  // Prefer /autodj mount because it preserves UTF-8 characters properly
  const preferred =
    sources.find((s) => s.listenurl?.includes('/autodj') && s.title) ||
    sources.find((s) => s.title);
  if (!preferred?.title) return null;

  const parsed = splitArtistTitle(preferred.title);
  if (!parsed.title) return null;
  if (preferred.artist && !parsed.subtitle) {
    return { title: parsed.title, subtitle: cleanText(preferred.artist) };
  }
  return parsed;
}

async function fetchMelodyTelugu(signal: AbortSignal): Promise<RadioNowPlaying | null> {
  const res = await fetch('https://a1.asurahosting.com/api/nowplaying/melody_radio', {
    signal,
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    now_playing?: {
      song?: { title?: string; artist?: string; album?: string; text?: string };
    };
  };
  const song = data?.now_playing?.song;
  if (!song) return null;

  if (song.title) {
    const subParts = [song.artist, song.album].map((p) => cleanText(p || '')).filter(Boolean);
    return {
      title: cleanText(song.title),
      subtitle: subParts.length > 0 ? subParts.join(' · ') : undefined,
    };
  }
  if (song.text) {
    const parsed = splitArtistTitle(song.text);
    return parsed.title ? parsed : null;
  }
  return null;
}

async function fetchPiProxyMeta(
  stationId: string,
  signal: AbortSignal
): Promise<RadioNowPlaying | null> {
  const res = await fetch(`/api/radio-meta?id=${encodeURIComponent(stationId)}`, {
    signal,
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return null;

  const data = (await res.json()) as { title?: string; artist?: string };
  if (!data?.title) return null;
  const parsed = splitArtistTitle(data.title);
  if (!parsed.title) return null;
  if (data.artist && !parsed.subtitle) {
    return { title: parsed.title, subtitle: cleanText(data.artist) };
  }
  return parsed;
}

export function subscribeRadioMetadata(
  stationId: string,
  onUpdate: (meta: RadioNowPlaying | null) => void
): () => void {
  let cancelled = false;
  const deliver = (meta: RadioNowPlaying | null) => {
    if (!cancelled) onUpdate(meta);
  };

  // Zeno.FM exposes a live CORS-enabled Server-Sent Events stream
  if (stationId === 'telugu-hits' && typeof EventSource !== 'undefined') {
    const source = new EventSource('https://api.zeno.fm/mounts/metadata/subscribe/ysucrq37uwzuv');
    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as { streamTitle?: string };
        if (data?.streamTitle) {
          const parsed = splitArtistTitle(data.streamTitle);
          if (parsed.title) deliver(parsed);
        }
      } catch {
        // Ignore malformed SSE chunks
      }
    };
    source.onerror = () => {
      // Browser auto-reconnects; keep last valid track title
    };
    return () => {
      cancelled = true;
      source.close();
    };
  }

  // Polling stations (London Telugu, Melody Radio, and TORi via Pi local proxy)
  let controller: AbortController | null = null;
  const run = async () => {
    controller?.abort();
    controller = new AbortController();
    try {
      let result: RadioNowPlaying | null = null;
      if (stationId === 'london-telugu') {
        result = await fetchLondonTelugu(controller.signal);
      } else if (stationId === 'melody-telugu') {
        result = await fetchMelodyTelugu(controller.signal);
      } else if (stationId === 'telugu-one') {
        result = await fetchPiProxyMeta('telugu-one', controller.signal);
      }
      if (result) deliver(result);
    } catch {
      // Silently ignore network/CORS/abort errors
    }
  };

  void run();
  const intervalId = window.setInterval(() => void run(), POLL_INTERVAL_MS);

  return () => {
    cancelled = true;
    controller?.abort();
    window.clearInterval(intervalId);
  };
}
