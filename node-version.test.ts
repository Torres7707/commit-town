import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

/**
 * Vercel deploys the newest Node.js major that `engines.node` allows, so an
 * open `>=` range gets a newer major than CI tests. CI uses the major in
 * `.nvmrc`; a caret range on that same major keeps the two in step.
 */
function readRepoFile(name: string): string {
  return readFileSync(join(import.meta.dirname, name), "utf8");
}

function enginesNode(manifest: unknown): unknown {
  if (typeof manifest !== "object" || manifest === null || !("engines" in manifest)) return undefined;
  const { engines } = manifest;
  if (typeof engines !== "object" || engines === null || !("node" in engines)) return undefined;
  return engines.node;
}

function lockRootPackage(lock: unknown): unknown {
  if (typeof lock !== "object" || lock === null || !("packages" in lock)) return undefined;
  const { packages } = lock;
  if (typeof packages !== "object" || packages === null || !("" in packages)) return undefined;
  return packages[""];
}

const nvmrc = readRepoFile(".nvmrc").trim();
const packageJson: unknown = JSON.parse(readRepoFile("package.json"));
const packageLock: unknown = JSON.parse(readRepoFile("package-lock.json"));

test(".nvmrc names a Node.js major version", () => {
  expect(nvmrc).toMatch(/^\d+$/);
});

test("package.json engines.node is a caret range on the .nvmrc major, so Vercel deploys the Node.js that CI tests", () => {
  expect(enginesNode(packageJson)).toMatch(new RegExp(`^\\^${nvmrc}\\.\\d+\\.\\d+$`));
});

test("package-lock.json records the same engines.node as package.json", () => {
  expect(enginesNode(lockRootPackage(packageLock))).toBe(enginesNode(packageJson));
});
