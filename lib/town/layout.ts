import type { ContributionCalendar } from "./calendar";
import { buildingTierFor } from "./tiers";

/** Side of one Plot, in Town pixels. */
export const PLOT_SIZE = 12;
/** Margin around the whole Town, in Town pixels. */
const MARGIN = 4;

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
    return {
      date: day.date,
      count: day.count,
      week,
      weekday,
      x: MARGIN + week * PLOT_SIZE,
      y: MARGIN + weekday * PLOT_SIZE,
      content: contentFor(day.count),
      variant: 0,
    };
  });

  const weeks = plots[plots.length - 1].week + 1;
  return {
    width: 2 * MARGIN + weeks * PLOT_SIZE,
    height: 2 * MARGIN + 7 * PLOT_SIZE,
    plotSize: PLOT_SIZE,
    plots,
    roads: [],
  };
}

function contentFor(count: number): PlotContent {
  const tier = buildingTierFor(count);
  return tier === null ? { kind: "grass", tree: false } : { kind: "building", tier };
}
