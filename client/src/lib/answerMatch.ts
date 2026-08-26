const normalize = (value: string) =>
  String(value)
    .toLowerCase()
    .replace(/[$]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[.,;:!]+$/g, '')
    .trim();

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const containsToken = (haystack: string, needle: string) => {
  if (!needle || !haystack) return false;
  return new RegExp(`(^|[^a-z0-9])${escapeRegex(needle)}([^a-z0-9]|$)`).test(haystack);
};

/**
 * Lenient answer comparison: accepts the correct answer appearing anywhere in
 * the student's response (or vice versa), equivalent numbers (8 vs 8.0), and
 * ignores formatting/casing/punctuation differences.
 */
export function answerMatches(given: string, correct: string): boolean {
  const a = normalize(given);
  const b = normalize(correct);
  if (!a || !b) return false;
  if (a === b) return true;

  const numA = Number.parseFloat(a);
  const numB = Number.parseFloat(b);
  if (!Number.isNaN(numA) && !Number.isNaN(numB) && /^[\s]*-?\d+(\.\d+)?\s*$/.test(a) && /^[\s]*-?\d+(\.\d+)?\s*$/.test(b)) {
    return Math.abs(numA - numB) < 1e-9;
  }

  // Containment with token boundaries so "3" does not match "123".
  return containsToken(a, b) || containsToken(b, a);
}
