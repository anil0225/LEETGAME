import { Language, LanguageNuance, PlayerSaveData, SyntaxCard, WorldDefinition } from '../types/game';

/**
 * Generates a clean, printable Markdown "Cheat Codes" Sheet containing:
 * 1. Unlocked DSA Pattern Grimoire cards (Trigger Signals, Invariants, Templates, Pitfalls)
 * 2. Discovered Language Nuances & Gotchas (Python & JS)
 * 3. Personal notes added by the player
 * 4. Quick Syntax Reference for the player's active language
 */
export function generateCheatCodexMarkdown(
  save: PlayerSaveData,
  worlds: WorldDefinition[],
  nuances: LanguageNuance[],
  syntaxCards: SyntaxCard[],
  lang: Language
): string {
  const lines: string[] = [];
  const langLabel = lang === 'python' ? 'Python 3' : 'JavaScript (ES2022)';

  lines.push(`# LEETGAME — Personal DSA & ${langLabel} Cheat Codex`);
  lines.push('');
  lines.push(
    `> Exported on ${new Date().toLocaleDateString()} • XP: **${save.xp}** • Preferred Language: **${langLabel}**`
  );
  lines.push('');

  const unlockedWorlds = worlds.filter((w) => {
    const p = save.worldProgress[w.id];
    return p && (p.stage1Cleared || p.stage2Cleared || p.stage3Cleared);
  });

  lines.push(`## 1. Unlocked Pattern Grimoire (${unlockedWorlds.length}/${worlds.length} Worlds)`);
  lines.push('');
  if (unlockedWorlds.length === 0) {
    lines.push('_Clear any World stage to start populating your Pattern Grimoire._');
    lines.push('');
  } else {
    for (const w of unlockedWorlds) {
      const g = w.grimoire;
      const p = save.worldProgress[w.id];
      const stars = p ? '★'.repeat(p.stars) + '☆'.repeat(3 - p.stars) : '☆☆☆';
      lines.push(`### ${w.name} — ${g.patternName} (${stars})`);
      lines.push(`- **Core Invariant:** ${g.coreInvariant}`);
      lines.push(`- **Complexity:** Time \`${g.complexity.time}\` | Space \`${g.complexity.space}\``);
      lines.push(`- **Trigger Signals:** ${g.triggerSignals.join(' • ')}`);
      lines.push(`- **Pitfalls:** ${g.pitfalls.join(' • ')}`);
      lines.push('');
      lines.push(`\`\`\`${lang === 'python' ? 'python' : 'javascript'}`);
      lines.push(g.template[lang].trim());
      lines.push('```');
      const note = save.userNotes[w.id];
      if (note && note.trim()) {
        lines.push(`> **My Note:** ${note.trim()}`);
      }
      lines.push('');
    }
  }

  const discovered = nuances.filter((n) => save.discoveredNuances.includes(n.id));
  lines.push(`## 2. Language Nuances & Gotchas Discovered (${discovered.length}/${nuances.length})`);
  lines.push('');
  if (discovered.length === 0) {
    lines.push('_Play Boss Battles or clear Worlds to log Python/JS nuances automatically._');
    lines.push('');
  } else {
    for (const n of discovered) {
      lines.push(`### [${n.language.toUpperCase()}] ${n.title}`);
      lines.push(n.explanation);
      lines.push('');
      lines.push('**Trap:**');
      lines.push(`\`\`\`${n.language === 'javascript' ? 'javascript' : 'python'}`);
      lines.push(n.trapCode);
      lines.push('```');
      lines.push('**Safe Idiom:**');
      lines.push(`\`\`\`${n.language === 'javascript' ? 'javascript' : 'python'}`);
      lines.push(n.safeCode);
      lines.push('```');
      const note = save.userNotes[`nuance:${n.id}`];
      if (note && note.trim()) {
        lines.push(`> **My Note:** ${note.trim()}`);
      }
      lines.push('');
    }
  }

  lines.push(`## 3. ${langLabel} Quick Syntax Cheat Sheet`);
  lines.push('');
  for (const s of syntaxCards) {
    const entry = s[lang];
    lines.push(`- **${s.title}** (${s.category}): ${entry.note}`);
    lines.push(`  \`${entry.code.replace(/\n/g, ' ; ')}\``);
  }

  return lines.join('\n');
}
