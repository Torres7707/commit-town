import { describe, expect, test } from "vitest";
import { renderErrorPicture } from ".";

function parse(svg: string): Document {
  return new DOMParser().parseFromString(svg, "image/svg+xml");
}

describe("renderErrorPicture", () => {
  const svg = renderErrorPicture("commit-town: GitHub User not found");
  const doc = parse(svg);
  const root = doc.documentElement;

  test("is a well-formed standalone SVG document", () => {
    expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
    expect(root.tagName).toBe("svg");
    expect(root.getAttribute("xmlns")).toBe("http://www.w3.org/2000/svg");
  });

  test("scales with a viewBox and keeps edges sharp with crispEdges", () => {
    expect(root.getAttribute("viewBox")).toMatch(/^0 0 \d+ \d+$/);
    expect(root.getAttribute("shape-rendering")).toBe("crispEdges");
  });

  test("shows the message as one line of text", () => {
    const lines = doc.querySelectorAll("text");
    expect(lines).toHaveLength(1);
    expect(lines[0].textContent).toBe("commit-town: GitHub User not found");
  });

  test("is about one README line tall", () => {
    const height = Number(root.getAttribute("height"));
    expect(height).toBeGreaterThanOrEqual(16);
    expect(height).toBeLessThanOrEqual(32);
  });

  test("grows wider for a longer message, so the text fits", () => {
    const short = parse(renderErrorPicture("short")).documentElement;
    const long = parse(renderErrorPicture("a much, much longer message than that")).documentElement;
    expect(Number(long.getAttribute("width"))).toBeGreaterThan(Number(short.getAttribute("width")));
  });

  test("gives a Chinese message more room than an English one of the same length", () => {
    const english = parse(renderErrorPicture("abcdef")).documentElement;
    const chinese = parse(renderErrorPicture("用户名无效啊")).documentElement;
    expect(Number(chinese.getAttribute("width"))).toBeGreaterThan(Number(english.getAttribute("width")));
  });

  test("keeps markup in the message as text", () => {
    const message = `<script>alert("x")</script> & "quotes"`;
    const tricky = parse(renderErrorPicture(message));

    expect(tricky.getElementsByTagName("parsererror")).toHaveLength(0);
    expect(tricky.querySelector("text")?.textContent).toBe(message);
    expect(tricky.querySelectorAll("script")).toHaveLength(0);
  });

  test("contains no scripts, images, external references or web fonts", () => {
    expect(doc.querySelectorAll("script, image, foreignObject, style")).toHaveLength(0);
    expect(svg).not.toMatch(/href/i);
    expect(svg).not.toMatch(/url\(/i);
    expect(svg).not.toMatch(/@font-face|@import/i);
    expect(svg).not.toMatch(/\bon[a-z]+=/i);
    // Only a generic family, which every reader already has.
    expect(doc.querySelector("text")?.getAttribute("font-family")).toBe("monospace");
  });

  test("gives byte-identical SVG for the same message", () => {
    expect(renderErrorPicture("commit-town: GitHub User not found")).toBe(svg);
  });
});
