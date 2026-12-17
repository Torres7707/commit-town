import { describe, expect, test } from "vitest";
import { layoutTown, renderTownSvg } from ".";
import { calendarFrom } from "./test-calendars";

// Starts on a Wednesday: the first week is partial.
const START = "2025-12-17";
const counts = Array.from({ length: 365 }, (_, i) => [0, 1, 4, 0, 8, 15, 30][i % 7]);
const calendar = calendarFrom(START, counts);

function parse(svg: string): Document {
  return new DOMParser().parseFromString(svg, "image/svg+xml");
}

describe("renderTownSvg", () => {
  const svg = renderTownSvg(layoutTown(calendar));
  const doc = parse(svg);
  const root = doc.documentElement;

  test("is a well-formed standalone SVG document", () => {
    expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
    expect(root.tagName).toBe("svg");
    expect(root.getAttribute("xmlns")).toBe("http://www.w3.org/2000/svg");
  });

  test("scales with a viewBox and keeps pixels sharp with crispEdges", () => {
    const layout = layoutTown(calendar);
    expect(root.getAttribute("viewBox")).toBe(`0 0 ${layout.width} ${layout.height}`);
    expect(root.getAttribute("shape-rendering")).toBe("crispEdges");
  });

  test("draws on an integer pixel grid", () => {
    const shapes = Array.from(doc.querySelectorAll("rect, path, use"));
    expect(shapes.length).toBeGreaterThan(0);
    for (const el of shapes) {
      for (const name of ["x", "y", "width", "height"]) {
        // Every coordinate attribute is a plain integer, never "1.5" or "2px".
        const value = el.getAttribute(name);
        if (value !== null) expect(Number.isInteger(Number(value))).toBe(true);
      }
      for (const n of (el.getAttribute("d") ?? "").match(/-?[\d.]+/g) ?? []) {
        expect(Number.isInteger(Number(n))).toBe(true);
      }
    }
  });

  test("contains no scripts, images, external references or fonts", () => {
    expect(doc.querySelectorAll("script, image, foreignObject, text, style")).toHaveLength(0);
    // The only references allowed point at an element inside this same SVG.
    for (const el of Array.from(doc.querySelectorAll("*"))) {
      for (const attr of Array.from(el.attributes)) {
        if (!/href$/i.test(attr.name)) continue;
        expect(attr.name).toBe("href");
        expect(attr.value).toMatch(/^#[\w-]+$/);
        expect(doc.getElementById(attr.value.slice(1))).not.toBeNull();
      }
    }
    expect(svg).not.toMatch(/href="(?!#)/i);
    expect(svg).not.toMatch(/url\(/i);
    expect(svg).not.toMatch(/font/i);
    expect(svg).not.toMatch(/\bon[a-z]+=/i);
  });

  test("lets every Plot tell its date and Contribution Count", () => {
    const plots = Array.from(doc.querySelectorAll("[data-date]"));
    expect(plots).toHaveLength(calendar.days.length);

    calendar.days.forEach((day, i) => {
      const plot = plots[i];
      expect(plot.getAttribute("data-date")).toBe(day.date);
      expect(plot.getAttribute("data-count")).toBe(String(day.count));
      const title = plot.querySelector("title")?.textContent ?? "";
      expect(title).toContain(day.date);
      expect(title).toContain(String(day.count));
    });
  });

  test("gives byte-identical SVG for the same Contribution Calendar", () => {
    const again = renderTownSvg(layoutTown(calendarFrom(START, counts)));
    expect(again).toBe(svg);
  });

  test("draws a different picture for a different calendar", () => {
    const quieter = renderTownSvg(layoutTown(calendarFrom(START, counts.map((c) => Math.floor(c / 3)))));
    expect(quieter).not.toBe(svg);
  });

  test("renders an all-grass Town for an all-zero calendar", () => {
    const zero = calendarFrom(START, Array(365).fill(0));
    const empty = parse(renderTownSvg(layoutTown(zero)));
    expect(empty.getElementsByTagName("parsererror")).toHaveLength(0);
    expect(empty.querySelectorAll("[data-date]")).toHaveLength(365);
    expect(empty.querySelectorAll('[data-count="0"]')).toHaveLength(365);
  });
});
