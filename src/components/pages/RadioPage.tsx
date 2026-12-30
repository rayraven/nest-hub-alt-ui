import { Loader2, Pause, Play, Radio } from 'lucide-react';
import { RADIO_STATIONS, type RadioStation } from '../../data/radio';
import type { RadioNowPlaying } from '../../services/radioMeta';
import type { RadioStatus } from '../../types/hub';

interface RadioPageProps {
  currentStation: RadioStation | null;
  status: RadioStatus;
  errorMsg: string | null;
  nowPlaying: RadioNowPlaying | null;
  onSelectStation: (station: RadioStation) => void;
  onTogglePlay: () => void;
}

export function RadioPage({
  currentStation,
  status,
  errorMsg,
  nowPlaying,
  onSelectStation,
  onTogglePlay,
}: RadioPageProps) {
  const isPlaying = status === 'playing';
  const isLoading = status === 'loading';
  const activeStation = currentStation || RADIO_STATIONS[0];
  const isHttpsPage =
    typeof window !== 'undefined' && window.location.protocol === 'https:';
  const showTrack = Boolean(nowPlaying?.title && (isPlaying || isLoading));

  return (
    <div className="flex h-full w-full items-center justify-center p-3 sm:p-4">
      <div className="grid h-full min-h-0 w-full max-w-6xl grid-rows-[auto_1fr] gap-3 md:gap-3.5">
        {/* Top Hero: Now Playing Console with Live Song Metadata */}
        <div
          className={`flex items-center justify-between gap-4 rounded-[28px] p-4 transition-colors duration-300 sm:p-5 ${activeStation.cardClass}`}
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

            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-2 text-xs font-semibold opacity-80">
                <Radio className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {isPlaying
                    ? showTrack
                      ? `Live now · ${activeStation.name}`
                      : 'Live now'
                    : isLoading
                      ? `Connecting · ${activeStation.name}`
                      : status === 'error'
                        ? 'Stream unavailable'
                        : 'Ready to play'}
                </span>
                {isPlaying && (
                  <span className="ml-0.5 inline-flex h-3 shrink-0 items-end gap-[2px]" aria-hidden="true">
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
                {showTrack && nowPlaying ? nowPlaying.title : activeStation.name}
              </h1>
              <p className="truncate text-sm opacity-80">
                {errorMsg ||
                  (showTrack && nowPlaying?.subtitle
                    ? nowPlaying.subtitle
                    : `${activeStation.tagline} · ${activeStation.location}`)}
              </p>
            </div>
          </div>
        </div>

        {/* Equal-sized 2×2 Station Grid */}
        <div className="grid min-h-0 grid-cols-2 grid-rows-2 gap-3.5 md:gap-4">
          {RADIO_STATIONS.map((station) => {
            const selected = activeStation.id === station.id;
            const stationPlaying = selected && isPlaying;
            const stationLoading = selected && isLoading;

            return (
              <button
                key={station.id}
                type="button"
                onClick={() => onSelectStation(station)}
                className={`m3-spring flex h-full min-h-0 flex-col justify-between rounded-[28px] p-5 text-left transition-transform active:scale-[0.985] ${station.cardClass} ${
                  selected ? 'ring-2 ring-[var(--ink)]/35' : ''
                }`}
              >
                <div className="flex w-full items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-xl font-semibold leading-tight sm:text-2xl">
                      {station.name}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-sm opacity-80">{station.tagline}</p>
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
      </div>
    </div>
  );
}
