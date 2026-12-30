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

// Tight crisp radii right over each window pane so stonework stays razor-sharp
const WINDOW_GLOWS = [
  { left: '66.8%', top: '69.0%', size: '3.6%', delay: '-0.8s', duration: '7.2s' },
  { left: '74.6%', top: '69.0%', size: '3.2%', delay: '-3.1s', duration: '8.0s' },
  { left: '66.8%', top: '76.0%', size: '4.2%', delay: '-1.9s', duration: '6.6s' },
  { left: '69.8%', top: '76.0%', size: '4.6%', delay: '-4.4s', duration: '6.4s' },
  { left: '74.6%', top: '76.0%', size: '3.6%', delay: '-2.6s', duration: '7.6s' },
  { left: '80.7%', top: '76.5%', size: '3.4%', delay: '-5.0s', duration: '8.2s' },
  { left: '86.4%', top: '75.8%', size: '3.2%', delay: '-1.2s', duration: '7.0s' },
];

// Positioned above the bottom 7-day forecast strip so they stay visible across the valley & garden
const FIREFLIES = [
  { left: '16%', top: '70%', size: 6, delay: '-0.5s', duration: '6.2s' },
  { left: '26%', top: '66%', size: 5, delay: '-2.4s', duration: '7.0s' },
  { left: '35%', top: '73%', size: 6, delay: '-4.1s', duration: '5.8s' },
  { left: '44%', top: '64%', size: 5, delay: '-1.6s', duration: '6.8s' },
  { left: '51%', top: '72%', size: 6, delay: '-3.5s', duration: '6.4s' },
  { left: '59%', top: '69%', size: 5, delay: '-5.2s', duration: '7.2s' },
  { left: '89%', top: '68%', size: 5, delay: '-2.8s', duration: '6.0s' },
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
      {/* Subtle drifting cloud wisps confined strictly to the upper sky */}
      {hasSkyWisps && (
        <>
          <div
            className="cottage-anim absolute top-[8%] left-[4%] h-[22%] w-[44%] rounded-full"
            style={{
              background: isNight
                ? 'radial-gradient(closest-side, rgba(118,142,188,0.11), rgba(118,142,188,0))'
                : 'radial-gradient(closest-side, rgba(255,255,255,0.22), rgba(255,255,255,0))',
              animation: 'skyWisp 24s ease-in-out -4s infinite',
            }}
          />
          <div
            className="cottage-anim absolute top-[18%] left-[26%] h-[20%] w-[40%] rounded-full"
            style={{
              background: isNight
                ? 'radial-gradient(closest-side, rgba(108,132,178,0.09), rgba(108,132,178,0))'
                : 'radial-gradient(closest-side, rgba(255,250,240,0.18), rgba(255,250,240,0))',
              animation: 'skyWisp 30s ease-in-out -11s infinite reverse',
            }}
          />
          <div
            className="cottage-anim absolute top-[28%] left-[0%] h-[16%] w-[36%] rounded-full"
            style={{
              background: isNight
                ? 'radial-gradient(closest-side, rgba(120,144,190,0.08), rgba(120,144,190,0))'
                : 'radial-gradient(closest-side, rgba(255,255,255,0.14), rgba(255,255,255,0))',
              animation: 'skyWisp 27s ease-in-out -7s infinite',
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
              'radial-gradient(circle, rgba(235,244,255,0.34) 0%, rgba(190,214,255,0.14) 45%, rgba(190,214,255,0) 72%)',
            animation: 'moonGlow 8.5s ease-in-out -2s infinite',
          }}
        />
      )}

      {/* Low drifting valley mist for dawn & fog */}
      {hasValleyMist && (
        <>
          <div
            className="cottage-anim absolute top-[54%] left-[2%] h-[20%] w-[52%] rounded-full"
            style={{
              background: isNight
                ? 'radial-gradient(closest-side, rgba(124,146,184,0.14), rgba(124,146,184,0))'
                : 'radial-gradient(closest-side, rgba(255,252,246,0.3), rgba(255,252,246,0))',
              animation: 'mistDrift 16s ease-in-out -3s infinite',
            }}
          />
          <div
            className="cottage-anim absolute top-[60%] left-[22%] h-[16%] w-[44%] rounded-full"
            style={{
              background: isNight
                ? 'radial-gradient(closest-side, rgba(116,138,176,0.11), rgba(116,138,176,0))'
                : 'radial-gradient(closest-side, rgba(255,248,238,0.24), rgba(255,248,238,0))',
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
              'linear-gradient(180deg, rgba(220,230,255,0.85) 0%, rgba(196,210,250,0.22) 55%, rgba(196,210,250,0) 80%)',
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
              ? 'radial-gradient(circle, rgba(196,210,232,0.44) 0%, rgba(164,182,212,0.18) 45%, rgba(164,182,212,0) 70%)'
              : 'radial-gradient(circle, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.26) 45%, rgba(255,255,255,0) 70%)',
            animation: `smokeRise ${puff.duration} ease-out ${puff.delay} infinite`,
          }}
        />
      ))}

      {/* Subtle warm hearth breath strictly inside each lit window */}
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
                'radial-gradient(circle, rgba(255,216,128,0.48) 0%, rgba(255,176,72,0.14) 50%, rgba(255,168,64,0) 75%)',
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
