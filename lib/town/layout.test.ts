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
