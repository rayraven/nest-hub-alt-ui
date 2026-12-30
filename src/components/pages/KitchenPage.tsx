import { useMemo, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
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

const VOLUME_UNITS: { id: VolumeUnit; label: string }[] = [
  { id: 'cups', label: 'cups' },
  { id: 'tbsp', label: 'tbsp' },
  { id: 'tsp', label: 'tsp' },
  { id: 'floz', label: 'fl oz' },
  { id: 'ml', label: 'ml' },
  { id: 'liters', label: 'L' },
];

const WEIGHT_UNITS: WeightUnit[] = ['g', 'oz', 'kg', 'lb'];

export function KitchenPage({ onSendToTimer }: KitchenPageProps) {
  const [mode, setMode] = useState<CalcMode>('volume');
  const [rawAmount, setRawAmount] = useState('1.5');
  const [volumeUnit, setVolumeUnit] = useState<VolumeUnit>('cups');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('g');
  const [targetWeight, setTargetWeight] = useState<WeightUnit>('oz');
  const [ingredientId, setIngredientId] = useState('flour');
  const [ingredientPickerOpen, setIngredientPickerOpen] = useState(false);
  const [ovenUnit, setOvenUnit] = useState<'F' | 'C'>('C');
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
    if (nextMode === 'oven') {
      const curr = parseFloat(rawAmount) || 0;
      if (curr < 50) setRawAmount(ovenUnit === 'C' ? '180' : '350');
    } else if (nextMode === 'volume' && (parseFloat(rawAmount) || 0) > 20) {
      setRawAmount('1.5');
    } else if (nextMode === 'weight' && (parseFloat(rawAmount) || 0) < 5) {
      setRawAmount('250');
    }
  };

  const stepAmount = (dir: -1 | 1) => {
    const step =
      mode === 'volume'
        ? volumeUnit === 'ml'
          ? 25
          : volumeUnit === 'liters'
            ? 0.25
            : 0.25
        : mode === 'weight'
          ? weightUnit === 'kg' || weightUnit === 'lb'
            ? 0.25
            : 25
          : ovenUnit === 'F'
            ? 25
            : 10;
    const curr = parseFloat(rawAmount) || 0;
    const next = Math.max(0, Math.round((curr + dir * step) * 100) / 100);
    setRawAmount(String(next));
  };

  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden p-3 sm:p-3.5">
      <div className="grid h-full min-h-0 w-full max-w-6xl grid-cols-1 gap-3 md:grid-cols-[1.06fr_0.94fr] md:gap-3.5">
        {/* LEFT: Touch-Friendly Culinary Converter Card */}
        <div className="flex min-h-0 flex-col justify-between gap-2 rounded-[28px] bg-[#ece3d2] p-3.5 text-[#231d14] dark:bg-[#2c251d] dark:text-[#f5eadc] sm:p-4">
          {/* Segmented Mode Switch */}
          <div className="flex items-center rounded-full bg-[#e0d5c1] p-1 dark:bg-[#3a3126]">
            {(['volume', 'weight', 'oven'] as CalcMode[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => handleModeSwitch(tab)}
                className={`min-h-[40px] flex-1 rounded-full font-display text-sm font-semibold capitalize transition-all ${
                  mode === tab
                    ? 'bg-[#2c4a42] text-white dark:bg-[#f2b48c] dark:text-[#2e190b]'
                    : 'text-[#554a3a] hover:text-[#1f1a17] dark:text-[#cbbda9]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Spacious Stepper Amount Row */}
          <div className="flex items-center gap-2 rounded-[26px] bg-[#f9f6f0] px-2.5 py-2 dark:bg-[#1f1a15]">
            <button
              type="button"
              aria-label="Decrease amount"
              onClick={() => stepAmount(-1)}
              className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-[#e6dac6] font-display text-2xl font-semibold text-[#231d14] transition-transform active:scale-92 dark:bg-[#3a3126] dark:text-[#f5eadc]"
            >
              −
            </button>
            <div className="flex min-w-0 flex-1 items-baseline justify-center gap-1.5">
              <span className="truncate font-mono text-3xl font-semibold tabular-nums sm:text-4xl">
                {rawAmount}
              </span>
              <span className="font-display text-base font-medium opacity-75">
                {mode === 'volume' ? (volumeUnit === 'floz' ? 'fl oz' : volumeUnit) : mode === 'weight' ? weightUnit : `°${ovenUnit}`}
              </span>
            </div>
            {mode === 'oven' && (
              <button
                type="button"
                onClick={() => {
                  const val = parseFloat(rawAmount) || 0;
                  if (ovenUnit === 'F') {
                    setOvenUnit('C');
                    setRawAmount(String(Math.round(((val - 32) * 5) / 9 / 5) * 5));
                  } else {
                    setOvenUnit('F');
                    setRawAmount(String(Math.round(((val * 9) / 5 + 32) / 5) * 5));
                  }
                }}
                className="flex h-[42px] shrink-0 items-center justify-center rounded-full bg-[#e6dac6] px-3 font-display text-sm font-semibold dark:bg-[#3a3126]"
              >
                °{ovenUnit === 'F' ? 'C' : 'F'}
              </button>
            )}
            <button
              type="button"
              aria-label="Increase amount"
              onClick={() => stepAmount(1)}
              className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-[#e6dac6] font-display text-2xl font-semibold text-[#231d14] transition-transform active:scale-92 dark:bg-[#3a3126] dark:text-[#f5eadc]"
            >
              +
            </button>
          </div>

          {/* Mode-Specific Touch Controls (no native <select> popups!) */}
          {mode === 'volume' && (
            <div className="space-y-2">
              <div className="grid grid-cols-6 gap-1.5">
                {VOLUME_UNITS.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setVolumeUnit(u.id)}
                    className={`min-h-[38px] rounded-full font-display text-xs font-semibold transition-colors sm:text-sm ${
                      volumeUnit === u.id
                        ? 'bg-[#2c4a42] text-white dark:bg-[#f2b48c] dark:text-[#2e190b]'
                        : 'bg-[#f5efe4] text-[#4c4234] dark:bg-[#382f25] dark:text-[#ded1bd]'
                    }`}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setIngredientPickerOpen(true)}
                className="flex h-[46px] w-full items-center justify-between rounded-2xl bg-[#f5efe4] px-4 text-left text-sm font-semibold transition-colors hover:bg-[#fcf9f3] dark:bg-[#382f25] dark:hover:bg-[#443a2e]"
              >
                <span className="truncate">
                  {ingredient.name}{' '}
                  <span className="font-normal opacity-70">({ingredient.gramsPerCup} g/cup)</span>
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 opacity-70" />
              </button>
            </div>
          )}

          {mode === 'weight' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#f5efe4] px-3.5 py-1.5 dark:bg-[#382f25]">
                <span className="text-xs font-semibold opacity-75">From</span>
                <div className="flex gap-1">
                  {WEIGHT_UNITS.map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setWeightUnit(u)}
                      className={`min-h-[36px] min-w-[44px] rounded-full px-3 text-sm font-semibold ${
                        weightUnit === u
                          ? 'bg-[#2c4a42] text-white dark:bg-[#f2b48c] dark:text-[#2e190b]'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#f5efe4] px-3.5 py-1.5 dark:bg-[#382f25]">
                <span className="text-xs font-semibold opacity-75">To</span>
                <div className="flex gap-1">
                  {WEIGHT_UNITS.map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setTargetWeight(u)}
                      className={`min-h-[36px] min-w-[44px] rounded-full px-3 text-sm font-semibold ${
                        targetWeight === u
                          ? 'bg-[#2c4a42] text-white dark:bg-[#f2b48c] dark:text-[#2e190b]'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {mode === 'oven' && (
            <div className="grid grid-cols-4 gap-1.5">
              {(ovenUnit === 'C' ? [160, 180, 200, 220] : [325, 350, 400, 425]).map((temp) => (
                <button
                  key={temp}
                  type="button"
                  onClick={() => setRawAmount(String(temp))}
                  className={`min-h-[44px] rounded-full font-mono text-sm font-semibold tabular-nums transition-colors ${
                    Number(rawAmount) === temp
                      ? 'bg-[#2c4a42] text-white dark:bg-[#f2b48c] dark:text-[#2e190b]'
                      : 'bg-[#f5efe4] text-[#4c4234] dark:bg-[#382f25] dark:text-[#ded1bd]'
                  }`}
                >
                  {temp}°{ovenUnit}
                </button>
              ))}
            </div>
          )}

          {/* Bold Honey-Amber Result Banner */}
          <div className="flex flex-col items-center justify-center rounded-full bg-[#e3aa4a] px-5 py-2.5 text-[#2b1d03] dark:bg-[#b57c2c] dark:text-[#fff7e8]">
            <span className="font-mono text-3xl font-semibold tabular-nums leading-none md:text-4xl">
              {output.primary}
            </span>
            {output.secondary && (
              <span className="mt-1 text-xs font-semibold opacity-85">{output.secondary}</span>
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
                  className={`min-h-[44px] rounded-full font-display text-sm font-semibold transition-all active:scale-95 sm:text-base ${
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

        {/* RIGHT: Baking & Oven Temps + Roomy 2×2 Send to Timer */}
        <div className="grid min-h-0 grid-rows-[1.2fr_0.8fr] gap-3 md:gap-3.5">
          <div className="flex min-h-0 flex-col justify-between rounded-[28px] bg-[#ebe5d8] p-3.5 text-[#231d14] dark:bg-[#27221d] dark:text-[#f5eadc] sm:p-4">
            <h2 className="font-display text-lg font-semibold sm:text-xl">
              Baking &amp; Oven Temps
            </h2>
            <div className="mt-2 flex flex-1 flex-col justify-center gap-1.5">
              {OVEN_TEMPS.map((item) => (
                <div
                  key={item.label}
                  className="relative flex min-h-[36px] items-center justify-between gap-2 overflow-hidden rounded-full bg-black/5 px-3.5 py-1.5 text-sm font-semibold dark:bg-white/10"
                >
                  <div
                    className={`absolute inset-y-0 left-0 rounded-full ${item.barClass}`}
                    style={{ width: `${item.pct}%` }}
                  />
                  <span className={`relative z-10 truncate ${item.inkClass}`}>
                    {item.label}
                  </span>
                  <span className="relative z-10 shrink-0 rounded-full bg-white/75 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#231d14] dark:bg-black/45 dark:text-[#f5eadc]">
                    {item.c}°C · {item.f}°F
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex min-h-0 flex-col justify-between rounded-[28px] bg-[#dbe1d8] p-3.5 text-[#1f291e] dark:bg-[#232c24] dark:text-[#e1eee1] sm:p-4">
            <h2 className="mb-1.5 font-display text-base font-semibold sm:text-lg">
              Send to Timer
            </h2>
            <div className="grid flex-1 grid-cols-2 gap-2">
              {KITCHEN_TIMERS.map((kt) => (
                <button
                  key={kt.label}
                  type="button"
                  onClick={() => onSendToTimer(kt.label, kt.seconds)}
                  className={`m3-spring flex items-center justify-between rounded-[22px] px-4 py-2.5 transition-transform active:scale-95 ${kt.toneLight} ${kt.toneDark}`}
                >
                  <span className="truncate font-display text-sm font-semibold">{kt.label}</span>
                  <span className="shrink-0 font-mono text-sm font-semibold tabular-nums">
                    {formatTimerCompact(kt.seconds)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Touch-Friendly Ingredient Picker Modal */}
      {ingredientPickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setIngredientPickerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Choose ingredient"
        >
          <div
            className="w-full max-w-lg space-y-3 rounded-[30px] bg-[var(--surface-1)] p-5 text-[var(--ink)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Choose Ingredient</h3>
              <button
                type="button"
                onClick={() => setIngredientPickerOpen(false)}
                aria-label="Close ingredient picker"
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[var(--surface-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid max-h-[340px] grid-cols-2 gap-2 overflow-y-auto pr-1">
              {INGREDIENTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setIngredientId(item.id);
                    setIngredientPickerOpen(false);
                  }}
                  className={`flex min-h-[48px] flex-col items-start justify-center rounded-2xl px-3.5 py-2 text-left transition-colors ${
                    item.id === ingredientId
                      ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                      : 'bg-[var(--surface-2)] text-[var(--ink)] hover:bg-[var(--surface-3)]'
                  }`}
                >
                  <span className="truncate font-display text-sm font-semibold">{item.name}</span>
                  <span className="font-mono text-xs opacity-75">{item.gramsPerCup} g / cup</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
