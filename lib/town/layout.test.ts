import { describe, expect, test } from "vitest";
import { layoutTown } from ".";
import { calendarFrom } from "./test-calendars";

// 2025-12-17 is a Wednesday, so a calendar starting there has a partial
// first week (Wednesday..Saturday), like the ones GitHub returns.
const START_WEDNESDAY = "2025-12-17";

describe("layoutTown", () => {
  test("places exactly one Plot per Contribution Day", () => {
    const calendar = calendarFrom(START_WEDNESDAY, Array(365).fill(1));
    const layout = layoutTown(calendar);

    expect(layout.plots).toHaveLength(365);
    expect(new Set(layout.plots.map((p) => p.date)).size).toBe(365);
    expect(layout.plots.map((p) => p.date)).toEqual(
      calendar.days.map((d) => d.date),
    );
  });

  test("puts weeks in columns and weekdays (Sunday first) in rows, partial first week included", () => {
    const layout = layoutTown(calendarFrom(START_WEDNESDAY, Array(12).fill(0)));
    const at = (date: string) => layout.plots.find((p) => p.date === date);

    // First (partial) week: Wed 17 .. Sat 20 December 2025.
    expect(at("2025-12-17")).toMatchObject({ week: 0, weekday: 3 });
    expect(at("2025-12-20")).toMatchObject({ week: 0, weekday: 6 });
    // Sunday 21 starts the next column.
    expect(at("2025-12-21")).toMatchObject({ week: 1, weekday: 0 });
    expect(at("2025-12-28")).toMatchObject({ week: 2, weekday: 0 });
  });

  test("lays Plots out in date order: later days are further right, or lower in the same week", () => {
    const layout = layoutTown(calendarFrom(START_WEDNESDAY, Array(60).fill(2)));
    expect(layout.plots).toHaveLength(60);

    for (let i = 1; i < layout.plots.length; i++) {
      const prev = layout.plots[i - 1];
      const next = layout.plots[i];
      if (next.week === prev.week) {
        expect(next.y).toBeGreaterThan(prev.y);
        expect(next.x).toBe(prev.x);
      } else {
        expect(next.week).toBe(prev.week + 1);
        expect(next.x).toBeGreaterThan(prev.x);
      }
    }
  });
});

describe("layoutTown: what stands on each Plot", () => {
  // ADR-0005: a day's Building Tier comes from where its Contribution Count
  // sits among the same calendar's non-zero days. With n such days, `below`
  // of them lower and `equal` of them the same, the tier is
  // min(5, 1 + floor(5 × (2 × below + equal) / (2 × n))).

  /** The Building Tier of every Plot, in date order, or `null` for a Grass Plot. */
  const tiersOf = (counts: readonly number[]) =>
    layoutTown(calendarFrom(START_WEDNESDAY, counts)).plots.map((plot) =>
      plot.content.kind === "building" ? plot.content.tier : null,
    );

  test("a Plot is a Grass Plot exactly when its Contribution Count is 0", () => {
    const counts = [0, 3, 0, 0, 1, 25, 0, 7];
    const layout = layoutTown(calendarFrom(START_WEDNESDAY, counts));

    expect(layout.plots.map((p) => p.content.kind)).toEqual(
      counts.map((c) => (c === 0 ? "grass" : "building")),
    );
  });

  test("ranks each day among the calendar's non-zero days: 1, 1, 1, 2, 5 give tiers 2, 2, 2, 4, 5", () => {
    // n = 5. Count 1: below 0, equal 3 → floor(15 / 10) = 1 → tier 2.
    // Count 2: below 3, equal 1 → floor(35 / 10) = 3 → tier 4.
    // Count 5: below 4, equal 1 → floor(45 / 10) = 4 → tier 5.
    expect(tiersOf([1, 1, 1, 2, 5])).toEqual([2, 2, 2, 4, 5]);
    // Grass Plots don't count towards n, wherever they fall.
    expect(tiersOf([0, 5, 1, 0, 1, 2, 0, 1])).toEqual([null, 5, 2, null, 2, 4, null, 2]);
  });

  test("five days of 1 to 5 contributions get one of each tier", () => {
    expect(tiersOf([3, 1, 5, 2, 4])).toEqual([3, 1, 5, 2, 4]);
  });

  test("within one calendar a busier day never gets a lower tier, and equal counts share a tier", () => {
    const counts = Array.from({ length: 365 }, (_, i) => (i * 37 + (i >> 3) * 11) % 23);
    const layout = layoutTown(calendarFrom(START_WEDNESDAY, counts));
    const buildings = layout.plots.flatMap((plot) =>
      plot.content.kind === "building" ? [{ count: plot.count, tier: plot.content.tier }] : [],
    );
    expect(new Set(buildings.map((b) => b.tier)).size).toBe(5);

    for (const a of buildings) {
      for (const b of buildings) {
        if (a.count > b.count) expect(a.tier).toBeGreaterThanOrEqual(b.tier);
        if (a.count === b.count) expect(a.tier).toBe(b.tier);
      }
    }
  });

  test.each([1, 30])("a flat calendar where every non-zero day has %i contributions is all tier 3", (count) => {
    const counts = Array.from({ length: 60 }, (_, i) => (i % 3 === 0 ? 0 : count));
    const tiers = tiersOf(counts).filter((tier) => tier !== null);

    expect(tiers).toHaveLength(40);
    expect(new Set(tiers)).toEqual(new Set([3]));
  });

  test.each([1, 1000])("a calendar whose only non-zero day has %i contributions gives that Building tier 3", (count) => {
    const counts = Array(30).fill(0);
    counts[17] = count;
    expect(tiersOf(counts)[17]).toBe(3);
  });

  test("an all-zero calendar gives an all-grass Town", () => {
    const layout = layoutTown(calendarFrom(START_WEDNESDAY, Array(365).fill(0)));

    expect(layout.plots).toHaveLength(365);
    expect(layout.plots.every((p) => p.content.kind === "grass")).toBe(true);
  });

  test("a year of mostly 1–2 contributions a day still builds above tier 1", () => {
    // 250 non-zero days (120 × 1, 100 × 2, 20 × 3, 10 × 4) and 115 days off.
    const nonZero = [...Array(10).fill(4), ...Array(20).fill(3), ...Array(100).fill(2), ...Array(120).fill(1)];
    const counts = Array.from({ length: 365 }, (_, i) => (i % 7 === 0 || i % 5 === 0 ? 0 : (nonZero.pop() ?? 0)));
    expect(nonZero).toHaveLength(0);
    const tierByCount = new Map<number, number | null>();
    tiersOf(counts).forEach((tier, i) => tierByCount.set(counts[i], tier));

    // n = 250. Count 1: below 0, equal 120 → floor(600 / 500) = 1 → tier 2.
    // Count 2: below 120, equal 100 → floor(1700 / 500) = 3 → tier 4.
    // Count 3: below 220, equal 20 → floor(2300 / 500) = 4 → tier 5.
    // Count 4: below 240, equal 10 → floor(2450 / 500) = 4 → tier 5.
    expect(Object.fromEntries(tierByCount)).toEqual({ 0: null, 1: 2, 2: 4, 3: 5, 4: 5 });
  });

  test("the same count can get different tiers in different calendars", () => {
    // 5 among [1, 5]: below 1, equal 1 → floor(15 / 4) = 3 → tier 4.
    expect(tiersOf([1, 5])[1]).toBe(4);
    // 5 among [5, 20]: below 0, equal 1 → floor(5 / 4) = 1 → tier 2.
    expect(tiersOf([5, 20])[0]).toBe(2);
    // 5 alone: tier 3.
    expect(tiersOf([0, 5, 0])[1]).toBe(3);
  });
});

describe("layoutTown: Roads and variety", () => {
  const overlaps = (
    a: { x: number; y: number; width: number; height: number },
    b: { x: number; y: number; width: number; height: number },
  ) =>
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height;

  test("runs Roads between groups of weeks, never across a Plot", () => {
    const layout = layoutTown(calendarFrom(START_WEDNESDAY, Array(365).fill(4)));

    expect(layout.roads.length).toBeGreaterThan(0);
    const plotSize = layout.plotSize;
    for (const road of layout.roads) {
      for (const plot of layout.plots) {
        expect(
          overlaps(road, { x: plot.x, y: plot.y, width: plotSize, height: plotSize }),
        ).toBe(false);
      }
    }
    // Some neighbouring weeks are split by a Road: a wider gap between columns.
    const xs = [...new Set(layout.plots.map((p) => p.x))].sort((a, b) => a - b);
    const gaps = new Set(xs.slice(1).map((x, i) => x - xs[i]));
    expect(gaps.size).toBe(2);
  });

  test("keeps every Plot and Road inside the Town", () => {
    const layout = layoutTown(calendarFrom(START_WEDNESDAY, Array(365).fill(0)));
    const rects = [
      ...layout.roads,
      ...layout.plots.map((p) => ({ x: p.x, y: p.y, width: layout.plotSize, height: layout.plotSize })),
    ];
    for (const r of rects) {
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.width).toBeLessThanOrEqual(layout.width);
      expect(r.y + r.height).toBeLessThanOrEqual(layout.height);
    }
  });

  test("varies Plots of the same kind, and some Grass Plots carry a tree", () => {
    const buildings = layoutTown(calendarFrom(START_WEDNESDAY, Array(120).fill(4)));
    const grass = layoutTown(calendarFrom(START_WEDNESDAY, Array(120).fill(0)));

    expect(new Set(buildings.plots.map((p) => p.variant)).size).toBeGreaterThan(1);
    const trees = grass.plots.filter((p) => p.content.kind === "grass" && p.content.tree);
    expect(trees.length).toBeGreaterThan(0);
    expect(trees.length).toBeLessThan(grass.plots.length);
  });

  test("picks each Plot's variety from its date alone, so the same day always looks the same", () => {
    const a = layoutTown(calendarFrom(START_WEDNESDAY, Array(30).fill(0)));
    const b = layoutTown(calendarFrom(START_WEDNESDAY, Array(30).fill(0)));
    expect(b).toEqual(a);

    // The same date keeps its variant inside a different calendar.
    const longer = layoutTown(calendarFrom("2025-12-01", Array(60).fill(0)));
    for (const plot of a.plots) {
      const same = longer.plots.find((p) => p.date === plot.date);
      expect(same?.variant).toBe(plot.variant);
      expect(same?.content).toEqual(plot.content);
    }
  });
});
