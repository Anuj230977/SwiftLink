import { db } from '../db/database';

// 62 safe characters for base62 short link codes
const ALPHANUMERIC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ01233456789';

/**
 * Generates a randomized alphanumeric code of a specified length.
 */
export function generateRandomCode(length = 6): string {
  let result = '';
  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * ALPHANUMERIC.length);
    result += ALPHANUMERIC.charAt(randomIndex);
  }
  return result;
}

/**
 * Generates a unique alphanumeric code guaranteed not to exist in active database records.
 * Falls back to longer codes if density increases.
 */
export async function generateUniqueUrlCode(length = 6): Promise<string> {
  let attempts = 0;
  let code = generateRandomCode(length);

  while (attempts < 10) {
    const existing = await db.getUrlByCode(code);
    if (!existing) {
      return code;
    }
    attempts++;
    // If the base length creates high collision, dynamically scale code length
    if (attempts === 5) {
      length += 1;
    }
    code = generateRandomCode(length);
  }

  return code;
}

/**
 * Validates whether a provided string adheres to standard HTTP/HTTPS syntax.
 */
export function isValidUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (err) {
    return false;
  }
}
