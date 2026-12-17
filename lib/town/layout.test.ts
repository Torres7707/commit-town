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
  // Spec #1: 0 → Grass Plot; 1–2 → tier 1; 3–5 → 2; 6–9 → 3; 10–19 → 4; 20+ → 5.
  const boundaries: ReadonlyArray<[count: number, tier: number | null]> = [
    [0, null],
    [1, 1],
    [2, 1],
    [3, 2],
    [5, 2],
    [6, 3],
    [9, 3],
    [10, 4],
    [19, 4],
    [20, 5],
    [1000, 5],
  ];

  const tierOf = (count: number) => {
    const [plot] = layoutTown(calendarFrom(START_WEDNESDAY, [count])).plots;
    return plot.content.kind === "building" ? plot.content.tier : null;
  };

  test.each(boundaries)("a day with %i contributions gets tier %s", (count, tier) => {
    expect(tierOf(count)).toBe(tier);
  });

  test("a Plot is a Grass Plot exactly when its Contribution Count is 0", () => {
    const counts = [0, 3, 0, 0, 1, 25, 0, 7];
    const layout = layoutTown(calendarFrom(START_WEDNESDAY, counts));

    expect(layout.plots.map((p) => p.content.kind)).toEqual(
      counts.map((c) => (c === 0 ? "grass" : "building")),
    );
  });

  test("a busier day never gets a lower Building Tier than a quieter one", () => {
    let previous = 0;
    for (let count = 0; count <= 60; count++) {
      const tier = tierOf(count) ?? 0;
      expect(tier).toBeGreaterThanOrEqual(previous);
      previous = tier;
    }
  });

  test("an all-zero calendar gives an all-grass Town", () => {
    const layout = layoutTown(calendarFrom(START_WEDNESDAY, Array(365).fill(0)));

    expect(layout.plots).toHaveLength(365);
    expect(layout.plots.every((p) => p.content.kind === "grass")).toBe(true);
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
