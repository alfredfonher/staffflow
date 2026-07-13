/**
 * Normalize a name to Title Case: first letter uppercase, rest lowercase.
 * Steps:
 *   1. Strip accents (NFD decomposition)
 *   2. Remove academic titles (MSc., Lic., Dr., Ing., etc.)
 *   3. Remove punctuation
 *   4. Collapse whitespace
 *   5. Apply Title Case (first letter uppercase per word, rest lowercase)
 *
 * Examples:
 *   "LUIS ALVAREZ PEREZ"                        → "Luis Alvarez Perez"
 *   "MSc. Orainis Espinosa Figueredo"            → "Orainis Espinosa Figueredo"
 *   "MSc. María ELENA Hernández Rodríguez"       → "Maria Elena Hernandez Rodriguez"
 *   "Dr. Ing. José de la Cruz Martínez"          → "Jose De La Cruz Martinez"
 */
export function normalizeName(input: string | null | undefined): string {
  if (!input) return '';

  const titles =
    /(?:MSc\.|Lic\.|Dr\.|Dra\.|Ing\.|Arq\.|Mg\.|Mra\.|Mr\.|Ms\.|PhD\.|Prof\.)\s*/gi;

  return input
    // Strip accents via NFD decomposition
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // Remove academic titles
    .replace(titles, '')
    // Replace punctuation with spaces (keep letters, digits, spaces)
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    // Collapse multiple spaces
    .replace(/\s+/g, ' ')
    .trim()
    // Full lower-case first
    .toLowerCase()
    // Title Case: capitalize first letter of each word
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
