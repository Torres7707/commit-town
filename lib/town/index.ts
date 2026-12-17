/**
 * The town module: Contribution Calendar → Town Layout → standalone SVG.
 * Pure: no React, DOM, Next.js or network (ADR-0002).
 */
export type { ContributionCalendar, ContributionDay } from "./calendar";
export { layoutTown } from "./layout";
export type { Plot, PlotContent, Road, TownLayout } from "./layout";
export type { BuildingTier } from "./tiers";
export { renderTownSvg } from "./render";
export { renderErrorPicture } from "./error-picture";
export { iconPixels, renderIconSvg } from "./icon";
