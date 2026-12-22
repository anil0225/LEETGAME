import { Language, LanguageNuance, PlayerSaveData, SyntaxCard, WorldDefinition } from '../types/game';
import { CONSTRAINT_TO_BIG_O, DATA_STRUCTURE_COMPLEXITY } from '../content/coreCheatSheets';

/**
 * Generates a clean, printable Markdown "Cheat Codes" Sheet containing:
 * 1. Pattern Grimoire cards (unlocked, or all 21 when studyModeAll is enabled)
 * 2. Discovered Language Nuances & Gotchas (Python & JS)
 * 3. Quick Syntax Reference with proper multiline fenced code blocks
 * 4. Input Constraint -> Big-O & Data Structure Complexity Tables
 */
export function generateCheatCodexMarkdown(
  save: PlayerSaveData,
  worlds: WorldDefinition[],
  nuances: LanguageNuance[],
  syntaxCards: SyntaxCard[],
  lang: Language,
  opts?: { studyModeAll?: boolean }
): string {
  const lines: string[] = [];
  const langLabel = lang === 'python' ? 'Python 3' : 'JavaScript (ES2022)';
  const fenceLang = lang === 'python' ? 'python' : 'javascript';

  lines.push(`# LEETGAME — Personal DSA & ${langLabel} Cheat Codex`);
  lines.push('');
  lines.push(
    `> Exported on ${new Date().toLocaleDateString()} • XP: **${save.xp}** • Preferred Language: **${langLabel}**`
  );
  lines.push('');

  const includedWorlds = opts?.studyModeAll
    ? worlds
    : worlds.filter((w) => {
        const p = save.worldProgress[w.id];
        return p && (p.stage1Cleared || p.stage2Cleared || p.stage3Cleared);
      });

  lines.push(
    `## 1. ${opts?.studyModeAll ? 'Complete' : 'Unlocked'} Pattern Grimoire (${includedWorlds.length}/${worlds.length} Worlds)`
  );
  lines.push('');
  if (includedWorlds.length === 0) {
    lines.push('_Clear any World stage — or toggle Study Mode in the Cheat Codex — to include all 21 Pattern Grimoires._');
    lines.push('');
  } else {
    for (const w of includedWorlds) {
      const g = w.grimoire;
      const p = save.worldProgress[w.id];
      const stars = p ? '★'.repeat(p.stars) + '☆'.repeat(3 - p.stars) : '☆☆☆';
      lines.push(`### ${w.name} — ${g.patternName} (${stars})`);
      lines.push(`- **Core Invariant:** ${g.coreInvariant}`);
      lines.push(`- **Complexity:** Time \`${g.complexity.time}\` | Space \`${g.complexity.space}\``);
      lines.push(`- **Trigger Signals:** ${g.triggerSignals.join(' • ')}`);
      lines.push(`- **Pitfalls:** ${g.pitfalls.join(' • ')}`);
      lines.push('');
      lines.push(`\`\`\`${fenceLang}`);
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
      lines.push(n.trapCode.trim());
      lines.push('```');
      lines.push('**Safe Idiom:**');
      lines.push(`\`\`\`${n.language === 'javascript' ? 'javascript' : 'python'}`);
      lines.push(n.safeCode.trim());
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
    lines.push(`### ${s.title} (${s.category})`);
    lines.push(entry.note);
    lines.push('');
    lines.push(`\`\`\`${fenceLang}`);
    lines.push(entry.code.trim());
    lines.push('```');
    lines.push('');
  }

  lines.push('## 4. Input Constraint (N) → Target Big-O Reference');
  lines.push('');
  lines.push('| Input Size (N) | Target Big-O | Typical Patterns |');
  lines.push('| :--- | :--- | :--- |');
  for (const row of CONSTRAINT_TO_BIG_O) {
    lines.push(`| ${row.nRange} | \`${row.targetBigO}\` | ${row.patterns} |`);
  }
  lines.push('');

  lines.push('## 5. Data Structures Complexity Reference');
  lines.push('');
  lines.push('| Structure | Access | Search | Insert | Delete | Space |');
  lines.push('| :--- | :--- | :--- | :--- | :--- | :--- |');
  for (const ds of DATA_STRUCTURE_COMPLEXITY) {
    lines.push(`| ${ds.structure} | \`${ds.access}\` | \`${ds.search}\` | \`${ds.insert}\` | \`${ds.delete}\` | \`${ds.space}\` |`);
  }
  lines.push('');

  return lines.join('\n');
}
