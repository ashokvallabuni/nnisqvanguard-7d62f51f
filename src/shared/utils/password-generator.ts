const LOWER = "abcdefghijkmnopqrstuvwxyz";
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const DIGITS = "23456789";
const SYMBOLS = "!@#$%^&*-_=+";
const ALL = LOWER + UPPER + DIGITS + SYMBOLS;

function secureRandomIndex(max: number): number {
  const arr = new Uint32Array(1);
  globalThis.crypto.getRandomValues(arr);
  return arr[0] % max;
}

/**
 * Generates a cryptographically strong password guaranteeing uppercase, lowercase,
 * numeric, and special characters using `crypto.getRandomValues`.
 */
export function generateSecurePassword(length = 16): string {
  const targetLen = Math.max(12, Math.min(length, 64));
  const chars: string[] = [
    UPPER[secureRandomIndex(UPPER.length)],
    LOWER[secureRandomIndex(LOWER.length)],
    DIGITS[secureRandomIndex(DIGITS.length)],
    SYMBOLS[secureRandomIndex(SYMBOLS.length)],
  ];

  while (chars.length < targetLen) {
    chars.push(ALL[secureRandomIndex(ALL.length)]);
  }

  // Fisher-Yates shuffle using CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomIndex(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join("");
}
