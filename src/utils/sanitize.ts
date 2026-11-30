export const EMOJI_REGEX =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2300}-\u{23FF}\u{2B50}\u{1F900}-\u{1F9FF}\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}]/gu;

export function stripEmojis(str?: string | null): string {
  if (!str) return '';
  return str.replace(EMOJI_REGEX, '').trim();
}

export function sanitizeAvatar(avatar?: string | null, fallbackName?: string): string {
  const cleaned = stripEmojis(avatar);
  if (cleaned.length > 0) return cleaned.slice(0, 3);
  if (fallbackName && fallbackName.trim().length > 0) {
    return fallbackName.trim().charAt(0).toUpperCase();
  }
  return 'U';
}

/**
 * Recursively removes any properties with `undefined` values from an object,
 * preventing Firestore from throwing "Function setDoc() called with invalid data. Unsupported field value: undefined"
 */
export function cleanForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return null as any;
  }
  if (Array.isArray(data)) {
    return data
      .filter((item) => item !== undefined)
      .map((item) => cleanForFirestore(item)) as any;
  }
  if (typeof data === 'object' && !(data instanceof Date)) {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        cleaned[key] = cleanForFirestore(value);
      }
    }
    return cleaned as T;
  }
  return data;
}

