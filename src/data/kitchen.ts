export interface IngredientDensity {
  id: string;
  name: string;
  gramsPerCup: number;
}

export const INGREDIENTS: IngredientDensity[] = [
  { id: 'flour', name: 'All-Purpose Flour', gramsPerCup: 120 },
  { id: 'bread-flour', name: 'Bread Flour', gramsPerCup: 127 },
  { id: 'sugar', name: 'Granulated Sugar', gramsPerCup: 200 },
  { id: 'brown-sugar', name: 'Brown Sugar (packed)', gramsPerCup: 213 },
  { id: 'vegan-butter', name: 'Vegan Butter', gramsPerCup: 227 },
  { id: 'oat-milk', name: 'Oat / Soy Milk', gramsPerCup: 244 },
  { id: 'water', name: 'Water', gramsPerCup: 237 },
  { id: 'maple-syrup', name: 'Maple Syrup / Agave', gramsPerCup: 315 },
  { id: 'oil', name: 'Olive / Vegetable Oil', gramsPerCup: 218 },
  { id: 'oats', name: 'Rolled Oats', gramsPerCup: 90 },
  { id: 'rice', name: 'Uncooked Rice', gramsPerCup: 185 },
  { id: 'cocoa', name: 'Cocoa Powder', gramsPerCup: 85 },
];

export type VolumeUnit = 'cups' | 'tbsp' | 'tsp' | 'ml' | 'floz' | 'liters';
export type WeightUnit = 'g' | 'kg' | 'oz' | 'lb';

export const VOLUME_TO_ML: Record<VolumeUnit, number> = {
  cups: 236.588,
  tbsp: 14.787,
  tsp: 4.929,
  ml: 1,
  floz: 29.574,
  liters: 1000,
};

export const WEIGHT_TO_G: Record<WeightUnit, number> = {
  g: 1,
  kg: 1000,
  oz: 28.3495,
  lb: 453.592,
};

export const OVEN_TEMPS = [
  {
    label: 'Frozen Croissants',
    f: 350,
    c: 177,
    gas: 'Gas 4',
    pct: 68,
    barClass: 'bg-[#f6d978] dark:bg-[#6e561c]',
    inkClass: 'text-[#3d2f06] dark:text-[#fcebb0]',
  },
  {
    label: 'Crispy Hash Browns',
    f: 400,
    c: 205,
    gas: 'Gas 6',
    pct: 84,
    barClass: 'bg-[#f5b899] dark:bg-[#6e3824]',
    inkClass: 'text-[#4d2010] dark:text-[#fdd7c4]',
  },
  {
    label: 'Frozen Pizza',
    f: 425,
    c: 220,
    gas: 'Gas 7',
    pct: 94,
    barClass: 'bg-[#ec9c7b] dark:bg-[#763622]',
    inkClass: 'text-[#4c1e10] dark:text-[#ffd6c7]',
  },
  {
    label: 'Roasted Veggies',
    f: 425,
    c: 220,
    gas: 'Gas 7',
    pct: 94,
    barClass: 'bg-[#c9ded2] dark:bg-[#2a4a3b]',
    inkClass: 'text-[#173628] dark:text-[#ccebd9]',
  },
];

export const KITCHEN_TIMERS = [
  { label: 'Croissants', seconds: 1200, toneLight: 'bg-[#f8e296] text-[#453506]', toneDark: 'dark:bg-[#4b3e19] dark:text-[#f8e7a6]' },
  { label: 'Pizza', seconds: 960, toneLight: 'bg-[#f3c3aa] text-[#4c2010]', toneDark: 'dark:bg-[#4d2c20] dark:text-[#fbd2bd]' },
  { label: 'Hash Browns', seconds: 900, toneLight: 'bg-[#c9ded2] text-[#173628]', toneDark: 'dark:bg-[#233a30] dark:text-[#c7e6d6]' },
  { label: 'Tea Steep', seconds: 240, toneLight: 'bg-[#d8d9f4] text-[#242652]', toneDark: 'dark:bg-[#2c2e4c] dark:text-[#dadaf9]' },
];

export function ovenGasMark(f: number): string {
  if (f < 260) return 'Slow oven';
  if (f < 290) return 'Gas 1';
  if (f < 315) return 'Gas 2';
  if (f < 340) return 'Gas 3';
  if (f < 365) return 'Gas 4';
  if (f < 390) return 'Gas 5';
  if (f < 415) return 'Gas 6';
  if (f < 440) return 'Gas 7';
  if (f < 465) return 'Gas 8';
  return 'Gas 9+';
}
