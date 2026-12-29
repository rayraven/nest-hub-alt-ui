import { useMemo, useState } from 'react';
import {
  INGREDIENTS,
  KITCHEN_TIMERS,
  OVEN_TEMPS,
  VOLUME_TO_ML,
  WEIGHT_TO_G,
  ovenGasMark,
  type VolumeUnit,
  type WeightUnit,
} from '../../data/kitchen';
import { formatTimerCompact } from '../../utils/format';

interface KitchenPageProps {
  onSendToTimer: (label: string, seconds: number) => void;
}

type CalcMode = 'volume' | 'weight' | 'oven';

export function KitchenPage({ onSendToTimer }: KitchenPageProps) {
  const [mode, setMode] = useState<CalcMode>('volume');
  const [rawAmount, setRawAmount] = useState('1.5');
  const [volumeUnit, setVolumeUnit] = useState<VolumeUnit>('cups');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('g');
  const [targetWeight, setTargetWeight] = useState<WeightUnit>('oz');
  const [ingredientId, setIngredientId] = useState('flour');
  const [ovenUnit, setOvenUnit] = useState<'F' | 'C'>('F');
  const [scale, setScale] = useState(1);

  const ingredient = useMemo(
    () => INGREDIENTS.find((item) => item.id === ingredientId) || INGREDIENTS[0],
    [ingredientId]
  );

  const output = useMemo(() => {
    const val = parseFloat(rawAmount);
    if (!Number.isFinite(val)) return { primary: '--', secondary: '' };
    const scaled = val * scale;

    if (mode === 'volume') {
      const ml = scaled * VOLUME_TO_ML[volumeUnit];
      const cups = ml / VOLUME_TO_ML.cups;
      const grams = cups * ingredient.gramsPerCup;
      return {
        primary: `${Math.round(grams)} g`,
        secondary: `${Math.round(ml)} ml · ${(Math.round(grams * 0.035274 * 10) / 10).toFixed(1)} oz`,
      };
    }

    if (mode === 'weight') {
      const grams = scaled * WEIGHT_TO_G[weightUnit];
      const converted = grams / WEIGHT_TO_G[targetWeight];
      const decimals = targetWeight === 'kg' || targetWeight === 'lb' ? 2 : 1;
      return {
        primary: `${converted.toFixed(decimals).replace(/\.0$/, '')} ${targetWeight}`,
        secondary: `${Math.round(grams)} g · ${(grams / 28.3495).toFixed(1)} oz`,
      };
    }

    if (ovenUnit === 'F') {
      const c = Math.round(((val - 32) * 5) / 9);
      return { primary: `${c}°C`, secondary: ovenGasMark(val) };
    }
    const f = Math.round((val * 9) / 5 + 32);
    return { primary: `${f}°F`, secondary: ovenGasMark(f) };
  }, [rawAmount, scale, mode, volumeUnit, weightUnit, targetWeight, ingredient, ovenUnit]);

  const handleModeSwitch = (nextMode: CalcMode) => {
    setMode(nextMode);
    if (nextMode === 'oven' && (parseFloat(rawAmount) || 0) < 50) {
      setRawAmount('350');
    } else if (nextMode === 'volume' && (parseFloat(rawAmount) || 0) > 20) {
      setRawAmount('1.5');
    } else if (nextMode === 'weight' && (parseFloat(rawAmount) || 0) < 5) {
      setRawAmount('250');
    }
  };

  return (
    <div className="flex h-full w-full items-center justify-center p-4 sm:p-6">
      <div className="grid h-full w-full max-w-6xl grid-cols-1 gap-4 md:grid-cols-[1.08fr_0.92fr] md:gap-5">
        {/* Left: Expressive Culinary Converter Card */}
        <div className="flex flex-col justify-between gap-4 rounded-[32px] bg-[#ece3d2] p-5 text-[#231d14] dark:bg-[#2c251d] dark:text-[#f5eadc] sm:p-6">
          {/* Segmented Mode Switch */}
          <div className="flex items-center rounded-full bg-[#e0d5c1] p-1 dark:bg-[#3a3126]">
            {(['volume', 'weight', 'oven'] as CalcMode[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => handleModeSwitch(tab)}
                className={`min-h-[44px] flex-1 rounded-full font-display text-sm font-semibold capitalize transition-all ${
                  mode === tab
                    ? 'bg-[#2c4a42] text-white dark:bg-[#f2b48c] dark:text-[#2e190b]'
                    : 'text-[#554a3a] hover:text-[#1f1a17] dark:text-[#cbbda9]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Inputs */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-3xl bg-[#f9f6f0] px-3 py-2.5 dark:bg-[#1f1a15]">
              <button
                type="button"
                aria-label="Decrease amount"
                onClick={() => {
                  const step = mode === 'volume' ? 0.25 : mode === 'weight' ? 25 : ovenUnit === 'F' ? 25 : 10;
                  const curr = parseFloat(rawAmount) || 0;
                  const next = Math.max(0, Math.round((curr - step) * 100) / 100);
                  setRawAmount(String(next));
                }}
                className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full bg-[#e6dac6] font-display text-2xl font-semibold text-[#231d14] transition-transform active:scale-92 dark:bg-[#3a3126] dark:text-[#f5eadc]"
              >
                −
              </button>
              <input
                type="number"
                inputMode="decimal"
                value={rawAmount}
                onChange={(e) => setRawAmount(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-center font-mono text-3xl font-semibold tabular-nums outline-none"
                aria-label="Amount to convert"
              />
              <button
                type="button"
                aria-label="Increase amount"
                onClick={() => {
                  const step = mode === 'volume' ? 0.25 : mode === 'weight' ? 25 : ovenUnit === 'F' ? 25 : 10;
                  const curr = parseFloat(rawAmount) || 0;
                  const next = Math.round((curr + step) * 100) / 100;
                  setRawAmount(String(next));
                }}
                className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full bg-[#e6dac6] font-display text-2xl font-semibold text-[#231d14] transition-transform active:scale-92 dark:bg-[#3a3126] dark:text-[#f5eadc]"
              >
                +
              </button>
              {mode === 'volume' && (
                <select
                  value={volumeUnit}
                  onChange={(e) => setVolumeUnit(e.target.value as VolumeUnit)}
                  aria-label="Volume unit"
                  className="bg-transparent font-display text-xl font-medium outline-none"
                >
                  <option value="cups">cups</option>
                  <option value="tbsp">tbsp</option>
                  <option value="tsp">tsp</option>
                  <option value="floz">fl oz</option>
                  <option value="ml">ml</option>
                  <option value="liters">L</option>
                </select>
              )}
              {mode === 'weight' && (
                <select
                  value={weightUnit}
                  onChange={(e) => setWeightUnit(e.target.value as WeightUnit)}
                  aria-label="Source weight unit"
                  className="bg-transparent font-display text-xl font-medium outline-none"
                >
                  <option value="g">g</option>
                  <option value="kg">kg</option>
                  <option value="oz">oz</option>
                  <option value="lb">lb</option>
                </select>
              )}
              {mode === 'oven' && (
                <button
                  type="button"
                  onClick={() => setOvenUnit((u) => (u === 'F' ? 'C' : 'F'))}
                  className="min-h-[42px] rounded-full bg-[#e6dac6] px-4 font-display text-lg font-semibold dark:bg-[#3a3126]"
                >
                  °{ovenUnit}
                </button>
              )}
            </div>

            {mode === 'volume' && (
              <select
                value={ingredientId}
                onChange={(e) => setIngredientId(e.target.value)}
                aria-label="Ingredient density"
                className="h-[52px] w-full rounded-2xl bg-[#f5efe4] px-4 text-base font-medium outline-none dark:bg-[#382f25]"
              >
                {INGREDIENTS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.gramsPerCup} g / cup)
                  </option>
                ))}
              </select>
            )}

            {mode === 'weight' && (
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#f5efe4] px-4 py-2 dark:bg-[#382f25]">
                <span className="text-sm font-medium opacity-75">Convert to</span>
                <div className="flex gap-1">
                  {(['g', 'oz', 'kg', 'lb'] as WeightUnit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setTargetWeight(u)}
                      className={`min-h-[38px] rounded-full px-3.5 text-sm font-semibold ${
                        targetWeight === u
                          ? 'bg-[#2c4a42] text-white dark:bg-[#f2b48c] dark:text-[#2e190b]'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bold Honey-Amber Result Banner */}
          <div className="flex flex-col items-center justify-center rounded-full bg-[#e3aa4a] px-6 py-4 text-[#2b1d03] dark:bg-[#b57c2c] dark:text-[#fff7e8]">
            <span className="font-mono text-4xl font-semibold tabular-nums md:text-5xl">
              {output.primary}
            </span>
            {output.secondary && (
              <span className="mt-0.5 text-xs font-medium opacity-80">{output.secondary}</span>
            )}
          </div>

          {/* Recipe Scale Multipliers */}
          {mode !== 'oven' && (
            <div className="grid grid-cols-4 gap-2">
              {[0.5, 1, 1.5, 2].map((mult) => (
                <button
                  key={mult}
                  type="button"
                  onClick={() => setScale(mult)}
                  className={`min-h-[48px] rounded-full font-display text-base font-semibold transition-all active:scale-95 ${
                    scale === mult
                      ? 'bg-[#bed3c4] text-[#173628] dark:bg-[#324f3e] dark:text-[#d5f0de]'
                      : 'bg-[#f8f4ed] text-[#4c4234] dark:bg-[#3a3126] dark:text-[#e6d8c3]'
                  }`}
                >
                  {mult}×
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Oven & Safe Meat Temps + Send to Timer */}
        <div className="grid grid-rows-[1.25fr_auto] gap-4">
          <div className="flex flex-col justify-between rounded-[32px] bg-[#ebe5d8] p-5 text-[#231d14] dark:bg-[#27221d] dark:text-[#f5eadc] sm:p-6">
            <h2 className="font-display text-2xl font-semibold">Baking & Oven Temps</h2>
            <div className="mt-3 space-y-2.5">
              <div className="relative overflow-hidden rounded-full bg-[#f4d4c6] px-4 py-2.5 text-sm font-semibold text-[#4e2112] dark:bg-[#492a20] dark:text-[#fcd4c2]">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-[#ec8d63]/75 dark:bg-[#9c4c2e]/70"
                  style={{ width: '74%' }}
                />
                <span className="relative z-10 tabular-nums">350°F = 177°C · Gas 4</span>
              </div>

              {OVEN_TEMPS.map((item) => (
                <div
                  key={item.label}
                  className="relative flex items-center justify-between overflow-hidden rounded-full bg-black/5 px-4 py-2.5 text-sm font-semibold dark:bg-white/10"
                >
                  <div
                    className="absolute inset-y-0 left-0 rounded-full opacity-90"
                    style={{
                      width: `${item.pct}%`,
                      backgroundColor: item.lightBg,
                    }}
                  />
                  <span className="relative z-10" style={{ color: item.lightInk }}>
                    {item.label}
                  </span>
                  <span
                    className="relative z-10 rounded-full bg-white/55 px-2 py-0.5 font-mono text-xs tabular-nums text-[#231d14] backdrop-blur-xs"
                  >
                    {item.f}°F · {item.c}°C
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[32px] bg-[#dbe1d8] p-5 text-[#1f291e] dark:bg-[#232c24] dark:text-[#e1eee1]">
            <h2 className="mb-3 font-display text-xl font-semibold">Send to Timer</h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4">
              {KITCHEN_TIMERS.map((kt) => (
                <button
                  key={kt.label}
                  type="button"
                  onClick={() => onSendToTimer(kt.label, kt.seconds)}
                  className={`m3-spring flex min-h-[70px] flex-col items-center justify-center rounded-3xl px-2 py-2.5 text-center transition-transform active:scale-95 ${kt.toneLight} ${kt.toneDark}`}
                >
                  <span className="text-xs font-semibold">{kt.label}</span>
                  <span className="mt-0.5 font-mono text-sm font-semibold tabular-nums">
                    {formatTimerCompact(kt.seconds)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
