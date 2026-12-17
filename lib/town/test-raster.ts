import type { TownLayout } from "./layout";

/** A picture as rows of colours (`null` where nothing was painted). */
export type Raster = (string | null)[][];

/**
 * Paint a Town SVG into a grid of colours, one cell per Town pixel, so tests
 * can look at the picture rather than at the markup. Understands what a pixel
 * SVG needs: `<rect>`, `<path>` made of axis-aligned rectangles (`M`, `h`,
 * `v`, `H`, `V`, `z`), `<g>`, and `<use>` of an element in the same document.
 * Anything else throws, so a test never silently ignores part of the picture.
 */
export function rasterize(svg: string): Raster {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  const root = doc.documentElement;
  const [, , width, height] = (root.getAttribute("viewBox") ?? "").split(" ").map(Number);
  const raster: Raster = Array.from({ length: height }, () => Array<string | null>(width).fill(null));

  const fillRect = (x: number, y: number, w: number, h: number, colour: string) => {
    for (let row = Math.max(0, y); row < Math.min(height, y + h); row++) {
      for (let col = Math.max(0, x); col < Math.min(width, x + w); col++) raster[row][col] = colour;
    }
  };

  const paint = (el: Element, dx: number, dy: number): void => {
    const num = (name: string) => Number(el.getAttribute(name) ?? 0);
    switch (el.tagName) {
      case "svg":
      case "g":
        for (const child of Array.from(el.children)) paint(child, dx, dy);
        return;
      case "defs":
      case "title":
        return;
      case "rect":
        fillRect(dx + num("x"), dy + num("y"), num("width"), num("height"), fillOf(el));
        return;
      case "path":
        for (const r of rectanglesOf(el.getAttribute("d") ?? "")) {
          fillRect(dx + r.x, dy + r.y, r.width, r.height, fillOf(el));
        }
        return;
      case "use": {
        const href = el.getAttribute("href") ?? "";
        const target = href.startsWith("#") ? doc.getElementById(href.slice(1)) : null;
        if (!target) throw new Error(`<use> points at nothing in the document: "${href}"`);
        paint(target, dx + num("x"), dy + num("y"));
        return;
      }
      default:
        throw new Error(`rasterize does not understand <${el.tagName}>`);
    }
  };

  paint(root, 0, 0);
  return raster;
}

/** The pixels of one Plot, rows top to bottom. */
export function plotPixels(raster: Raster, layout: TownLayout, date: string): Raster {
  const plot = layout.plots.find((p) => p.date === date);
  if (!plot) throw new Error(`no Plot for ${date}`);
  return raster
    .slice(plot.y, plot.y + layout.plotSize)
    .map((row) => row.slice(plot.x, plot.x + layout.plotSize));
}

/**
 * A picture's shape with its colours renamed in order of first appearance,
 * so two pictures that differ only in colour give the same string.
 */
export function shapeOf(pixels: Raster): string {
  const names = new Map<string | null, number>();
  return pixels
    .map((row) =>
      row
        .map((colour) => {
          if (!names.has(colour)) names.set(colour, names.size);
          return String.fromCharCode(65 + (names.get(colour) ?? 0));
        })
        .join(""),
    )
    .join("/");
}

function fillOf(el: Element): string {
  const fill = el.getAttribute("fill") ?? el.closest("[fill]")?.getAttribute("fill");
  if (!fill) throw new Error(`<${el.tagName}> has no fill`);
  return fill;
}

type Rect = { x: number; y: number; width: number; height: number };

/** Split a path into its subpaths and check each one is an axis-aligned rectangle. */
function rectanglesOf(d: string): Rect[] {
  const rects: Rect[] = [];
  const tokens = d.match(/[MmHhVvZz]|-?\d+(?:\.\d+)?/g) ?? [];
  let i = 0;
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  let points: [number, number][] = [];
  const next = () => Number(tokens[i++]);
  const close = () => {
    if (points.length === 0) return;
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    const right = Math.max(...xs);
    const bottom = Math.max(...ys);
    const corners = new Set(points.map((p) => `${p[0]},${p[1]}`));
    const isRect =
      points.every(([px, py]) => (px === left || px === right) && (py === top || py === bottom)) &&
      corners.size === 4;
    if (!isRect) throw new Error(`path subpath is not a rectangle: ${d}`);
    rects.push({ x: left, y: top, width: right - left, height: bottom - top });
    points = [];
    // After a closepath the current point returns to the subpath's start.
    x = startX;
    y = startY;
  };
  while (i < tokens.length) {
    const command = tokens[i++];
    switch (command) {
      case "M":
        close();
        x = next();
        y = next();
        break;
      case "m":
        close();
        x += next();
        y += next();
        break;
      case "H":
        x = next();
        break;
      case "h":
        x += next();
        break;
      case "V":
        y = next();
        break;
      case "v":
        y += next();
        break;
      case "Z":
      case "z":
        close();
        continue;
      default:
        throw new Error(`unexpected path token "${command}" in ${d}`);
    }
    if (command === "M" || command === "m") {
      startX = x;
      startY = y;
      points = [[x, y]];
    }
    else points.push([x, y]);
  }
  close();
  return rects;
}
