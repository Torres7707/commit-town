import type { ContributionCalendar } from "./calendar";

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
};

/** Where every Plot, Building, tree and Road sits in the Town, before it is drawn. */
export type TownLayout = {
  readonly width: number;
  readonly height: number;
  readonly plots: readonly Plot[];
};

export function layoutTown(calendar: ContributionCalendar): TownLayout {
  void calendar;
  return { width: 0, height: 0, plots: [] };
}
