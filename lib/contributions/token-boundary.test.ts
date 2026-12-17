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

const isTest = (name: string) => /\.test\.tsx?$/.test(name);

/** `import "server-only"` as the module's first statement. */
const SERVER_ONLY_FIRST = /^(?:\s*(?:\/\/[^\n]*|\/\*[\s\S]*?\*\/))*\s*import\s+["']server-only["'];?/;

/**
 * Code that reads the token, calls GitHub or uses Next's server data cache.
 * Each such module must start with `import "server-only"`, so that `next build`
 * fails if any client component pulls it in, directly, by a relative path or
 * through another module.
 */
const TOUCHES_TOKEN_OR_GITHUB = /GITHUB_TOKEN|process\.env|api\.github\.com|from\s+["']next\/cache["']/;

describe("the GitHub token stays on the server (ADR-0001)", () => {
  test('every module that reads the token or calls GitHub starts with import "server-only"', () => {
    const serverModules = files.filter(
      ({ name, text }) => !isTest(name) && TOUCHES_TOKEN_OR_GITHUB.test(text),
    );
    expect(serverModules.map(({ name }) => name).sort()).toEqual(
      expect.arrayContaining([
        "lib/contributions/cache.ts",
        "lib/contributions/github.ts",
        "lib/contributions/index.ts",
        "lib/contributions/select.ts",
      ]),
    );
    const unmarked = serverModules.filter(({ text }) => !SERVER_ONLY_FIRST.test(text));
    expect(unmarked.map(({ name }) => name)).toEqual([]);
  });

  test("the username check stays importable from client components", () => {
    const username = files.find(({ name }) => name === "lib/contributions/username.ts");
    expect(username?.text).toBeDefined();
    expect(username?.text).not.toMatch(/server-only|^\s*import\s/m);
  });

  test("no environment variable is exposed to the browser with NEXT_PUBLIC_", () => {
    const exposing = files.filter(({ name, text }) => !isTest(name) && text.includes("NEXT_PUBLIC_"));
    expect(exposing.map(({ name }) => name)).toEqual([]);
  });

  // A second line of defence: it sees only direct `@/lib/contributions…`
  // imports, while `server-only` also catches relative and indirect ones.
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
