/**
 * A 32-bit FNV-1a hash of a string. Used to derive per-Plot variety from the
 * Contribution Day's date, so the same day always looks the same (ADR-0002:
 * never `Math.random` or the current time).
 */
export function seedFrom(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
