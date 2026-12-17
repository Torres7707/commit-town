import {
  BUILDING_SPRITES,
  FOLIAGE_COLOURS,
  GRASS_TUFTS,
  PALETTE,
  ROOF_COLOURS,
  TREE_SPRITE,
  type PixelKey,
  type Sprite,
} from "./art";
import type { Plot, Road, TownLayout } from "./layout";

/** How many screen pixels one Town pixel takes in the SVG's intrinsic size. */
const SCALE = 3;

/**
 * Draw a Town Layout as a complete standalone SVG document (ADR-0002):
 * integer pixel grid, `crispEdges`, a `viewBox`, and no scripts, images,
 * external references or fonts. Each Plot is a `<g>` with `data-date`,
 * `data-count` and a `<title>` holding the ISO date and Contribution Count.
 * Pure and deterministic: the same layout always gives the same string.
 */
export function renderTownSvg(layout: TownLayout): string {
  const { width, height } = layout;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width * SCALE}" height="${height * SCALE}" shape-rendering="crispEdges">`,
    `<rect x="0" y="0" width="${width}" height="${height}" fill="${PALETTE.ground}"/>`,
    ...layout.roads.map(renderRoad),
    ...layout.plots.map((plot) => renderPlot(plot, layout.plotSize)),
    "</svg>",
  ];
  return parts.join("");
}

function renderRoad(road: Road): string {
  const { x, y, width, height } = road;
  return (
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${PALETTE.roadEdge}"/>` +
    (width > 2 && height > 2
      ? `<rect x="${x + 1}" y="${y + 1}" width="${width - 2}" height="${height - 2}" fill="${PALETTE.road}"/>`
      : "")
  );
}

function renderPlot(plot: Plot, size: number): string {
  const canvas = new PixelCanvas(plot.x, plot.y);

  if (plot.content.kind === "grass") {
    for (const [col, row] of GRASS_TUFTS[plot.variant % GRASS_TUFTS.length]) {
      canvas.fill(col, row, 1, 1, PALETTE.grassTuft);
    }
    if (plot.content.tree) {
      const [leaf, shade] = FOLIAGE_COLOURS[plot.variant % FOLIAGE_COLOURS.length];
      canvas.sprite(TREE_SPRITE, { T: leaf, t: shade, K: PALETTE.trunk });
    }
  } else {
    const [roof, roofShade] = ROOF_COLOURS[plot.variant % ROOF_COLOURS.length];
    canvas.sprite(BUILDING_SPRITES[plot.content.tier], {
      R: roof,
      r: roofShade,
      W: PALETTE.wall,
      w: PALETTE.wallShade,
      Y: PALETTE.window,
      D: PALETTE.door,
      S: PALETTE.stone,
      s: PALETTE.stoneShade,
    });
  }

  const date = escapeXml(plot.date);
  return (
    `<g data-date="${date}" data-count="${plot.count}">` +
    `<title>${date}: ${plot.count}</title>` +
    `<rect x="${plot.x}" y="${plot.y}" width="${size}" height="${size}" fill="${PALETTE.grass}"/>` +
    canvas.toPaths() +
    "</g>"
  );
}

/**
 * Collects the pixels drawn over one Plot's grass and emits one `<path>` per
 * colour, each pixel row merged into horizontal runs. Later fills win.
 */
class PixelCanvas {
  private readonly pixels = new Map<string, string>();

  constructor(
    private readonly originX: number,
    private readonly originY: number,
  ) {}

  fill(col: number, row: number, width: number, height: number, colour: string): void {
    for (let r = row; r < row + height; r++) {
      for (let c = col; c < col + width; c++) this.pixels.set(`${c},${r}`, colour);
    }
  }

  sprite(sprite: Sprite, colours: Partial<Record<PixelKey, string>>): void {
    sprite.forEach((line, row) => {
      for (let col = 0; col < line.length; col++) {
        const key = line[col];
        const colour = isPixelKey(key) ? colours[key] : undefined;
        if (colour !== undefined) this.fill(col, row, 1, 1, colour);
      }
    });
  }

  toPaths(): string {
    // Rows in order, then runs of one colour within each row.
    const byColour = new Map<string, string[]>();
    const rows = new Map<number, Map<number, string>>();
    for (const [position, colour] of this.pixels) {
      const [col, row] = position.split(",").map(Number);
      let line = rows.get(row);
      if (!line) rows.set(row, (line = new Map()));
      line.set(col, colour);
    }
    for (const row of [...rows.keys()].sort((a, b) => a - b)) {
      const line = rows.get(row) ?? new Map<number, string>();
      const cols = [...line.keys()].sort((a, b) => a - b);
      let i = 0;
      while (i < cols.length) {
        const start = cols[i];
        const colour = line.get(start) ?? "";
        let end = start;
        while (i + 1 < cols.length && cols[i + 1] === end + 1 && line.get(cols[i + 1]) === colour) {
          i++;
          end++;
        }
        i++;
        const runs = byColour.get(colour) ?? [];
        runs.push(`M${this.originX + start} ${this.originY + row}h${end - start + 1}v1h-${end - start + 1}z`);
        byColour.set(colour, runs);
      }
    }
    return [...byColour]
      .map(([colour, runs]) => `<path fill="${colour}" d="${runs.join("")}"/>`)
      .join("");
  }
}

const PIXEL_KEYS: ReadonlySet<string> = new Set<PixelKey>(["R", "r", "W", "w", "Y", "D", "S", "s", "T", "t", "K"]);

function isPixelKey(key: string): key is PixelKey {
  return PIXEL_KEYS.has(key);
}

function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
