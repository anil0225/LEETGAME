import { Language, LanguageNuance } from '../types/game';

/**
 * Scans player code for real Python/JS algorithmic pitfalls and idioms.
 * Returns IDs of nuances triggered so the UI can show a friendly "Nuance Discovered!" banner
 * and log them permanently in the player's Cheat Codex.
 */
export function detectCodeNuances(
  code: string,
  language: Language,
  nuances: LanguageNuance[]
): string[] {
  const found: string[] = [];
  for (const n of nuances) {
    if (n.language !== 'both' && n.language !== language) continue;
    if (!n.detectRegex) continue;
    try {
      const rx = new RegExp(n.detectRegex, n.detectFlags || 'm');
      if (rx.test(code)) {
        found.push(n.id);
      }
    } catch {
      // Ignore malformed pattern
    }
  }
  return found;
}
