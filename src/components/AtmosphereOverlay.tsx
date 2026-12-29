import type { AtmosphereKind } from '../types/hub';

const RAIN_DROPS = Array.from({ length: 24 }, (_, i) => ({
  left: `${(i * 4.3 + (i % 3) * 1.7) % 100}%`,
  delay: `${(i * 0.27) % 2.4}s`,
  duration: `${1.05 + (i % 4) * 0.18}s`,
  height: `${18 + (i % 3) * 10}px`,
}));

const SNOW_FLAKES = Array.from({ length: 26 }, (_, i) => ({
  left: `${(i * 3.9 + (i % 5) * 1.3) % 100}%`,
  delay: `${(i * 0.45) % 5}s`,
  duration: `${5.5 + (i % 4) * 1.2}s`,
  size: `${3 + (i % 3) * 2}px`,
}));

const NIGHT_STARS = Array.from({ length: 22 }, (_, i) => ({
  left: `${(i * 4.7 + 3) % 96}%`,
  top: `${(i * 7.3 + 4) % 56}%`,
  delay: `${(i * 0.6) % 4}s`,
  size: `${2 + (i % 2) * 1.5}px`,
}));

export function AtmosphereOverlay({ kind }: { kind: AtmosphereKind }) {
  if (kind === 'rain' || kind === 'storm') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="weather-anim absolute -top-20 -left-16 h-64 w-96 rounded-full bg-white/10 blur-3xl"
          style={{ animation: 'cloudFloat 14s ease-in-out infinite' }}
        />
        <div
          className="weather-anim absolute top-4 right-[-60px] h-56 w-80 rounded-full bg-teal-200/10 blur-3xl"
          style={{ animation: 'cloudFloat 18s ease-in-out infinite reverse' }}
        />
        {RAIN_DROPS.map((drop, i) => (
          <span
            key={i}
            className="weather-anim absolute top-0 w-[1.5px] rounded-full bg-sky-100/55"
            style={{
              left: drop.left,
              height: drop.height,
              animation: `rainFall ${drop.duration} linear ${drop.delay} infinite`,
            }}
          />
        ))}
      </div>
    );
  }
  if (kind === 'snow') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {SNOW_FLAKES.map((flake, i) => (
          <span
            key={i}
            className="weather-anim absolute top-0 rounded-full bg-white/80"
            style={{
              left: flake.left,
              width: flake.size,
              height: flake.size,
              animation: `snowDrift ${flake.duration} linear ${flake.delay} infinite`,
            }}
          />
        ))}
      </div>
    );
  }
  if (kind === 'clear-night') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {NIGHT_STARS.map((star, i) => (
          <span
            key={i}
            className="weather-anim absolute rounded-full bg-white"
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              animation: `starTwinkle 3.8s ease-in-out ${star.delay} infinite`,
            }}
          />
        ))}
      </div>
    );
  }
  if (kind === 'clear-day' || kind === 'sunset') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="weather-anim absolute -top-24 right-10 h-72 w-72 rounded-full bg-amber-100/25 blur-3xl"
          style={{ animation: 'cloudFloat 16s ease-in-out infinite' }}
        />
      </div>
    );
  }
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="weather-anim absolute -top-12 left-8 h-52 w-80 rounded-full bg-white/15 blur-3xl"
        style={{ animation: 'cloudFloat 15s ease-in-out infinite' }}
      />
      <div
        className="weather-anim absolute top-10 right-12 h-48 w-72 rounded-full bg-white/12 blur-3xl"
        style={{ animation: 'cloudFloat 19s ease-in-out infinite reverse' }}
      />
    </div>
  );
}
