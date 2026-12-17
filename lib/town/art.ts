import type { BuildingTier } from "./tiers";

/**
 * The Town's pixel art, in an original warm, wood-toned style (ADR-0002).
 * Every sprite is a 16×16 grid, one character per pixel, drawn over a Plot.
 * `.` is transparent; any other character is a {@link PixelKey}.
 */
export type Sprite = readonly string[];

/**
 * What each sprite character paints. Roof, foliage and window colours vary
 * per Plot; the rest come from {@link PALETTE}.
 */
export type PixelKey =
  | "R" // roof
  | "r" // roof shade, eaves
  | "W" // timber wall
  | "w" // timber wall shade
  | "T" // dark beam, frame, flagpole, clock hands
  | "S" // stone
  | "s" // stone shade
  | "D" // door
  | "C" // clock face
  | "1" // window group 1: lit or dark per Plot
  | "2" // window group 2
  | "3" // window group 3
  | "4" // window group 4
  | "_" // shadow on the grass
  | "L" // leaves
  | "l" // leaf shade
  | "A" // leaf highlight
  | "F" // fruit
  | "K" // trunk
  | "k"; // trunk shade

/** Colours shared by every Plot and Road. */
export const PALETTE = Object.freeze({
  ground: "#8c6b45",
  lawn: "#94a85c",
  tuft: "#7d9449",
  shadow: "#6f8240",
  road: "#d8b47c",
  roadEdge: "#9c7244",
  roadSeam: "#c29a62",
  wall: "#cf9a62",
  wallShade: "#ad7843",
  timber: "#6a4127",
  stone: "#d3c29b",
  stoneShade: "#ab9871",
  door: "#4d301d",
  windowLit: "#f7d774",
  windowDark: "#4a3a33",
  clock: "#efe2bf",
  trunk: "#6d4628",
  trunkShade: "#51331d",
  fruit: "#c9503a",
});

/** Roof colours `[roof, shade]`, one per Plot variant: terracotta, cedar, moss, plum. */
export const ROOF_COLOURS: readonly (readonly [roof: string, shade: string])[] = [
  ["#b9552f", "#8f3f22"],
  ["#c98a3c", "#9f6727"],
  ["#63804f", "#4b633c"],
  ["#80506a", "#623c51"],
];

/** Tree foliage colours `[leaf, shade, highlight]`, chosen per Plot variant. */
export const FOLIAGE_COLOURS: readonly (readonly [leaf: string, shade: string, light: string])[] = [
  ["#4f7d3b", "#3c612d", "#6c9a4c"],
  ["#5f8b3d", "#486d2e", "#7ea653"],
  ["#7d903b", "#62732d", "#9aab50"],
  ["#44714b", "#335739", "#5e8d5f"],
];

/** Flower colours for Grass Plots that bloom: buttercup, daisy, rose, marigold. */
export const FLOWER_COLOURS: readonly string[] = ["#f0cb4a", "#f1ebd9", "#d9737c", "#e08a3c"];

/** One Building sprite per Building Tier, each taller or wider than the last. */
export const BUILDING_SPRITES: Readonly<Record<BuildingTier, Sprite>> = {
  // 1: timber cottage.
  1: [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "..........Ss....",
    ".......RR.Ss....",
    "......RRRRSs....",
    ".....RRRRRRs....",
    "....rrrrrrrrrr..",
    ".....WWWWWWWW...",
    ".....w11wDD2w...",
    ".....W11WDD2W...",
    ".....wwwwDDww...",
    "......________..",
  ],
  // 2: two-storey timber house.
  2: [
    "................",
    "................",
    "................",
    "..........Ss....",
    ".......RR.Ss....",
    "......RRRRSs....",
    ".....RRRRRRs....",
    "....RRRRRRRR....",
    "..rrrrrrrrrrrr..",
    "...TW11WW22WT...",
    "...TW11WW22WT...",
    "...TTTTTTTTTT...",
    "...T33WDDW44T...",
    "...T33WDDW44T...",
    "...TwwwDDwwwT...",
    "....__________..",
  ],
  // 3: three-storey half-timbered townhouse.
  3: [
    "................",
    ".......RR..Ss...",
    "......RRRR.Ss...",
    ".....RRRRRRSs...",
    "....RRRRRRRR....",
    "...RRRRRRRRRR...",
    ".rrrrrrrrrrrrrr.",
    "..TW11WTTW22WT..",
    "..TW11WTTW22WT..",
    "..TWWWWTTWWWWT..",
    "..TTTTTTTTTTTT..",
    "..TW33WDDW44WT..",
    "..TW33WDDW44WT..",
    "..TwwwwDDwwwwT..",
    "..TwwwsDDswwwT..",
    "...____________.",
  ],
  // 4: guild hall: stone ground floor, timber upper floor, dormer.
  4: [
    "................",
    "......rrrr......",
    ".....RRTTRR.....",
    "....RRR22RRR....",
    "...RRRRTTRRRR...",
    "..RRRRRRRRRRRR..",
    "rrrrrrrrrrrrrrrr",
    ".TWWWWTWWTWWWWT.",
    ".TW11WT22TW33WT.",
    ".TW11WT22TW33WT.",
    ".TTTTTTTTTTTTTT.",
    ".sSSSsSDDsSSSsS.",
    ".S44SSDDDDSs44S.",
    ".s44SsDDDDSS44S.",
    ".SSsSSDDDDSsSSS.",
    "..______________",
  ],
  // 5: landmark: clock tower with spire and banner between two halls.
  5: [
    ".......TRRR.....",
    ".......TRR......",
    ".......RR.......",
    "......RRRR......",
    ".....RRRRRR.....",
    "....rrrrrrrr....",
    ".RRRRSCTCCsRRRR.",
    "RRRRRSCTTCsRRRRR",
    "rrrrrSCCCCsrrrrr",
    "TW22WSSSSSsW33WT",
    "TW22WSS11SsW33WT",
    "TTTTTSS11SsTTTTT",
    "TW44WSSDDSsW44WT",
    "TW44WSDDDDsW44WT",
    "TwwwwSDDDDswwwwT",
    "________________",
  ],
};

/** The kinds of tree a Grass Plot may carry: oak, pine and fruit tree. */
export const TREE_SPRITES: readonly Sprite[] = [
  // oak
  [
    "................",
    "................",
    "......LLLL......",
    "....LLALLLLL....",
    "...LLALALLLLL...",
    "...LALLLLLLLL...",
    "...lllLLLLLlL...",
    "...lllLLLLllL...",
    "....lllLLllL....",
    ".....lLLLLL.....",
    ".......Kk.......",
    ".......Kk.......",
    ".......Kk.......",
    ".......Kk.......",
    "....._______....",
    "................",
  ],
  // pine
  [
    "................",
    ".......Ll.......",
    "......LLll......",
    "......LLll......",
    ".....LLLlll.....",
    "......LLll......",
    ".....LLLlll.....",
    "....LLLLllll....",
    ".....LLLlll.....",
    "....LLLLllll....",
    "...LLLLLlllll...",
    ".......Kk.......",
    ".......Kk.......",
    ".......Kk.......",
    "....________....",
    "................",
  ],
  // fruit
  [
    "................",
    "................",
    "................",
    "................",
    "................",
    "......LLLL......",
    ".....LFLLLL.....",
    "....LLLLLFLL....",
    "....LFLLLLll....",
    ".....LLLFll.....",
    "......LLll......",
    ".......Kk.......",
    ".......Kk.......",
    ".......Kk.......",
    ".....______.....",
    "................",
  ],
];

/** Grass tuft positions `[column, row]`, one set per Plot variant. Each tuft is three pixels. */
export const GRASS_TUFTS: readonly (readonly (readonly [number, number])[])[] = [
  [[2, 3], [10, 6], [4, 11]],
  [[9, 2], [3, 7], [11, 12]],
  [[6, 4], [1, 10], [10, 13]],
  [[2, 1], [11, 4], [7, 9]],
];

/** Flower positions `[column, row]` for Grass Plots that bloom, one set per Plot variant. */
export const FLOWER_PATCHES: readonly (readonly (readonly [number, number])[])[] = [
  [[3, 5], [5, 4], [12, 9], [7, 13]],
  [[6, 2], [2, 9], [13, 6], [10, 11]],
  [[11, 2], [4, 6], [8, 10], [2, 13]],
  [[5, 8], [13, 3], [9, 5], [12, 13]],
];
