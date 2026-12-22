import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  Lock,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ALL_WORLDS, LANGUAGE_NUANCES, SYNTAX_CARDS, SYNTAX_DRILLS } from '../content/curriculum';
import { useGameStore } from '../store/gameStore';
import { generateCheatCodexMarkdown } from '../lib/cheatSheetExport';
import { InlineMarkdown } from './InlineMarkdown';
import { sfx } from '../lib/audio';

type CodexTab = 'nuances' | 'grimoire' | 'syntax' | 'drills';

export const CheatCodexView: React.FC = () => {
  const store = useGameStore();
  const {
    preferredLanguage,
    soundEnabled,
    worldProgress,
    discoveredNuances,
    userNotes,
    setUserNote,
    discoverNuances,
    syntaxDrillsCleared = [],
    markSyntaxDrillCleared,
  } = store;

  const [tab, setTab] = useState<CodexTab>('nuances');
  const [drillAnswers, setDrillAnswers] = useState<Record<string, number>>({});
  const [langFilter, setLangFilter] = useState<'all' | 'python' | 'javascript'>('all');
  const [showLockedNuances, setShowLockedNuances] = useState(false);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const mdContent = useMemo(
    () =>
      generateCheatCodexMarkdown(
        store,
        ALL_WORLDS,
        LANGUAGE_NUANCES,
        SYNTAX_CARDS,
        preferredLanguage
      ),
    [store, preferredLanguage]
  );

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(mdContent);
      sfx.victory(soundEnabled);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleDownloadMarkdown = () => {
    sfx.click(soundEnabled);
    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leetgame-cheat-codex-${preferredLanguage}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredNuances = LANGUAGE_NUANCES.filter((n) => {
    const isDiscovered = discoveredNuances.includes(n.id);
    if (!showLockedNuances && !isDiscovered) return false;
    if (langFilter !== 'all' && n.language !== 'both' && n.language !== langFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        n.title.toLowerCase().includes(q) ||
        n.explanation.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredSyntax = SYNTAX_CARDS.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.title.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.summary.toLowerCase().includes(q)
    );
  });

  const unlockedGrimoireCount = ALL_WORLDS.filter((w) => {
    const p = worldProgress[w.id];
    return p && (p.stage1Cleared || p.stage2Cleared || p.stage3Cleared);
  }).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      {/* Header + 1-Click Cheat Sheet Export */}
      <div className="arcane-panel-amber rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
            <BookOpen className="h-4 w-4" /> Auto-Growing Personal Cheat Codex ("Cheat Codes")
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-100">
            Pattern Grimoire &amp; Language Nuances
          </h1>
          <p className="text-sm text-slate-300">
            Every Pattern World you clear unlocks its canonical template here, and every Python/JS pitfall caught in combat is automatically recorded with safe idioms and your personal notes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleCopyMarkdown}
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-500/20 px-4 py-2.5 text-xs font-bold text-amber-100 hover:bg-amber-500/30 cursor-pointer"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied Markdown!' : 'Copy Cheat Sheet (.md)'}
          </button>
          <button
            onClick={handleDownloadMarkdown}
            className="flex items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/20 px-4 py-2.5 text-xs font-bold text-cyan-100 hover:bg-cyan-500/30 cursor-pointer"
          >
            <Download className="h-4 w-4" /> Download .md
          </button>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 p-1">
          <button
            onClick={() => setTab('nuances')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer ${
              tab === 'nuances'
                ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" /> Language Nuances ({discoveredNuances.length}/{LANGUAGE_NUANCES.length})
          </button>
          <button
            onClick={() => setTab('grimoire')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer ${
              tab === 'grimoire'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" /> Pattern Grimoire ({unlockedGrimoireCount}/{ALL_WORLDS.length})
          </button>
          <button
            onClick={() => setTab('syntax')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer ${
              tab === 'syntax'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" /> Syntax Cheat Sheet ({SYNTAX_CARDS.length})
          </button>
          <button
            onClick={() => setTab('drills')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer ${
              tab === 'drills'
                ? 'bg-violet-500/20 text-violet-200 border border-violet-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="h-3.5 w-3.5" /> Syntax Drills ({syntaxDrillsCleared.length}/{SYNTAX_DRILLS.length})
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter patterns, nuances, syntax..."
            className="w-64 rounded-xl border border-slate-800 bg-slate-950/80 pl-9 pr-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
          />
        </div>
      </div>

      {/* TAB 1: LANGUAGE NUANCES & GOTCHAS */}
      {tab === 'nuances' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex gap-1.5">
              {(['all', 'python', 'javascript'] as const).map((lf) => (
                <button
                  key={lf}
                  onClick={() => setLangFilter(lf)}
                  className={`rounded-lg border px-3 py-1 font-semibold capitalize cursor-pointer ${
                    langFilter === lf
                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                      : 'border-slate-800 bg-slate-950 text-slate-400'
                  }`}
                >
                  {lf}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showLockedNuances}
                onChange={(e) => setShowLockedNuances(e.target.checked)}
                className="accent-amber-400"
              />
              Show undiscovered nuances (preview all {LANGUAGE_NUANCES.length})
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredNuances.map((n) => {
              const unlocked = discoveredNuances.includes(n.id);
              return (
                <div
                  key={n.id}
                  className={`arcane-panel rounded-2xl p-4 space-y-3 ${
                    unlocked ? 'border-amber-500/30' : 'opacity-80 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono-code text-[10px] font-bold uppercase ${
                            n.language === 'python'
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : n.language === 'javascript'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-violet-500/20 text-violet-300'
                          }`}
                        >
                          {n.language}
                        </span>
                        <span className="text-[11px] text-slate-400">{n.category}</span>
                      </div>
                      <h3 className="mt-1 text-sm font-bold text-slate-100">
                        <InlineMarkdown text={n.title} />
                      </h3>
                    </div>
                    {!unlocked && (
                      <button
                        onClick={() => discoverNuances([n.id])}
                        className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                      >
                        + Log Now
                      </button>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-slate-300">
                    <InlineMarkdown text={n.explanation} />
                  </p>

                  <div className="grid gap-2 sm:grid-cols-2 font-mono-code text-[11px]">
                    <div className="rounded-lg border border-rose-500/30 bg-rose-950/25 p-2.5">
                      <div className="mb-1 text-[10px] font-bold uppercase text-rose-400">Trap</div>
                      <pre className="whitespace-pre-wrap text-rose-200">{n.trapCode}</pre>
                    </div>
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 p-2.5">
                      <div className="mb-1 text-[10px] font-bold uppercase text-emerald-400">Safe Idiom</div>
                      <pre className="whitespace-pre-wrap text-emerald-200">{n.safeCode}</pre>
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      value={userNotes[`nuance:${n.id}`] || ''}
                      onChange={(e) => setUserNote(`nuance:${n.id}`, e.target.value)}
                      placeholder="Add your personal note (included in Markdown export)..."
                      className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-amber-400/40 focus:outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: PATTERN GRIMOIRE */}
      {tab === 'grimoire' && (
        <div className="grid gap-4 md:grid-cols-2">
          {ALL_WORLDS.filter((w) => {
            if (!search.trim()) return true;
            const q = search.toLowerCase();
            return (
              w.name.toLowerCase().includes(q) ||
              w.grimoire.patternName.toLowerCase().includes(q)
            );
          }).map((w) => {
            const p = worldProgress[w.id];
            const unlocked = Boolean(p && (p.stage1Cleared || p.stage2Cleared || p.stage3Cleared));
            const g = w.grimoire;

            return (
              <div key={w.id} className="arcane-panel rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                      {w.name}
                    </div>
                    <h3 className="text-base font-bold text-slate-100">{g.patternName}</h3>
                    <p className="text-xs text-slate-400">{g.tagline}</p>
                  </div>
                  <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 font-mono-code text-[10px] text-emerald-300">
                    {g.complexity.time}
                  </span>
                </div>

                {!unlocked ? (
                  <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-xs text-slate-500">
                    <Lock className="h-4 w-4" /> Complete any stage in <strong>{w.name}</strong> to unseal this Pattern Rune Card.
                  </div>
                ) : (
                  <>
                    <div className="text-xs text-slate-200">
                      <strong className="text-amber-300">Core Invariant:</strong> {g.coreInvariant}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {g.triggerSignals.map((sig, i) => (
                        <span
                          key={i}
                          className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-200"
                        >
                          {sig}
                        </span>
                      ))}
                    </div>
                    <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-[#060911] p-3 font-mono-code text-[11px] text-cyan-200">
                      {g.template[preferredLanguage]}
                    </pre>
                    <div className="text-[11px] text-rose-300">
                      <strong>Watch out:</strong> {g.pitfalls.join(' • ')}
                    </div>
                    <input
                      type="text"
                      value={userNotes[w.id] || ''}
                      onChange={(e) => setUserNote(w.id, e.target.value)}
                      placeholder="Jot your personal takeaway for this pattern..."
                      className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-cyan-400/40 focus:outline-none"
                    />
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: FULL SIDE-BY-SIDE SYNTAX CHEAT SHEET */}
      {tab === 'syntax' && (
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredSyntax.map((s) => (
            <div key={s.id} className="arcane-panel rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    {s.category}
                  </span>
                  <h3 className="text-sm font-bold text-slate-100">{s.title}</h3>
                </div>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-cyan-500/25 bg-[#060a13] p-2.5 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase text-cyan-400">Python 3</div>
                  <pre className="overflow-x-auto font-mono-code text-[11px] text-cyan-100">{s.python.code}</pre>
                  <div className="text-[10px] text-slate-400">{s.python.note}</div>
                </div>
                <div className="rounded-xl border border-amber-500/25 bg-[#0a0906] p-2.5 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase text-amber-400">JavaScript</div>
                  <pre className="overflow-x-auto font-mono-code text-[11px] text-amber-100">{s.javascript.code}</pre>
                  <div className="text-[10px] text-slate-400">{s.javascript.note}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {/* TAB 4: INTERACTIVE SYNTAX MUSCLE-MEMORY DRILLS */}
      {tab === 'drills' && (
        <div className="grid gap-4 md:grid-cols-2">
          {SYNTAX_DRILLS.map((drill) => {
            const picked = drillAnswers[drill.id];
            const isCorrect = picked === drill.correctIndex;
            const cleared = syntaxDrillsCleared.includes(drill.id);
            return (
              <div
                key={drill.id}
                className={`arcane-panel rounded-2xl p-4 space-y-3 ${
                  cleared ? 'border-emerald-500/40' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono-code text-[10px] font-bold uppercase ${
                        drill.language === 'python'
                          ? 'bg-cyan-500/20 text-cyan-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {drill.language}
                    </span>
                    <span className="text-[11px] text-slate-400">{drill.category}</span>
                  </div>
                  {cleared && (
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      ✓ MASTERED (+25 XP)
                    </span>
                  )}
                </div>

                <div className="text-xs font-semibold text-slate-100">{drill.prompt}</div>
                <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#060911] p-2.5 font-mono-code text-[11px] text-cyan-200">
                  {drill.buggyOrBlank}
                </pre>

                <div className="space-y-1.5">
                  {drill.options.map((opt, idx) => {
                    const selected = picked === idx;
                    const rightOpt = idx === drill.correctIndex;
                    return (
                      <button
                        key={opt}
                        onClick={() => {
                          setDrillAnswers((prev) => ({ ...prev, [drill.id]: idx }));
                          if (rightOpt) {
                            sfx.step(soundEnabled);
                            markSyntaxDrillCleared(drill.id);
                          } else {
                            sfx.error(soundEnabled);
                          }
                        }}
                        className={`w-full rounded-xl border px-3 py-2 text-left font-mono-code text-xs transition cursor-pointer ${
                          selected && rightOpt
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                            : selected && !rightOpt
                              ? 'border-rose-500 bg-rose-500/20 text-rose-100'
                              : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-cyan-400/40'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {picked !== undefined && (
                  <div
                    className={`rounded-lg px-3 py-2 text-[11px] ${
                      isCorrect ? 'bg-emerald-500/15 text-emerald-200' : 'bg-rose-500/15 text-rose-200'
                    }`}
                  >
                    {isCorrect ? '✓ Exact idiom! ' : '✗ Trap caught! '}
                    {drill.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
