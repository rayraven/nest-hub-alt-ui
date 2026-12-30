interface CottageAmbientEffectsProps {
  active: boolean;
  hasWarmGlow: boolean;
  hasFireflies: boolean;
  hasSkyWisps: boolean;
  hasValleyMist: boolean;
  hasLightning: boolean;
  isNight: boolean;
  moonPos?: { left: string; top: string; size: string } | null;
}

// Negative delays keep smoke billowing continuously from the very first frame
const SMOKE_PUFFS = [
  { delay: '0s', duration: '7.6s', size: '4.8%' },
  { delay: '-1.3s', duration: '7.6s', size: '5.4%' },
  { delay: '-2.6s', duration: '7.6s', size: '5.0%' },
  { delay: '-3.9s', duration: '7.6s', size: '5.8%' },
  { delay: '-5.2s', duration: '7.6s', size: '5.2%' },
  { delay: '-6.5s', duration: '7.6s', size: '6.0%' },
];

// Slow, gentle breathing hearth glow (6.5–8.5s) instead of quick jitter
const WINDOW_GLOWS = [
  { left: '66.8%', top: '69.0%', size: '6.2%', delay: '-0.8s', duration: '7.2s' },
  { left: '74.6%', top: '69.0%', size: '5.6%', delay: '-3.1s', duration: '8.0s' },
  { left: '66.8%', top: '76.0%', size: '7.0%', delay: '-1.9s', duration: '6.6s' },
  { left: '69.8%', top: '76.0%', size: '8.0%', delay: '-4.4s', duration: '6.4s' },
  { left: '74.6%', top: '76.0%', size: '6.2%', delay: '-2.6s', duration: '7.6s' },
  { left: '80.7%', top: '76.5%', size: '5.8%', delay: '-5.0s', duration: '8.2s' },
  { left: '86.4%', top: '75.8%', size: '5.4%', delay: '-1.2s', duration: '7.0s' },
];

// Positioned above the bottom 7-day forecast strip so they stay visible across the valley & garden
const FIREFLIES = [
  { left: '16%', top: '70%', size: 7, delay: '-0.5s', duration: '6.2s' },
  { left: '26%', top: '66%', size: 6, delay: '-2.4s', duration: '7.0s' },
  { left: '35%', top: '73%', size: 7, delay: '-4.1s', duration: '5.8s' },
  { left: '44%', top: '64%', size: 6, delay: '-1.6s', duration: '6.8s' },
  { left: '51%', top: '72%', size: 7, delay: '-3.5s', duration: '6.4s' },
  { left: '59%', top: '69%', size: 6, delay: '-5.2s', duration: '7.2s' },
  { left: '89%', top: '68%', size: 6, delay: '-2.8s', duration: '6.0s' },
];

/**
 * Lightweight transform/opacity-only overlays anchored in the exact 16:9
 * cottage image coordinate space so smoke, window glow, fireflies, moon halo,
 * and drifting clouds stay locked to the artwork on Nest Hub (1024x600) and previews.
 */
export function CottageAmbientEffects({
  active,
  hasWarmGlow,
  hasFireflies,
  hasSkyWisps,
  hasValleyMist,
  hasLightning,
  isNight,
  moonPos,
}: CottageAmbientEffectsProps) {
  if (!active) return null;

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {/* Drifting sky cloud wisps — visible across both day and overcast/cloudy night */}
      {hasSkyWisps && (
        <>
          <div
            className="cottage-anim absolute top-[8%] left-[4%] h-[24%] w-[46%] rounded-full"
            style={{
              background: isNight
                ? 'radial-gradient(closest-side, rgba(208,220,245,0.2), rgba(208,220,245,0))'
                : 'radial-gradient(closest-side, rgba(255,255,255,0.28), rgba(255,255,255,0))',
              animation: 'skyWisp 22s ease-in-out -4s infinite',
            }}
          />
          <div
            className="cottage-anim absolute top-[19%] left-[28%] h-[22%] w-[42%] rounded-full"
            style={{
              background: isNight
                ? 'radial-gradient(closest-side, rgba(196,210,240,0.16), rgba(196,210,240,0))'
                : 'radial-gradient(closest-side, rgba(255,250,240,0.22), rgba(255,250,240,0))',
              animation: 'skyWisp 28s ease-in-out -11s infinite reverse',
            }}
          />
          <div
            className="cottage-anim absolute top-[30%] left-[0%] h-[18%] w-[38%] rounded-full"
            style={{
              background: isNight
                ? 'radial-gradient(closest-side, rgba(214,224,248,0.14), rgba(214,224,248,0))'
                : 'radial-gradient(closest-side, rgba(255,255,255,0.18), rgba(255,255,255,0))',
              animation: 'skyWisp 26s ease-in-out -7s infinite',
            }}
          />
        </>
      )}

      {/* Soft breathing moonlight halo on night scenes with visible moon */}
      {moonPos && (
        <div
          className="cottage-anim absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            left: moonPos.left,
            top: moonPos.top,
            width: moonPos.size,
            background:
              'radial-gradient(circle, rgba(242,246,255,0.42) 0%, rgba(214,228,255,0.16) 45%, rgba(214,228,255,0) 74%)',
            animation: 'moonGlow 8.5s ease-in-out -2s infinite',
          }}
        />
      )}

      {/* Low drifting valley mist for dawn, fog & overcast */}
      {hasValleyMist && (
        <>
          <div
            className="cottage-anim absolute top-[54%] left-[2%] h-[20%] w-[52%] rounded-full"
            style={{
              background: isNight
                ? 'radial-gradient(closest-side, rgba(196,212,235,0.22), rgba(196,212,235,0))'
                : 'radial-gradient(closest-side, rgba(255,252,246,0.34), rgba(255,252,246,0))',
              animation: 'mistDrift 16s ease-in-out -3s infinite',
            }}
          />
          <div
            className="cottage-anim absolute top-[60%] left-[22%] h-[16%] w-[44%] rounded-full"
            style={{
              background: isNight
                ? 'radial-gradient(closest-side, rgba(188,206,230,0.18), rgba(188,206,230,0))'
                : 'radial-gradient(closest-side, rgba(255,248,238,0.28), rgba(255,248,238,0))',
              animation: 'mistDrift 20s ease-in-out -9s infinite reverse',
            }}
          />
        </>
      )}

      {/* Gentle distant lightning flash for storms */}
      {hasLightning && (
        <div
          className="cottage-anim absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(226,232,255,0.9) 0%, rgba(210,220,255,0.25) 55%, rgba(210,220,255,0) 80%)',
            animation: 'lightningFlash 13s linear infinite',
          }}
        />
      )}

      {/* Continuous rising chimney smoke anchored to chimney pot */}
      {SMOKE_PUFFS.map((puff, i) => (
        <span
          key={i}
          className="cottage-anim absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            left: '80.7%',
            top: '45.8%',
            width: puff.size,
            background: isNight
              ? 'radial-gradient(circle, rgba(235,241,252,0.72) 0%, rgba(226,234,246,0.28) 45%, rgba(226,234,246,0) 72%)'
              : 'radial-gradient(circle, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0.3) 45%, rgba(255,255,255,0) 72%)',
            animation: `smokeRise ${puff.duration} ease-out ${puff.delay} infinite`,
          }}
        />
      ))}

      {/* Soft slow warm hearth & doorway lantern glow */}
      {hasWarmGlow &&
        WINDOW_GLOWS.map((glow, i) => (
          <span
            key={i}
            className="cottage-anim absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: glow.left,
              top: glow.top,
              width: glow.size,
              background:
                'radial-gradient(circle, rgba(255,212,120,0.62) 0%, rgba(255,178,78,0.22) 48%, rgba(255,176,78,0) 74%)',
              animation: `windowFlicker ${glow.duration} ease-in-out ${glow.delay} infinite`,
            }}
          />
        ))}

      {/* Gentle golden fireflies visible above the forecast strip on calm dusk/night */}
      {hasFireflies &&
        FIREFLIES.map((fly, i) => (
          <span
            key={i}
            className="cottage-anim absolute rounded-full"
            style={{
              left: fly.left,
              top: fly.top,
              width: fly.size,
              height: fly.size,
              background:
                'radial-gradient(circle, rgba(255,246,188,1) 0%, rgba(255,214,102,0.58) 46%, rgba(255,214,102,0) 100%)',
              animation: `fireflyFloat ${fly.duration} ease-in-out ${fly.delay} infinite`,
            }}
          />
        ))}
    </div>
  );
}
