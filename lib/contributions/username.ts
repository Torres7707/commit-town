/**
 * GitHub's login rule as the spec states it: 1–39 characters, letters, digits
 * and single hyphens, not starting or ending with a hyphen.
 */
const GITHUB_LOGIN = /^[A-Za-z0-9](?:-?[A-Za-z0-9]){0,38}$/;

/**
 * Normalise what a visitor typed into a GitHub username, or `null` if it can't
 * be one. Trims spaces and strips one leading `@`, then applies GitHub's login
 * rule. This runs at the trust boundary, before anything is fetched.
 */
export function parseUsername(input: string): string | null {
  const trimmed = input.trim();
  const username = trimmed.startsWith("@") ? trimmed.slice(1) : trimmed;
  return GITHUB_LOGIN.test(username) ? username : null;
}
