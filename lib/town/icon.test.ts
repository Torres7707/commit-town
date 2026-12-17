import { describe, expect, test } from "vitest";
import { iconPixels, layoutTown, renderIconSvg, renderTownSvg } from ".";
import { PALETTE, ROOF_COLOURS } from "./art";
import { calendarFrom } from "./test-calendars";
import { plotPixels, rasterize } from "./test-raster";

function parse(svg: string): Document {
  return new DOMParser().parseFromString(svg, "image/svg+xml");
}

describe("renderIconSvg", () => {
  const svg = renderIconSvg();
  const doc = parse(svg);
  const root = doc.documentElement;

  test("is a well-formed standalone SVG document", () => {
    expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
    expect(root.tagName).toBe("svg");
    expect(root.getAttribute("xmlns")).toBe("http://www.w3.org/2000/svg");
  });

  test("is a 16×16 square with a viewBox, kept sharp with crispEdges", () => {
    expect(root.getAttribute("viewBox")).toBe("0 0 16 16");
    expect(root.getAttribute("width")).toBe(root.getAttribute("height"));
    expect(root.getAttribute("shape-rendering")).toBe("crispEdges");
  });

  test("draws on an integer pixel grid", () => {
    const shapes = Array.from(doc.querySelectorAll("rect, path"));
    expect(shapes.length).toBeGreaterThan(0);
    for (const el of shapes) {
      for (const name of ["x", "y", "width", "height"]) {
        const value = el.getAttribute(name);
        if (value !== null) expect(Number.isInteger(Number(value))).toBe(true);
      }
      for (const n of (el.getAttribute("d") ?? "").match(/-?[\d.]+/g) ?? []) {
        expect(Number.isInteger(Number(n))).toBe(true);
      }
    }
  });

  test("uses only colours from the town module's palette and the terracotta roof", () => {
    const allowed = new Set<string>([...Object.values(PALETTE), ...ROOF_COLOURS[0]]);
    const fills = Array.from(doc.querySelectorAll("[fill]"), (el) => el.getAttribute("fill"));
    expect(fills.length).toBeGreaterThan(0);
    for (const fill of fills) expect(allowed).toContain(fill);
    // No colour sneaks in another way (style, stroke, gradients).
    expect(svg).not.toMatch(/style|stroke|gradient|url\(/i);
  });

  test("contains no scripts, images, external references or fonts", () => {
    expect(doc.querySelectorAll("script, image, foreignObject, text, style, use")).toHaveLength(0);
    expect(svg).not.toMatch(/href/i);
    expect(svg).not.toMatch(/font/i);
    expect(svg).not.toMatch(/\bon[a-z]+=/i);
  });

  test("gives the same output every time", () => {
    expect(renderIconSvg()).toBe(svg);
  });

  test("draws exactly the icon's pixel grid, opaque everywhere", () => {
    const pixels = iconPixels();
    expect(pixels).toHaveLength(16);
    for (const row of pixels) expect(row).toHaveLength(16);
    expect(rasterize(svg)).toEqual(pixels);
  });
});

describe("iconPixels", () => {
  const pixels = iconPixels();

  test("is the Town's own tier-1 cottage, with a terracotta roof and lit windows", () => {
    // 100 days of 1 sit in the bottom fifth of the year, so they are cottages.
    const counts = Array.from({ length: 365 }, (_, i) => (i < 100 ? 1 : 5));
    const layout = layoutTown(calendarFrom("2025-12-17", counts));
    const raster = rasterize(renderTownSvg(layout));
    const terracotta = ROOF_COLOURS[0][0];

    // The cottage stands in its Plot with its walls from columns 4 to 13 and
    // rows 6 to 15; the icon moves it one pixel left and three up, so it sits
    // centred with three pixels of lawn on every side.
    const cottages = layout.plots
      .filter((plot) => plot.content.kind === "building" && plot.content.tier === 1)
      .map((plot) => plotPixels(raster, layout, plot.date))
      .filter((plot) => plot.some((row) => row.includes(terracotta)))
      .filter((plot) => !plot.some((row) => row.includes(PALETTE.windowDark)));
    expect(cottages.length).toBeGreaterThan(0);

    const expected = Array.from({ length: 16 }, (_, row) =>
      Array.from({ length: 16 }, (_, col) => cottages[0][row + 3]?.[col + 1] ?? PALETTE.lawn),
    );
    expect(pixels).toEqual(expected);
  });

  test("frames the cottage with three pixels of lawn on every side", () => {
    for (let i = 0; i < 16; i++) {
      for (const [col, row] of [
        [i, 0], [i, 1], [i, 2], [i, 13], [i, 14], [i, 15],
        [0, i], [1, i], [2, i], [13, i], [14, i], [15, i],
      ]) {
        expect(pixels[row][col]).toBe(PALETTE.lawn);
      }
    }
    // The cottage reaches every edge of the 10×10 square inside the frame.
    const inner = pixels.slice(3, 13).map((row) => row.slice(3, 13));
    expect(inner[0].some((c) => c !== PALETTE.lawn)).toBe(true);
    expect(inner[9].some((c) => c !== PALETTE.lawn)).toBe(true);
    expect(inner.some((row) => row[0] !== PALETTE.lawn)).toBe(true);
    expect(inner.some((row) => row[9] !== PALETTE.lawn)).toBe(true);
  });
});
