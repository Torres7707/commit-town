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

/** `value[key]` when `value` is an object that has `key`, else undefined. */
function property(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value === null || !(key in value)) return undefined;
  return Object.getOwnPropertyDescriptor(value, key)?.value;
}

const nvmrc = readRepoFile(".nvmrc").trim();
const enginesNode = property(property(JSON.parse(readRepoFile("package.json")), "engines"), "node");
const lockRoot = property(property(JSON.parse(readRepoFile("package-lock.json")), "packages"), "");

test(".nvmrc names a Node.js major version", () => {
  expect(nvmrc).toMatch(/^\d+$/);
});

test("package.json engines.node is a caret range on the .nvmrc major, so Vercel deploys the Node.js that CI tests", () => {
  expect(enginesNode).toMatch(new RegExp(`^\\^${nvmrc}\\.\\d+\\.\\d+$`));
});

test("package-lock.json records the same engines.node as package.json", () => {
  expect(property(property(lockRoot, "engines"), "node")).toBe(enginesNode);
});
