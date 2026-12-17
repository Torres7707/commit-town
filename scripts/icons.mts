/**
 * Write the site icons from the town module's icon grid (`npm run icons`):
 *
 * - `app/icon.svg`: the vector icon, exactly as `renderIconSvg()` draws it.
 * - `app/favicon.ico`: the grid at 16×16 and 32×32 (each pixel 1×1 and 2×2).
 * - `app/apple-icon.png`: 180×180, each pixel 11×11 inside a 2px lawn border,
 *   with no alpha channel.
 *
 * Pixels only ever scale up by whole numbers, with no smoothing. Uses Node
 * built-ins only; `app/icons.test.ts` fails if the committed files drift.
 */
import { writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { join } from "node:path";
import { crc32, deflateSync } from "node:zlib";

// Node runs TypeScript natively but needs file extensions; the town module
// imports its files without them, as Next.js and Vitest expect. Its files use
// ES module syntax, so say so rather than have Node guess.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const relative = specifier.startsWith(".") && !/\.[cm]?[jt]s$/.test(specifier);
    const resolved = nextResolve(relative ? `${specifier}.ts` : specifier, context);
    return resolved.url.endsWith(".ts") ? { ...resolved, format: "module-typescript" } : resolved;
  },
});

const { iconPixels, renderIconSvg } = await import("../lib/town/index");
const { PALETTE } = await import("../lib/town/art");

/** Each pixel of `grid` blown up to `scale`×`scale`, inside a lawn border `border` pixels wide. */
function enlarge(grid: readonly (readonly string[])[], scale: number, border = 0): string[][] {
  const size = grid.length * scale + 2 * border;
  return Array.from({ length: size }, (_, y) =>
    Array.from(
      { length: size },
      (_, x) => grid[Math.floor((y - border) / scale)]?.[Math.floor((x - border) / scale)] ?? PALETTE.lawn,
    ),
  );
}

/**
 * An 8-bit PNG, every row with filter 0: RGB with no alpha channel, or RGBA
 * with every pixel opaque (what PNGs inside an ICO must be).
 */
function encodePng(pixels: readonly (readonly string[])[], format: "rgb" | "rgba"): Buffer {
  const height = pixels.length;
  const width = pixels[0].length;
  const raw = Buffer.concat(
    pixels.map((row) => Buffer.concat([Buffer.of(0), ...row.map((colour) => Buffer.from(format === "rgb" ? colour.slice(1) : `${colour.slice(1)}ff`, "hex"))])),
  );
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  // Bit depth 8, colour type 2 (RGB) or 6 (RGBA), deflate, filter 0, no interlace.
  header.set([8, format === "rgb" ? 2 : 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function chunk(type: string, body: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(body.length);
  const typeAndBody = Buffer.concat([Buffer.from(type, "latin1"), body]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndBody));
  return Buffer.concat([length, typeAndBody, crc]);
}

/** An ICO file holding each image as an embedded RGBA PNG, smallest first. */
function encodeIco(images: readonly { size: number; png: Buffer }[]): Buffer {
  const directory = Buffer.alloc(6 + 16 * images.length);
  directory.writeUInt16LE(0, 0); // reserved
  directory.writeUInt16LE(1, 2); // type: icon
  directory.writeUInt16LE(images.length, 4);
  let offset = directory.length;
  images.forEach(({ size, png }, i) => {
    const entry = 6 + 16 * i;
    directory[entry] = size; // width (0 would mean 256)
    directory[entry + 1] = size; // height
    directory[entry + 2] = 0; // no palette
    directory[entry + 3] = 0; // reserved
    directory.writeUInt16LE(1, entry + 4); // colour planes
    directory.writeUInt16LE(32, entry + 6); // bits per pixel: RGBA
    directory.writeUInt32LE(png.length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([directory, ...images.map(({ png }) => png)]);
}

const grid = iconPixels();
const appDir = join(import.meta.dirname, "..", "app");
const files: [name: string, contents: string | Buffer][] = [
  ["icon.svg", renderIconSvg()],
  [
    "favicon.ico",
    encodeIco([16, 32].map((size) => ({ size, png: encodePng(enlarge(grid, size / grid.length), "rgba") }))),
  ],
  ["apple-icon.png", encodePng(enlarge(grid, 11, 2), "rgb")],
];
for (const [name, contents] of files) {
  writeFileSync(join(appDir, name), contents);
  console.log(`wrote app/${name} (${contents.length} bytes)`);
}
