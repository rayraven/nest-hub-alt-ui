import { Loader2, Pause, Play, Radio, Volume2, VolumeX } from 'lucide-react';
import { RADIO_STATIONS, type RadioStation } from '../../data/radio';
import type { RadioStatus } from '../../types/hub';

interface RadioPageProps {
  currentStation: RadioStation | null;
  status: RadioStatus;
  errorMsg: string | null;
  volume: number;
  onSelectStation: (station: RadioStation) => void;
  onTogglePlay: () => void;
  onChangeVolume: (next: number) => void;
}

export function RadioPage({
  currentStation,
  status,
  errorMsg,
  volume,
  onSelectStation,
  onTogglePlay,
  onChangeVolume,
}: RadioPageProps) {
  const isPlaying = status === 'playing';
  const isLoading = status === 'loading';
  const activeStation = currentStation || RADIO_STATIONS[0];
  const featured = RADIO_STATIONS.filter((s) => s.featured);
  const extras = RADIO_STATIONS.filter((s) => !s.featured);
  const isHttpsPage =
    typeof window !== 'undefined' && window.location.protocol === 'https:';

  return (
    <div className="flex h-full w-full items-center justify-center p-3.5 sm:p-5">
      <div className="grid h-full min-h-0 w-full max-w-6xl grid-rows-[auto_1fr] gap-3.5 md:gap-4">
        {/* Top Hero: Now Playing Console */}
        <div
          className={`flex flex-wrap items-center justify-between gap-4 rounded-[30px] p-5 transition-colors duration-300 sm:p-6 ${activeStation.cardClass}`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? `Stop ${activeStation.name}` : `Play ${activeStation.name}`}
              className={`m3-spring flex h-[64px] w-[64px] shrink-0 items-center justify-center rounded-full shadow-md transition-transform active:scale-92 ${activeStation.accentClass}`}
            >
              {isLoading ? (
                <Loader2 className="h-7 w-7 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-7 w-7 fill-current" />
              ) : (
                <Play className="h-7 w-7 translate-x-[1.5px] fill-current" />
              )}
            </button>

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold opacity-80">
                <Radio className="h-3.5 w-3.5" />
                <span>
                  {isPlaying
                    ? 'Live now'
                    : isLoading
                      ? 'Connecting…'
                      : status === 'error'
                        ? 'Stream unavailable'
                        : 'Ready to play'}
                </span>
                {isPlaying && (
                  <span className="ml-1 inline-flex h-3 items-end gap-[2px]" aria-hidden="true">
                    <span
                      className="eq-bar w-[3px] rounded-full bg-current"
                      style={{ animationDelay: '0s' }}
                    />
                    <span
                      className="eq-bar w-[3px] rounded-full bg-current"
                      style={{ animationDelay: '0.18s' }}
                    />
                    <span
                      className="eq-bar w-[3px] rounded-full bg-current"
                      style={{ animationDelay: '0.36s' }}
                    />
                  </span>
                )}
              </div>
              <h1 className="truncate font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                {activeStation.name}
              </h1>
              <p className="truncate text-sm opacity-80">
                {errorMsg || `${activeStation.tagline} · ${activeStation.location}`}
              </p>
            </div>
          </div>

          {/* Touch-Friendly Volume Control */}
          <div className="flex w-full items-center gap-2.5 rounded-full bg-white/55 px-3 py-2 backdrop-blur-xs dark:bg-black/25 sm:w-auto sm:min-w-[250px]">
            <button
              type="button"
              onClick={() => onChangeVolume(Math.max(0, Math.round((volume - 0.1) * 10) / 10))}
              aria-label="Decrease radio volume"
              className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-white/75 text-[#1f1a17] transition-transform active:scale-92 dark:bg-white/15 dark:text-white"
            >
              {volume === 0 ? <VolumeX className="h-4 w-4" /> : <span className="text-lg font-semibold leading-none">−</span>}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
              aria-label="Radio volume"
              className="h-2 min-w-0 flex-1 cursor-pointer accent-[#2c4a42] dark:accent-[#f2b48c]"
            />
            <button
              type="button"
              onClick={() => onChangeVolume(Math.min(1, Math.round((volume + 0.1) * 10) / 10))}
              aria-label="Increase radio volume"
              className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-white/75 text-[#1f1a17] transition-transform active:scale-92 dark:bg-white/15 dark:text-white"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Station Tiles Grid */}
        <div className="grid min-h-0 grid-rows-[1.15fr_0.85fr] gap-3.5 md:gap-4">
          {/* Featured Stations: London Telugu Radio & Telugu One Radio */}
          <div className="grid min-h-0 grid-cols-1 gap-3.5 sm:grid-cols-2 md:gap-4">
            {featured.map((station) => {
              const selected = activeStation.id === station.id;
              const stationPlaying = selected && isPlaying;
              const stationLoading = selected && isLoading;

              return (
                <button
                  key={station.id}
                  type="button"
                  onClick={() => onSelectStation(station)}
                  className={`m3-spring flex min-h-0 flex-col justify-between rounded-[28px] p-5 text-left transition-all active:scale-[0.985] ${station.cardClass} ${
                    selected ? 'ring-2 ring-[var(--ink)]/35' : ''
                  }`}
                >
                  <div className="flex w-full items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-2xl font-semibold leading-tight">
                        {station.name}
                      </h2>
                      <p className="mt-1 text-sm opacity-80">{station.tagline}</p>
                    </div>
                    <span
                      className={`flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full ${station.accentClass}`}
                    >
                      {stationLoading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : stationPlaying ? (
                        <Pause className="h-5 w-5 fill-current" />
                      ) : (
                        <Play className="h-5 w-5 translate-x-[1px] fill-current" />
                      )}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold opacity-80">
                    <span>{station.location}</span>
                    {station.httpOnly && isHttpsPage && (
                      <span>Plays on Pi 4 HTTP host</span>
                    )}
                    {stationPlaying && <span>Playing</span>}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bonus Verified Telugu Stations */}
          <div className="grid min-h-0 grid-cols-1 gap-3.5 sm:grid-cols-2 md:gap-4">
            {extras.map((station) => {
              const selected = activeStation.id === station.id;
              const stationPlaying = selected && isPlaying;
              const stationLoading = selected && isLoading;

              return (
                <button
                  key={station.id}
                  type="button"
                  onClick={() => onSelectStation(station)}
                  className={`m3-spring flex items-center justify-between gap-3 rounded-[26px] px-5 py-4 text-left transition-all active:scale-[0.985] ${station.cardClass} ${
                    selected ? 'ring-2 ring-[var(--ink)]/35' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-lg font-semibold">
                      {station.name}
                    </h3>
                    <p className="truncate text-xs opacity-80 sm:text-sm">{station.tagline}</p>
                  </div>
                  <span
                    className={`flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full ${station.accentClass}`}
                  >
                    {stationLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : stationPlaying ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
