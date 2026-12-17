import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inflateSync } from "node:zlib";
import { describe, expect, test } from "vitest";
import { iconPixels, renderIconSvg } from "@/lib/town";
import { PALETTE } from "@/lib/town/art";

/**
 * The committed icon files must be what the town module draws, so they can't
 * drift from the source. Regenerate them with `npm run icons`.
 */
function committed(name: string): Buffer {
  return readFileSync(join(import.meta.dirname, name));
}

type Image = { width: number; height: number; colourType: number; pixels: string[][] };

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * Decode an 8-bit RGB or RGBA PNG whose rows all use filter 0, into `#rrggbb`
 * colours (RGBA pixels must be fully opaque). Anything else throws, so the
 * test never quietly misreads a file.
 */
function decodePng(png: Buffer): Image {
  if (!png.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error("not a PNG");
  let offset = 8;
  let header: Buffer | undefined;
  const data: Buffer[] = [];
  while (offset < png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.toString("latin1", offset + 4, offset + 8);
    const body = png.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") header = body;
    if (type === "IDAT") data.push(body);
    offset += 12 + length;
    if (type === "IEND") break;
  }
  if (!header) throw new Error("PNG has no IHDR");
  const width = header.readUInt32BE(0);
  const height = header.readUInt32BE(4);
  const bitDepth = header[8];
  const colourType = header[9];
  if (bitDepth !== 8 || (colourType !== 2 && colourType !== 6) || header[12] !== 0) {
    throw new Error(`unsupported PNG: depth ${bitDepth}, colour type ${colourType}, interlace ${header[12]}`);
  }
  const channels = colourType === 2 ? 3 : 4;
  const raw = inflateSync(Buffer.concat(data));
  const stride = 1 + width * channels;
  if (raw.length !== stride * height) throw new Error("PNG data has the wrong length");
  const pixels = Array.from({ length: height }, (_, y) => {
    if (raw[y * stride] !== 0) throw new Error(`row ${y} uses filter ${raw[y * stride]}`);
    return Array.from({ length: width }, (_, x) => {
      const at = y * stride + 1 + x * channels;
      if (channels === 4 && raw[at + 3] !== 255) throw new Error(`pixel ${x},${y} is not opaque`);
      return `#${raw.subarray(at, at + 3).toString("hex")}`;
    });
  });
  return { width, height, colourType, pixels };
}

/** The icon grid with each pixel blown up to `scale`×`scale`, inside a lawn border `border` pixels wide. */
function scaled(scale: number, border: number): string[][] {
  const grid = iconPixels();
  const size = grid.length * scale + 2 * border;
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => {
      const row = Math.floor((y - border) / scale);
      const col = Math.floor((x - border) / scale);
      return grid[row]?.[col] ?? PALETTE.lawn;
    }),
  );
}

describe("committed icon files", () => {
  test("app/icon.svg is exactly what renderIconSvg draws", () => {
    expect(committed("icon.svg").toString("utf8")).toBe(renderIconSvg());
  });

  test("app/apple-icon.png is the icon at 180×180: each pixel 11×11, a 2px lawn border, no transparency", () => {
    const image = decodePng(committed("apple-icon.png"));
    expect([image.width, image.height]).toEqual([180, 180]);
    // Colour type 2 is RGB with no alpha channel, so iOS shows no black corners.
    expect(image.colourType).toBe(2);
    expect(image.pixels).toEqual(scaled(11, 2));
  });

  test("app/favicon.ico holds the icon at 16×16 and 32×32, each pixel 1×1 and 2×2", () => {
    const ico = committed("favicon.ico");
    // ICONDIR: reserved 0, type 1 (icon), image count.
    expect([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4)]).toEqual([0, 1, 2]);
    const images = [0, 1].map((i) => {
      const entry = 6 + 16 * i;
      const size = ico.readUInt32LE(entry + 8);
      const start = ico.readUInt32LE(entry + 12);
      expect(start + size).toBeLessThanOrEqual(ico.length);
      const image = decodePng(ico.subarray(start, start + size));
      // ICO readers (Next.js's among them) only accept RGBA PNGs inside.
      expect(image.colourType).toBe(6);
      // The directory states the same size as the image it points at.
      expect([ico[entry], ico[entry + 1]]).toEqual([image.width, image.height]);
      return image;
    });
    expect(images.map((image) => image.width)).toEqual([16, 32]);
    expect(images[0].pixels).toEqual(scaled(1, 0));
    expect(images[1].pixels).toEqual(scaled(2, 0));
  });
});
