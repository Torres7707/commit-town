import { BUILDING_SPRITES, PALETTE, ROOF_COLOURS, type PixelKey } from "./art";
import { isPixelKey, PixelCanvas } from "./render";

/** The icon is a 16×16 pixel grid, so it is exact at the 16px and 32px tab sizes. */
const SIZE = 16;
/**
 * Where the cottage's Plot sits in the icon. The cottage fills columns 4–13
 * and rows 6–15 of its Plot; this offset centres it with 3px of lawn around.
 */
const OFFSET = { x: -1, y: -3 };

const [ROOF, ROOF_SHADE] = ROOF_COLOURS[0];

/** The colour of each pixel in the tier-1 cottage: a terracotta roof and lit windows. */
const COLOURS: Readonly<Partial<Record<PixelKey, string>>> = {
  R: ROOF,
  r: ROOF_SHADE,
  W: PALETTE.wall,
  w: PALETTE.wallShade,
  T: PALETTE.timber,
  S: PALETTE.stone,
  s: PALETTE.stoneShade,
  D: PALETTE.door,
  "1": PALETTE.windowLit,
  "2": PALETTE.windowLit,
  "3": PALETTE.windowLit,
  "4": PALETTE.windowLit,
  _: PALETTE.shadow,
};

/**
 * The site icon's pixels, rows top to bottom, as `#rrggbb` colours: the
 * Town's tier-1 timber cottage, terracotta roof and lit windows, centred on
 * lawn. Every pixel is opaque. The one grid `app/icon.svg`, `app/favicon.ico`
 * and `app/apple-icon.png` are drawn from (`npm run icons`).
 */
export function iconPixels(): string[][] {
  const sprite = BUILDING_SPRITES[1];
  return Array.from({ length: SIZE }, (_, row) =>
    Array.from({ length: SIZE }, (_, col) => {
      const key = sprite[row - OFFSET.y]?.[col - OFFSET.x] ?? ".";
      if (!isPixelKey(key)) return PALETTE.lawn;
      const colour = COLOURS[key];
      if (colour === undefined) throw new Error(`the icon has no colour for cottage pixel "${key}"`);
      return colour;
    }),
  );
}

/**
 * Draw the site icon as a standalone SVG (ADR-0002): a square `viewBox` on
 * the 16×16 grid of {@link iconPixels}, `crispEdges`, integer coordinates,
 * and no scripts, images, references or fonts. Pure and deterministic.
 */
export function renderIconSvg(): string {
  const canvas = new PixelCanvas();
  iconPixels().forEach((line, row) =>
    line.forEach((colour, col) => {
      if (colour !== PALETTE.lawn) canvas.set(col, row, colour);
    }),
  );
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}" shape-rendering="crispEdges">`,
    `<rect x="0" y="0" width="${SIZE}" height="${SIZE}" fill="${PALETTE.lawn}"/>`,
    canvas.toPaths(),
    "</svg>\n",
  ].join("");
}
