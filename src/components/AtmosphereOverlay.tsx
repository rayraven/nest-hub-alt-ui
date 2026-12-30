import type { AtmosphereKind } from '../types/hub';

const RAIN_DROPS = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 6.3 + (i % 3) * 1.9) % 100}%`,
  delay: `-${((i * 0.31) % 2.4).toFixed(2)}s`,
  duration: `${1.05 + (i % 4) * 0.2}s`,
  height: `${18 + (i % 3) * 10}px`,
}));

const SNOW_FLAKES = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 6.2 + (i % 5) * 1.5) % 100}%`,
  delay: `-${((i * 0.55) % 5).toFixed(2)}s`,
  duration: `${5.5 + (i % 4) * 1.2}s`,
  size: `${3 + (i % 3) * 2}px`,
}));

const NIGHT_STARS = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 6.1 + 3) % 96}%`,
  top: `${(i * 7.7 + 4) % 56}%`,
  delay: `-${((i * 0.65) % 4).toFixed(2)}s`,
  size: `${2 + (i % 2) * 1.5}px`,
}));

export function AtmosphereOverlay({
  kind,
  active = true,
  particlesOnly = false,
}: {
  kind: AtmosphereKind;
  active?: boolean;
  particlesOnly?: boolean;
}) {
  // Don't run GPU animations for off-screen carousel pages
  if (!active) return null;

  if (kind === 'rain' || kind === 'storm') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {!particlesOnly && (
          <>
            <div
              className="weather-anim absolute -top-24 -left-16 h-72 w-[420px] rounded-full"
              style={{
                background: 'radial-gradient(closest-side, rgba(255,255,255,0.14), rgba(255,255,255,0))',
                animation: 'cloudFloat 14s ease-in-out infinite',
              }}
            />
            <div
              className="weather-anim absolute top-0 right-[-70px] h-64 w-96 rounded-full"
              style={{
                background: 'radial-gradient(closest-side, rgba(153,246,228,0.13), rgba(153,246,228,0))',
                animation: 'cloudFloat 18s ease-in-out infinite reverse',
              }}
            />
          </>
        )}
        {RAIN_DROPS.map((drop, i) => (
          <span
            key={i}
            className="weather-anim absolute top-0 w-[1.5px] rounded-full bg-sky-100/60"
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
          className="weather-anim absolute -top-28 right-6 h-80 w-80 rounded-full"
          style={{
            background: 'radial-gradient(closest-side, rgba(254,243,199,0.28), rgba(254,243,199,0))',
            animation: 'cloudFloat 16s ease-in-out infinite',
          }}
        />
      </div>
    );
  }
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="weather-anim absolute -top-16 left-4 h-64 w-96 rounded-full"
        style={{
          background: 'radial-gradient(closest-side, rgba(255,255,255,0.18), rgba(255,255,255,0))',
          animation: 'cloudFloat 15s ease-in-out infinite',
        }}
      />
      <div
        className="weather-anim absolute top-6 right-8 h-60 w-80 rounded-full"
        style={{
          background: 'radial-gradient(closest-side, rgba(255,255,255,0.14), rgba(255,255,255,0))',
          animation: 'cloudFloat 19s ease-in-out infinite reverse',
        }}
      />
    </div>
  );
}
