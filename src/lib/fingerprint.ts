/**
 * Computes a real SHA-256 cryptographic hash using the standard Web Crypto API.
 * Works identically in modern browsers and Node.js 20+ server runtimes — zero dependencies.
 */
export async function computeSha256(input: string): Promise<string> {
  const normalized = input.replace(/\r\n/g, "\n").trim();
  const encoded = new TextEncoder().encode(normalized);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Generates a deterministic short preprint identifier from a SHA-256 digest.
 * Example: "NR-2026-9F3B"
 */
export function buildPreprintId(sha256: string, year = 2026): string {
  const suffix = sha256.slice(0, 4).toUpperCase();
  return `NR-${year}-${suffix}`;
}
