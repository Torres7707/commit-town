import { describe, expect, test } from "vitest";
import { layoutTown, renderTownSvg, type BuildingTier, type TownLayout } from ".";
import { calendarFrom, consecutiveDates } from "./test-calendars";
import { plotPixels, rasterize, shapeOf, type Raster } from "./test-raster";

// Starts on a Wednesday: the first week is partial, like GitHub's.
const START = "2025-12-17";

/** Lay out and draw a calendar, and give back the picture of every Plot. */
function draw(counts: readonly number[], start = START) {
  const layout = layoutTown(calendarFrom(start, counts));
  const raster = rasterize(renderTownSvg(layout));
  return { layout, pixelsOf: (date: string) => plotPixels(raster, layout, date) };
}

/** Where two pictures of the same size differ. */
function differing(a: Raster, b: Raster): [col: number, row: number][] {
  const cells: [number, number][] = [];
  a.forEach((line, row) =>
    line.forEach((colour, col) => {
      if (colour !== b[row][col]) cells.push([col, row]);
    }),
  );
  return cells;
}

/** A picture with only the given cells kept. */
function keep(pixels: Raster, cells: readonly [number, number][]): Raster {
  const kept = new Set(cells.map(([c, r]) => `${c},${r}`));
  return pixels.map((line, row) => line.map((colour, col) => (kept.has(`${col},${row}`) ? colour : null)));
}

/** Dates whose Grass Plot carries no tree, so a Building drawn there can be told from the land. */
function treelessDates(layout: TownLayout, howMany: number): string[] {
  return layout.plots
    .filter((p) => p.content.kind === "grass" && !p.content.tree)
    .slice(0, howMany)
    .map((p) => p.date);
}

/** The most common colour in a picture: the plain lawn of a Grass Plot. */
function lawnOf(pixels: Raster): string | null {
  const counts = new Map<string | null, number>();
  for (const colour of pixels.flat()) counts.set(colour, (counts.get(colour) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0][0];
}

/** Every Building Tier, cottage first. */
const TIERS: readonly BuildingTier[] = [1, 2, 3, 4, 5];

/**
 * Counts for consecutive days from some date that put a Building of `tier` on
 * the first day: among five non-zero days of 1 to 5 contributions, the day with
 * c contributions gets tier c (ADR-0005).
 */
function countsGiving(tier: BuildingTier): number[] {
  return [tier, ...TIERS.filter((t) => t !== tier)];
}

/**
 * What a Building of `tier` adds to the picture on `date`: the pixels that
 * change when the date gets a Building instead of grass, leaving out any that
 * just went back to plain lawn.
 */
function buildingOn(date: string, tier: BuildingTier): BuildingPixels {
  const counts = countsGiving(tier);
  const grass = draw([0, ...counts.slice(1)], date).pixelsOf(date);
  const { layout, pixelsOf } = draw(counts, date);
  expect(layout.plots[0].content).toEqual({ kind: "building", tier });
  return added(grass, pixelsOf(date));
}

/** The pixels a Building adds to a Plot's grass, and where they are. */
type BuildingPixels = { cells: [number, number][]; pixels: Raster };

/** What changes from `grass` to `built`, leaving out pixels that just went back to plain lawn. */
function added(grass: Raster, built: Raster): BuildingPixels {
  const lawn = lawnOf(grass);
  const cells = differing(grass, built).filter(([col, row]) => built[row][col] !== lawn);
  return { cells, pixels: keep(built, cells) };
}

const YEAR = 365;
const quietYear = layoutTown(calendarFrom(START, Array(YEAR).fill(0)));

/**
 * What Buildings of every tier add to the picture, `perTier` treeless dates
 * each, from just two drawings: the quiet year, and the same year with those
 * dates built on. The dates take turns through the tiers and get 1 to 5
 * contributions, so with `perTier` days of each count, the day with c
 * contributions gets tier c (ADR-0005).
 */
function buildingsOfEveryTier(perTier: number): Map<BuildingTier, BuildingPixels[]> {
  const dates = treelessDates(quietYear, perTier * TIERS.length);
  expect(dates).toHaveLength(perTier * TIERS.length);
  const tierOf = new Map(dates.map((date, i) => [date, TIERS[i % TIERS.length]]));
  const counts = quietYear.plots.map((plot) => tierOf.get(plot.date) ?? 0);

  const grass = draw(Array(YEAR).fill(0));
  const built = draw(counts);
  const byTier = new Map<BuildingTier, BuildingPixels[]>(TIERS.map((tier) => [tier, []]));
  for (const [date, tier] of tierOf) {
    expect(built.layout.plots.find((p) => p.date === date)?.content).toEqual({ kind: "building", tier });
    byTier.get(tier)?.push(added(grass.pixelsOf(date), built.pixelsOf(date)));
  }
  return byTier;
}

describe("renderTownSvg: Building Tiers", () => {
  test("each Building Tier stands at least as tall and covers more ground than the one below", () => {
    for (const date of treelessDates(quietYear, 12)) {
      const buildings = TIERS.map((tier) => buildingOn(date, tier).cells);
      const heights = buildings.map((cells) => {
        const rows = cells.map(([, row]) => row);
        return Math.max(...rows) - Math.min(...rows) + 1;
      });

      for (let tier = 1; tier < buildings.length; tier++) {
        expect(buildings[tier].length).toBeGreaterThan(buildings[tier - 1].length);
        expect(heights[tier]).toBeGreaterThanOrEqual(heights[tier - 1]);
      }
      // The landmark clearly towers over the cottage.
      expect(heights[4]).toBeGreaterThanOrEqual(heights[0] + 4);
    }
  });

  test("every Building Tier has its own silhouette", () => {
    const [date] = treelessDates(quietYear, 1);
    const silhouettes = TIERS.map((tier) =>
      shapeOf(buildingOn(date, tier).pixels.map((line) => line.map((c) => (c === null ? null : "#")))),
    );
    expect(new Set(silhouettes).size).toBe(TIERS.length);
  });
});

describe("renderTownSvg: variation seeded by the Contribution Day", () => {
  test("two different dates of the same Building Tier can look different", () => {
    const counts = Array(30).fill(6);
    const { pixelsOf } = draw(counts);
    const looks = consecutiveDates(START, counts.length).map((date) => JSON.stringify(pixelsOf(date)));
    expect(new Set(looks).size).toBeGreaterThan(1);
  });

  test("Buildings of one tier vary in more than roof colour, for example their windows", () => {
    const perTier = 40;
    for (const [tier, buildings] of buildingsOfEveryTier(perTier)) {
      expect(buildings, `tier ${tier}`).toHaveLength(perTier);
      const shapes = buildings.map(({ pixels }) => shapeOf(pixels));
      expect(new Set(shapes).size, `tier ${tier}`).toBeGreaterThan(1);
    }
  });

  test("the same date draws the same Plot in any calendar that gives it the same Building Tier", () => {
    const short = draw(Array(14).fill(7));
    const long = draw(Array(40).fill(7), "2025-12-01");
    for (const date of consecutiveDates(START, 14)) {
      expect(long.pixelsOf(date)).toEqual(short.pixelsOf(date));
    }
  });
});

describe("renderTownSvg: Grass Plots", () => {
  const { layout, pixelsOf } = draw(Array(YEAR).fill(0));
  const grass = layout.plots.map((plot) => ({ plot, pixels: pixelsOf(plot.date) }));

  /** The biggest patch of connected pixels that aren't the plain grass colour. */
  function biggestPatch(pixels: Raster): { width: number; height: number } {
    const lawn = lawnOf(pixels);
    const seen = new Set<string>();
    let best = { size: 0, width: 0, height: 0 };
    pixels.forEach((line, row) =>
      line.forEach((colour, col) => {
        if (colour === lawn || seen.has(`${col},${row}`)) return;
        const queue: [number, number][] = [[col, row]];
        seen.add(`${col},${row}`);
        const cells: [number, number][] = [];
        while (queue.length > 0) {
          const [c, r] = queue.pop() ?? [0, 0];
          cells.push([c, r]);
          for (const [nc, nr] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) {
            const key = `${nc},${nr}`;
            if (pixels[nr]?.[nc] === undefined || pixels[nr][nc] === lawn || seen.has(key)) continue;
            seen.add(key);
            queue.push([nc, nr]);
          }
        }
        if (cells.length > best.size) {
          const cols = cells.map(([c]) => c);
          const rows = cells.map(([, r]) => r);
          best = {
            size: cells.length,
            width: Math.max(...cols) - Math.min(...cols) + 1,
            height: Math.max(...rows) - Math.min(...rows) + 1,
          };
        }
      }),
    );
    return best;
  }

  test("grows more than one kind of tree", () => {
    const trees = grass.filter(({ plot }) => plot.content.kind === "grass" && plot.content.tree);
    const kinds = new Set(
      trees.map(({ pixels }) => {
        const { width, height } = biggestPatch(pixels);
        return `${width}x${height}`;
      }),
    );
    expect(kinds.size).toBeGreaterThan(1);
  });

  test("some treeless Grass Plots bloom with flowers: more colours than grass alone", () => {
    const treeless = grass.filter(({ plot }) => plot.content.kind === "grass" && !plot.content.tree);
    const colourful = treeless.filter(({ pixels }) => new Set(pixels.flat()).size > 2);
    expect(colourful.length).toBeGreaterThan(0);
    expect(colourful.length).toBeLessThan(treeless.length);
  });
});

describe("renderTownSvg: Roads and size", () => {
  test("Roads have a readable edge: their sides differ from their middle and from the grass", () => {
    const layout = layoutTown(calendarFrom(START, Array(YEAR).fill(0)));
    const raster = rasterize(renderTownSvg(layout));
    const road = layout.roads.find((r) => r.height > r.width);
    if (!road) throw new Error("expected a Road running between weeks");
    const row = raster[road.y + Math.floor(road.height / 2)];
    const edge = row[road.x];
    const middle = row[road.x + Math.floor(road.width / 2)];
    const plot = layout.plots[0];
    const grassColour = raster[plot.y][plot.x];

    expect(edge).not.toBe(middle);
    expect(edge).not.toBe(grassColour);
    expect(row[road.x + road.width - 1]).toBe(edge);
  });

  test("a busy full-year Town stays under 500 KB of SVG", () => {
    const busy = Array.from({ length: YEAR }, (_, i) => [3, 8, 15, 30, 1, 12, 25][i % 7]);
    const svg = renderTownSvg(layoutTown(calendarFrom(START, busy)));
    expect(new TextEncoder().encode(svg).length).toBeLessThan(500_000);
  });
});
