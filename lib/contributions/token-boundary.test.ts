import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, test } from "vitest";

const ROOT = join(import.meta.dirname, "..", "..");

/** Every TypeScript source file of the app, outside dependencies and build output. */
function sourceFiles(dir = ROOT): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith(".") || entry.name === "node_modules") return [];
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|mts)$/.test(entry.name) ? [path] : [];
  });
}

const files = sourceFiles().map((path) => ({
  name: relative(ROOT, path),
  text: readFileSync(path, "utf8"),
}));

describe("the GitHub token stays on the server (ADR-0001)", () => {
  test("no environment variable is exposed to the browser with NEXT_PUBLIC_", () => {
    const exposing = files.filter(({ name, text }) => !/\.test\.tsx?$/.test(name) && text.includes("NEXT_PUBLIC_"));
    expect(exposing.map(({ name }) => name)).toEqual([]);
  });

  test("client components import only the client-safe username check from the Contribution Source", () => {
    const clientFiles = files.filter(({ text }) => /^\s*["']use client["']/.test(text));
    expect(clientFiles.length).toBeGreaterThan(0);
    for (const { name, text } of clientFiles) {
      const imports = [...text.matchAll(/from\s+["'](@\/lib\/contributions[^"']*)["']/g)].map(
        (match) => match[1],
      );
      expect({ name, imports: imports.filter((path) => path !== "@/lib/contributions/username") }).toEqual(
        { name, imports: [] },
      );
    }
  });
});
