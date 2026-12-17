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
