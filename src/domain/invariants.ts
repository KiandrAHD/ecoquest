import type { CityIndicators, IndicatorKey } from "@/domain/types";

/** Indicator range is fixed at [0, 100] and enforced at every domain boundary. */
export const INDICATOR_MIN = 0;
export const INDICATOR_MAX = 100;

export const INDICATOR_KEYS: readonly IndicatorKey[] = [
  "waterQuality",
  "wasteManagement",
  "environmentalAwareness",
  "biodiversity",
  "energyEfficiency",
  "circularEconomy",
];

/** Human-facing Indonesian label for every city indicator. */
export const INDICATOR_LABELS: Record<IndicatorKey, string> = {
  waterQuality: "Kualitas Air",
  wasteManagement: "Pengelolaan Sampah",
  environmentalAwareness: "Kesadaran Lingkungan",
  biodiversity: "Keanekaragaman Hayati",
  energyEfficiency: "Efisiensi Energi",
  circularEconomy: "Ekonomi Sirkular",
};

/** Clamps a single indicator into range and rounds it to an integer. */
export function clampIndicator(value: number): number {
  if (!Number.isFinite(value)) return INDICATOR_MIN;
  return Math.max(INDICATOR_MIN, Math.min(INDICATOR_MAX, Math.round(value)));
}

/** Returns a new, fully valid indicator set. */
export function normalizeIndicators(indicators: CityIndicators): CityIndicators {
  return {
    waterQuality: clampIndicator(indicators.waterQuality),
    wasteManagement: clampIndicator(indicators.wasteManagement),
    environmentalAwareness: clampIndicator(indicators.environmentalAwareness),
    biodiversity: clampIndicator(indicators.biodiversity),
    energyEfficiency: clampIndicator(indicators.energyEfficiency),
    circularEconomy: clampIndicator(indicators.circularEconomy),
  };
}

/** Eco Coins are always a non-negative integer. */
export function clampEcoCoins(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value);
}

/** True when the player can afford `cost`. Never throws on bad input. */
export function canAfford(ecoCoins: number, cost: number): boolean {
  if (!Number.isFinite(ecoCoins) || !Number.isFinite(cost)) return false;
  if (ecoCoins < 0 || cost < 0) return false;
  return ecoCoins >= cost;
}

/** Applies signed deltas to indicators and re-clamps the result. */
export function adjustIndicators(
  base: CityIndicators,
  deltas: Partial<Record<IndicatorKey, number>>,
): CityIndicators {
  const next: CityIndicators = { ...base };
  for (const key of INDICATOR_KEYS) {
    const delta = deltas[key];
    if (typeof delta === "number") next[key] = base[key] + delta;
  }
  return normalizeIndicators(next);
}
