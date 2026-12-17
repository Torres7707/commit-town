/** The size class of a Building, from a small cottage (1) to the landmark (5). */
export type BuildingTier = 1 | 2 | 3 | 4 | 5;

/**
 * The Building Tier of every Contribution Count in one Contribution Calendar,
 * in the same order, or `null` for a Grass Plot (a count of 0). The one place
 * the tier rule lives (ADR-0005).
 *
 * Each day is ranked among the calendar's n days with a count above zero: with
 * `below` of them lower and `equal` of them the same, its midrank percentile is
 * (below + equal / 2) / n and its tier is 1 + floor(5 × percentile), capped at
 * 5. The sum is done in integers so no float rounding moves a day across a tier.
 */
export function buildingTiersOf(counts: readonly number[]): (BuildingTier | null)[] {
  const nonZero = counts.filter((count) => count > 0).sort((a, b) => a - b);
  const n = nonZero.length;

  // Sorted ascending, a count's first index is how many days are below it.
  const tierByCount = new Map<number, BuildingTier>();
  for (let start = 0; start < n; ) {
    let end = start;
    while (end < n && nonZero[end] === nonZero[start]) end++;
    const below = start;
    const equal = end - start;
    tierByCount.set(nonZero[start], toTier(Math.floor((5 * (2 * below + equal)) / (2 * n))));
    start = end;
  }

  return counts.map((count) => tierByCount.get(count) ?? null);
}

/** The tier for 0..4 fifths of the way up, keeping 5 for anything above. */
function toTier(fifths: number): BuildingTier {
  if (fifths <= 0) return 1;
  if (fifths === 1) return 2;
  if (fifths === 2) return 3;
  if (fifths === 3) return 4;
  return 5;
}
