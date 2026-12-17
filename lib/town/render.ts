import {
  BUILDING_SPRITES,
  FLOWER_COLOURS,
  FLOWER_PATCHES,
  FOLIAGE_COLOURS,
  GRASS_TUFTS,
  PALETTE,
  ROOF_COLOURS,
  TREE_SPRITES,
  type PixelKey,
  type Sprite,
} from "./art";
import type { Plot, Road, TownLayout } from "./layout";
import type { BuildingTier } from "./tiers";

/** How many screen pixels one Town pixel takes in the SVG's intrinsic size. */
const SCALE = 3;
/** Rows (or columns) between plank seams on a Road. */
const SEAM_EVERY = 6;
/** Prefix for element ids, so a Town inlined into a page can't clash with the page's ids. */
const ID = "ct-";

const WINDOW_GROUPS = ["1", "2", "3", "4"] as const;

/**
 * Draw a Town Layout as a complete standalone SVG document (ADR-0002):
 * integer pixel grid, `crispEdges`, a `viewBox`, and no scripts, images,
 * external references or fonts. Each Plot is a `<g>` with `data-date`,
 * `data-count` and a `<title>` holding the ISO date and Contribution Count.
 *
 * Every distinct piece of art (a tier's walls, a roof colour, a window, a
 * tree) is drawn once in `<defs>` and placed with `<use>`, which keeps a busy
 * year's SVG small. Pure and deterministic: the same layout always gives the
 * same string.
 */
export function renderTownSvg(layout: TownLayout): string {
  const { width, height } = layout;
  const defs = new Defs();
  const plots = layout.plots.map((plot) => renderPlot(plot, layout.plotSize, defs));
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width * SCALE}" height="${height * SCALE}" shape-rendering="crispEdges">`,
    defs.toSvg(),
    `<rect x="0" y="0" width="${width}" height="${height}" fill="${PALETTE.ground}"/>`,
    renderRoads(layout.roads),
    ...plots,
    "</svg>",
  ].join("");
}

/**
 * Roads as planked paths: a dark edge wherever a Road meets something that
 * isn't Road, so joined Roads stay open at their junctions, and seams across
 * the planks.
 */
function renderRoads(roads: readonly Road[]): string {
  const owner = new Map<string, Road>();
  for (const road of roads) {
    for (let y = road.y; y < road.y + road.height; y++) {
      for (let x = road.x; x < road.x + road.width; x++) {
        if (!owner.has(`${x},${y}`)) owner.set(`${x},${y}`, road);
      }
    }
  }

  const canvas = new PixelCanvas();
  for (const [position, road] of owner) {
    const [x, y] = position.split(",").map(Number);
    const isEdge = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ].some(([nx, ny]) => !owner.has(`${nx},${ny}`));
    const along = road.height > road.width ? y - road.y : x - road.x;
    const colour = isEdge
      ? PALETTE.roadEdge
      : along % SEAM_EVERY === SEAM_EVERY / 2
        ? PALETTE.roadSeam
        : PALETTE.road;
    canvas.set(x, y, colour);
  }
  return canvas.toPaths();
}

function renderPlot(plot: Plot, size: number, defs: Defs): string {
  const { x, y, variant } = plot;
  const looks: string[] = [];

  if (plot.content.kind === "building") {
    looks.push(...buildingLooks(plot.content.tier, variant, defs));
  } else {
    // Variant bits: 0–1 foliage or flower colour, 2–3 tufts and flower patch,
    // 4–7 tree kind, 6–7 whether a treeless Plot blooms.
    const patch = (variant >> 2) & 3;
    looks.push(defs.add(`tufts${patch}`, () => tufts(GRASS_TUFTS[patch])));
    if (plot.content.tree) {
      const kind = (variant >> 4) % TREE_SPRITES.length;
      const foliage = variant & 3;
      looks.push(defs.add(`tree${kind}-${foliage}`, () => tree(kind, foliage)));
    } else if (((variant >> 6) & 3) === 0) {
      // About one treeless Grass Plot in four is in bloom.
      const colour = variant & 3;
      looks.push(defs.add(`flowers${patch}-${colour}`, () => flowers(patch, colour)));
    }
  }

  const date = escapeXml(plot.date);
  return (
    `<g data-date="${date}" data-count="${plot.count}">` +
    `<title>${date}: ${plot.count}</title>` +
    `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${PALETTE.lawn}"/>` +
    looks.map((id) => `<use href="#${id}" x="${x}" y="${y}"/>`).join("") +
    "</g>"
  );
}

/**
 * A Building as layers: the tier's walls, its roof in this Plot's colour, and
 * each window group lit or dark. Variant bits: 0–1 roof colour, 2–5 which
 * window groups are lit.
 */
function buildingLooks(tier: BuildingTier, variant: number, defs: Defs): string[] {
  const sprite = BUILDING_SPRITES[tier];
  const roof = variant & 3;
  const [roofColour, roofShade] = ROOF_COLOURS[roof];
  const ids = [
    defs.add(`b${tier}`, () =>
      layer(sprite, {
        W: PALETTE.wall,
        w: PALETTE.wallShade,
        T: PALETTE.timber,
        S: PALETTE.stone,
        s: PALETTE.stoneShade,
        D: PALETTE.door,
        C: PALETTE.clock,
        _: PALETTE.shadow,
      }),
    ),
    defs.add(`b${tier}-roof${roof}`, () => layer(sprite, { R: roofColour, r: roofShade })),
  ];
  WINDOW_GROUPS.forEach((group, i) => {
    if (!sprite.some((line) => line.includes(group))) return;
    const lit = ((variant >> (2 + i)) & 1) === 1;
    const colour = lit ? PALETTE.windowLit : PALETTE.windowDark;
    ids.push(defs.add(`b${tier}-win${group}-${lit ? "lit" : "dark"}`, () => layer(sprite, { [group]: colour })));
  });
  return ids;
}

function tree(kind: number, foliage: number): string {
  const [leaf, shade, light] = FOLIAGE_COLOURS[foliage];
  return layer(TREE_SPRITES[kind], {
    L: leaf,
    l: shade,
    A: light,
    F: PALETTE.fruit,
    K: PALETTE.trunk,
    k: PALETTE.trunkShade,
    _: PALETTE.shadow,
  });
}

/** Three-pixel tufts: two blades and a dip between them. */
function tufts(positions: readonly (readonly [number, number])[]): string {
  const canvas = new PixelCanvas();
  for (const [col, row] of positions) {
    canvas.set(col, row, PALETTE.tuft);
    canvas.set(col + 1, row + 1, PALETTE.tuft);
    canvas.set(col + 2, row, PALETTE.tuft);
  }
  return canvas.toPaths();
}

/** Single-pixel blooms, each on a one-pixel stem. */
function flowers(patch: number, colour: number): string {
  const canvas = new PixelCanvas();
  for (const [col, row] of FLOWER_PATCHES[patch]) {
    canvas.set(col, row, FLOWER_COLOURS[colour]);
    canvas.set(col, row + 1, PALETTE.tuft);
  }
  return canvas.toPaths();
}

/** The pixels of a sprite whose keys appear in `colours`, at the origin. */
function layer(sprite: Sprite, colours: Partial<Record<PixelKey, string>>): string {
  const canvas = new PixelCanvas();
  sprite.forEach((line, row) => {
    for (let col = 0; col < line.length; col++) {
      const key = line[col];
      const colour = isPixelKey(key) ? colours[key] : undefined;
      if (colour !== undefined) canvas.set(col, row, colour);
    }
  });
  return canvas.toPaths();
}

/** The `<defs>` of one SVG: each piece of art drawn once, in first-use order. */
class Defs {
  private readonly bodies = new Map<string, string>();

  /** Register a piece of art under `name` (drawn only the first time) and return its id. */
  add(name: string, draw: () => string): string {
    const id = `${ID}${name}`;
    if (!this.bodies.has(id)) this.bodies.set(id, draw());
    return id;
  }

  toSvg(): string {
    if (this.bodies.size === 0) return "";
    const parts = [...this.bodies].map(([id, body]) => `<g id="${id}">${body}</g>`);
    return `<defs>${parts.join("")}</defs>`;
  }
}

/**
 * Collects pixels and emits one `<path>` per colour. Pixels merge into
 * horizontal runs, and identical runs on consecutive rows into rectangles.
 * Later sets win.
 */
class PixelCanvas {
  private readonly pixels = new Map<string, string>();

  set(col: number, row: number, colour: string): void {
    this.pixels.set(`${col},${row}`, colour);
  }

  toPaths(): string {
    const rows = new Map<number, Map<number, string>>();
    for (const [position, colour] of this.pixels) {
      const [col, row] = position.split(",").map(Number);
      let line = rows.get(row);
      if (!line) rows.set(row, (line = new Map()));
      line.set(col, colour);
    }

    type Rect = { colour: string; x: number; y: number; width: number; height: number };
    const rects: Rect[] = [];
    // Rectangles still growing downwards, by `colour|x|width`.
    let open = new Map<string, Rect>();
    let previousRow = Number.NaN;
    for (const row of [...rows.keys()].sort((a, b) => a - b)) {
      const line = rows.get(row) ?? new Map<number, string>();
      const cols = [...line.keys()].sort((a, b) => a - b);
      const stillOpen = new Map<string, Rect>();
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
        const key = `${colour}|${start}|${end - start + 1}`;
        const above = row === previousRow + 1 ? open.get(key) : undefined;
        if (above) {
          above.height++;
          stillOpen.set(key, above);
        } else {
          const rect = { colour, x: start, y: row, width: end - start + 1, height: 1 };
          rects.push(rect);
          stillOpen.set(key, rect);
        }
      }
      open = stillOpen;
      previousRow = row;
    }

    const byColour = new Map<string, string[]>();
    for (const { colour, x, y, width, height } of rects) {
      const runs = byColour.get(colour) ?? [];
      runs.push(`M${x} ${y}h${width}v${height}h-${width}z`);
      byColour.set(colour, runs);
    }
    return [...byColour]
      .map(([colour, runs]) => `<path fill="${colour}" d="${runs.join("")}"/>`)
      .join("");
  }
}

const PIXEL_KEYS: ReadonlySet<string> = new Set<PixelKey>([
  "R", "r", "W", "w", "T", "S", "s", "D", "C", "1", "2", "3", "4", "_", "L", "l", "A", "F", "K", "k",
]);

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
