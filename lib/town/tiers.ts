/** The size class of a Building, from a small cottage (1) to the landmark (5). */
export type BuildingTier = 1 | 2 | 3 | 4 | 5;

/**
 * The Building Tier table, the one place the thresholds live (spec #1).
 * Read top-down: the first row whose `min` the Contribution Count reaches wins.
 * Counts below the last row's `min` (that is, 0) give a Grass Plot.
 */
export const BUILDING_TIER_THRESHOLDS: ReadonlyArray<{
  readonly min: number;
  readonly tier: BuildingTier;
}> = [
  { min: 20, tier: 5 },
  { min: 10, tier: 4 },
  { min: 6, tier: 3 },
  { min: 3, tier: 2 },
  { min: 1, tier: 1 },
];

/** The Building Tier for a Contribution Count, or `null` for a Grass Plot. */
export function buildingTierFor(count: number): BuildingTier | null {
  return BUILDING_TIER_THRESHOLDS.find((row) => count >= row.min)?.tier ?? null;
}
