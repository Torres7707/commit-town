import type { BuildingTier } from "./layout";

/**
 * Placeholder pixel art in an original warm, wood-toned style (ADR-0002).
 * Every sprite is a 12×12 grid, one character per pixel, drawn over a Plot.
 * `.` is transparent; other characters are keys into the sprite's palette.
 * Ticket #5 replaces these with the final art.
 */
export type Sprite = readonly string[];

/** Colours shared by every sprite. Roof and tree colours vary per Plot. */
export const PALETTE = Object.freeze({
  ground: "#9c8455",
  grass: "#86a654",
  grassTuft: "#6f8f45",
  road: "#d1ad74",
  roadEdge: "#b8925b",
  wall: "#b07a45",
  wallShade: "#8d5e34",
  window: "#f4d88c",
  door: "#5c3b22",
  stone: "#d9c8a2",
  stoneShade: "#b7a27a",
  trunk: "#6d4628",
});

/** Roof colours, one per Plot variant: brick, amber, moss, plum. */
export const ROOF_COLOURS: readonly (readonly [roof: string, shade: string])[] = [
  ["#b4472f", "#8e3524"],
  ["#c98436", "#a2682a"],
  ["#6f8a4c", "#56703a"],
  ["#8a4f5e", "#6c3d49"],
];

/** Tree foliage colours, chosen per Plot variant. */
export const FOLIAGE_COLOURS: readonly (readonly [leaf: string, shade: string])[] = [
  ["#4e7b3a", "#3c632c"],
  ["#5d8a3c", "#476d2d"],
  ["#7c8f3a", "#62722c"],
  ["#43704a", "#335838"],
];

/** Pixel keys used by the sprites below. */
export type PixelKey = "R" | "r" | "W" | "w" | "Y" | "D" | "S" | "s" | "T" | "t" | "K";

/** One Building sprite per Building Tier, from cottage (1) to landmark (5). */
export const BUILDING_SPRITES: Readonly<Record<BuildingTier, Sprite>> = {
  1: [
    "............",
    "............",
    "............",
    "............",
    "............",
    "......R.....",
    ".....RRR....",
    "....RRRRR...",
    "...rrrrrrr..",
    "....WYWDW...",
    "....wwwDw...",
    "............",
  ],
  2: [
    "............",
    "............",
    "............",
    "......R.....",
    ".....RRR....",
    "....RRRRR...",
    "...RRRRRRR..",
    "..rrrrrrrrr.",
    "...WYWWWYW..",
    "...WWWWWWW..",
    "...wYwDwYw..",
    "............",
  ],
  3: [
    "............",
    "............",
    "....RRRR....",
    "...RRRRRR...",
    "..rrrrrrrr..",
    "..WYWWWWYW..",
    "..WWWWWWWW..",
    "..WYWWWWYW..",
    "..WWWWWWWW..",
    "..WYWDDWYW..",
    "..wwwDDwww..",
    "............",
  ],
  4: [
    "............",
    ".....RR.....",
    "....RRRR....",
    "...RRRRRR...",
    "..RRRRRRRR..",
    ".rrrrrrrrrr.",
    ".WYWYWWYWYW.",
    ".WWWWWWWWWW.",
    ".WYWYWWYWYW.",
    ".SSSSSSSSSS.",
    ".sYssDDssYs.",
    "............",
  ],
  5: [
    ".....RR.....",
    ".....RR.....",
    "....RRRR....",
    "...rrrrrr...",
    "....SYYS....",
    "....SssS....",
    "..RRSYYSRR..",
    ".rrrSssSrrr.",
    ".WYWSYYSWYW.",
    ".WWWSssSWWW.",
    ".wYwSDDSwYw.",
    "............",
  ],
};

/** A tree some Grass Plots carry. */
export const TREE_SPRITE: Sprite = [
  "............",
  "............",
  "............",
  ".....TT.....",
  "....TTTT....",
  "...TTTtTT...",
  "...TtTTTT...",
  "....TTtT....",
  ".....tt.....",
  ".....KK.....",
  ".....KK.....",
  "............",
];

/** Grass tuft positions `[column, row]`, one set per Plot variant. */
export const GRASS_TUFTS: readonly (readonly (readonly [number, number])[])[] = [
  [[2, 3], [8, 6], [4, 9]],
  [[7, 2], [3, 6], [9, 9]],
  [[5, 4], [1, 8], [8, 10]],
  [[2, 1], [9, 4], [6, 8]],
];
