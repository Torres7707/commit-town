import { escapeXml } from "./xml";

/** The site's warm palette (`app/globals.css`): paper, ink and wood. */
const COLOURS = Object.freeze({ paper: "#f6ecd9", ink: "#3b2a1e", frame: "#b07a45" });

const HEIGHT = 24;
const FONT_SIZE = 12;
/** Where the text's baseline sits, so a 12px line looks centred in 24px. */
const BASELINE = 16;
const PADDING = 8;
/**
 * Room for one character, rounded up from what a 12px monospace font needs
 * (0.6em for Latin text, 1em for CJK), so the message fits whatever monospace
 * font the reader has.
 */
const NARROW_ADVANCE = 8;
const WIDE_ADVANCE = 13;

/** Characters drawn twice as wide as Latin ones: CJK, Hangul, full-width forms. */
const WIDE =
  /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6\u201c\u201d]|[\u{20000}-\u{3fffd}]/u;

/**
 * Draw the Town Image's error picture (ADR-0006): `message` as one line of
 * text in a small framed box, about one README line tall, as a complete
 * standalone SVG. Same rules as the Town's SVG (`viewBox`, `crispEdges`, no
 * scripts, images or external references), except that the text uses the
 * generic `monospace` family rather than no font at all. The message is
 * escaped, so it always stays text. Pure and deterministic.
 */
export function renderErrorPicture(message: string): string {
  const textWidth = [...message].reduce(
    (sum, character) => sum + (WIDE.test(character) ? WIDE_ADVANCE : NARROW_ADVANCE),
    0,
  );
  // Even, so the centred text sits on a whole pixel.
  const width = 2 * Math.ceil((textWidth + 2 * PADDING) / 2);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${HEIGHT}" width="${width}" height="${HEIGHT}" shape-rendering="crispEdges">`,
    `<rect x="0" y="0" width="${width}" height="${HEIGHT}" fill="${COLOURS.frame}"/>`,
    `<rect x="1" y="1" width="${width - 2}" height="${HEIGHT - 2}" fill="${COLOURS.paper}"/>`,
    `<text x="${width / 2}" y="${BASELINE}" text-anchor="middle" font-family="monospace" font-size="${FONT_SIZE}" fill="${COLOURS.ink}">${escapeXml(message)}</text>`,
    "</svg>",
  ].join("");
}
