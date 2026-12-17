import type { ContributionCalendar } from "./calendar";
import { seedFrom } from "./seed";
import { buildingTierFor } from "./tiers";

/** Side of one Plot, in Town pixels. */
export const PLOT_SIZE = 12;
/** Margin around the whole Town, in Town pixels. */
const MARGIN = 4;
/** Width of a Road, in Town pixels. */
const ROAD_WIDTH = 4;
/** A Road runs between every group of this many weeks. */
const WEEKS_PER_BLOCK = 4;
/** How many looks each kind of Plot comes in. */
export const VARIANTS = 4;

const DAY_MS = 86_400_000;

/** The square of land in the Town that belongs to one Contribution Day. */
export type Plot = {
  readonly date: string;
  readonly count: number;
  /** Column: weeks since the first (possibly partial) week. */
  readonly week: number;
  /** Row: 0 = Sunday … 6 = Saturday, as on GitHub's graph. */
  readonly weekday: number;
  /** Top-left corner in Town pixels. */
  readonly x: number;
  readonly y: number;
  readonly content: PlotContent;
  /** Small per-Plot variation (roof colour, windows, tree kind), from the date. */
  readonly variant: number;
};

/** A rectangle of Road, in Town pixels. Roads belong to no Contribution Day. */
export type Road = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

/** The size class of a Building, from a small cottage (1) to the landmark (5). */
export type BuildingTier = 1 | 2 | 3 | 4 | 5;

/** What stands on a Plot: grass (maybe with a tree) or a Building. */
export type PlotContent =
  | { readonly kind: "grass"; readonly tree: boolean }
  | { readonly kind: "building"; readonly tier: BuildingTier };

/** Where every Plot, Building, tree and Road sits in the Town, before it is drawn. */
export type TownLayout = {
  readonly width: number;
  readonly height: number;
  /** Side of every Plot, in Town pixels. */
  readonly plotSize: number;
  readonly plots: readonly Plot[];
  readonly roads: readonly Road[];
};

/** Milliseconds since the epoch for an ISO `YYYY-MM-DD` date at UTC midnight. */
function utcMidnight(date: string): number {
  return Date.parse(`${date}T00:00:00Z`);
}

export function layoutTown(calendar: ContributionCalendar): TownLayout {
  const { days } = calendar;
  if (days.length === 0) {
    return { width: 2 * MARGIN, height: 2 * MARGIN, plotSize: PLOT_SIZE, plots: [], roads: [] };
  }

  // Column 0 is the week (Sunday..Saturday) that holds the first day.
  const first = utcMidnight(days[0].date);
  const firstSunday = first - new Date(first).getUTCDay() * DAY_MS;

  const plots = days.map((day): Plot => {
    const time = utcMidnight(day.date);
    const week = Math.floor((time - firstSunday) / (7 * DAY_MS));
    const weekday = new Date(time).getUTCDay();
    const seed = seedFrom(day.date);
    return {
      date: day.date,
      count: day.count,
      week,
      weekday,
      x: columnX(week),
      y: MARGIN + weekday * PLOT_SIZE,
      content: contentFor(day.count, seed),
      variant: seed % VARIANTS,
    };
  });

  const lastWeek = plots[plots.length - 1].week;
  const streetsRight = columnX(lastWeek) + PLOT_SIZE;
  const blocksTop = MARGIN;
  const blocksBottom = MARGIN + 7 * PLOT_SIZE;

  const roads: Road[] = [];
  // A Road between each group of weeks…
  for (let block = 1; block * WEEKS_PER_BLOCK <= lastWeek; block++) {
    roads.push({
      x: columnX(block * WEEKS_PER_BLOCK) - ROAD_WIDTH,
      y: blocksTop,
      width: ROAD_WIDTH,
      height: blocksBottom - blocksTop,
    });
  }
  // …all joined by one street along the bottom of the Town.
  roads.push({
    x: MARGIN,
    y: blocksBottom,
    width: streetsRight - MARGIN,
    height: ROAD_WIDTH,
  });

  return {
    width: streetsRight + MARGIN,
    height: blocksBottom + ROAD_WIDTH + MARGIN,
    plotSize: PLOT_SIZE,
    plots,
    roads,
  };
}

/** Left edge of a week's column, leaving room for the Roads before it. */
function columnX(week: number): number {
  return MARGIN + week * PLOT_SIZE + Math.floor(week / WEEKS_PER_BLOCK) * ROAD_WIDTH;
}

function contentFor(count: number, seed: number): PlotContent {
  const tier = buildingTierFor(count);
  if (tier === null) {
    // About one Grass Plot in three grows a tree.
    return { kind: "grass", tree: (seed >>> 8) % 3 === 0 };
  }
  return { kind: "building", tier };
}
