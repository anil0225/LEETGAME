import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  GitBranch,
  Layers,
  Lock,
  Search,
  Sparkles,
  Table2,
  Zap,
} from 'lucide-react';
import { ALL_WORLDS, LANGUAGE_NUANCES, SYNTAX_CARDS, SYNTAX_DRILLS } from '../content/curriculum';
import {
  CONSTRAINT_TO_BIG_O,
  CORE_INTERVIEW_TEMPLATES,
  DATA_STRUCTURE_COMPLEXITY,
  PATTERN_DECISION_TREE,
  SORTING_AND_TRAVERSAL_REF,
} from '../content/coreCheatSheets';
import { useGameStore } from '../store/gameStore';
import { generateCheatCodexMarkdown } from '../lib/cheatSheetExport';
import { InlineMarkdown } from './InlineMarkdown';
import { sfx } from '../lib/audio';

type CodexTab = 'sheets' | 'grimoire' | 'nuances' | 'syntax' | 'drills';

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

  const [tab, setTab] = useState<CodexTab>('sheets');
  const [drillAnswers, setDrillAnswers] = useState<Record<string, number>>({});
  const [langFilter, setLangFilter] = useState<'all' | 'python' | 'javascript'>('all');
  const [showLockedNuances, setShowLockedNuances] = useState(false);
  const [studyModeAll, setStudyModeAll] = useState(true);
  const [sideBySideGrimoire, setSideBySideGrimoire] = useState(true);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const mdContent = useMemo(
    () =>
      generateCheatCodexMarkdown(
        store,
        ALL_WORLDS,
        LANGUAGE_NUANCES,
        SYNTAX_CARDS,
        preferredLanguage,
        { studyModeAll }
      ),
    [store, preferredLanguage, studyModeAll]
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
            onClick={() => setTab('sheets')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold cursor-pointer ${
              tab === 'sheets'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" /> Core Cheat Sheets (5)
          </button>
          <button
            onClick={() => setTab('grimoire')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold cursor-pointer ${
              tab === 'grimoire'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" /> 21 Patterns ({unlockedGrimoireCount}/{ALL_WORLDS.length})
          </button>
          <button
            onClick={() => setTab('nuances')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold cursor-pointer ${
              tab === 'nuances'
                ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" /> Language Nuances ({discoveredNuances.length}/{LANGUAGE_NUANCES.length})
          </button>
          <button
            onClick={() => setTab('syntax')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold cursor-pointer ${
              tab === 'syntax'
                ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" /> Syntax ({SYNTAX_CARDS.length})
          </button>
          <button
            onClick={() => setTab('drills')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold cursor-pointer ${
              tab === 'drills'
                ? 'bg-violet-500/20 text-violet-200 border border-violet-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="h-3.5 w-3.5" /> Drills ({syntaxDrillsCleared.length}/{SYNTAX_DRILLS.length})
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter patterns, nuances, syntax..."
            className="w-60 sm:w-64 rounded-xl border border-slate-800 bg-slate-950/80 pl-9 pr-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
          />
        </div>
      </div>

      {/* TAB 0: 5 CORE INTERVIEW CHEAT SHEETS */}
      {tab === 'sheets' && (
        <div className="space-y-6">
          {/* Sheet 1: Input Constraint (N) -> Target Big-O */}
          <section className="arcane-panel rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Table2 className="h-4 w-4 text-cyan-400" />
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-100">
                1. Input Constraint (N) → Target Big-O Map
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Read the constraints first in every interview — <code>N</code> immediately eliminates brute-force approaches and reveals the required complexity class (~10⁷–10⁸ ops/sec budget).
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-cyan-300">
                    <th className="py-2 pr-3">Input Size (N)</th>
                    <th className="py-2 pr-3">Target Big-O</th>
                    <th className="py-2 pr-3">Go-To Patterns</th>
                    <th className="py-2">Interview Signal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {CONSTRAINT_TO_BIG_O.map((row) => (
                    <tr key={row.nRange} className="hover:bg-slate-900/40">
                      <td className="py-2.5 pr-3 font-mono-code font-bold text-amber-300 whitespace-nowrap">{row.nRange}</td>
                      <td className="py-2.5 pr-3 font-mono-code text-emerald-300 whitespace-nowrap">{row.targetBigO}</td>
                      <td className="py-2.5 pr-3 text-slate-200">{row.patterns}</td>
                      <td className="py-2.5 text-slate-400">{row.signal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Sheet 2: Data Structures Complexity Table */}
          <section className="arcane-panel rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-amber-400" />
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-100">
                2. Data Structures Complexity Reference
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-amber-300">
                    <th className="py-2 pr-3">Structure</th>
                    <th className="py-2 pr-3">Access</th>
                    <th className="py-2 pr-3">Search</th>
                    <th className="py-2 pr-3">Insert</th>
                    <th className="py-2 pr-3">Delete</th>
                    <th className="py-2 pr-3">Space</th>
                    <th className="py-2">Python / JS Built-ins</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {DATA_STRUCTURE_COMPLEXITY.map((ds) => (
                    <tr key={ds.structure} className="hover:bg-slate-900/40">
                      <td className="py-2.5 pr-3 font-bold text-slate-100 whitespace-nowrap">{ds.structure}</td>
                      <td className="py-2.5 pr-3 font-mono-code text-cyan-200 whitespace-nowrap">{ds.access}</td>
                      <td className="py-2.5 pr-3 font-mono-code text-emerald-300 whitespace-nowrap">{ds.search}</td>
                      <td className="py-2.5 pr-3 font-mono-code text-slate-200 whitespace-nowrap">{ds.insert}</td>
                      <td className="py-2.5 pr-3 font-mono-code text-slate-200 whitespace-nowrap">{ds.delete}</td>
                      <td className="py-2.5 pr-3 font-mono-code text-violet-300 whitespace-nowrap">{ds.space}</td>
                      <td className="py-2.5 text-slate-400">{ds.builtins}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Sheet 3: Pattern Recognition Decision Tree */}
          <section className="arcane-panel rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-emerald-400" />
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-100">
                3. Pattern Recognition Decision Tree
              </h2>
            </div>
            <div className="grid gap-2.5 md:grid-cols-2">
              {PATTERN_DECISION_TREE.map((b) => (
                <div key={b.usePattern} className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-cyan-300">IF: {b.ifYouSee}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-amber-300">→ {b.usePattern}</span>
                    <span className="rounded bg-slate-900 border border-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                      {b.anchorWorld}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{b.why}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Sheet 4: Sorting & Tree/Graph Traversals */}
          <section className="arcane-panel rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-400" />
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-100">
                4. Sorting &amp; Tree / Graph Traversal Quick Reference
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-violet-300">
                    <th className="py-2 pr-3">Algorithm</th>
                    <th className="py-2 pr-3">Time</th>
                    <th className="py-2 pr-3">Space</th>
                    <th className="py-2 pr-3">Best For</th>
                    <th className="py-2">Key Gotcha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {SORTING_AND_TRAVERSAL_REF.map((r) => (
                    <tr key={r.name} className="hover:bg-slate-900/40">
                      <td className="py-2.5 pr-3 font-bold text-slate-100 whitespace-nowrap">{r.name}</td>
                      <td className="py-2.5 pr-3 font-mono-code text-emerald-300 whitespace-nowrap">{r.time}</td>
                      <td className="py-2.5 pr-3 font-mono-code text-cyan-200 whitespace-nowrap">{r.space}</td>
                      <td className="py-2.5 pr-3 text-slate-300">{r.bestFor}</td>
                      <td className="py-2.5 text-amber-200/90">{r.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Sheet 5: Core Interview Algorithm Templates */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-cyan-400" />
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-100">
                5. Core Algorithm Templates (Side-by-Side Python 3 + JavaScript)
              </h2>
            </div>
            <div className="space-y-4">
              {CORE_INTERVIEW_TEMPLATES.map((tpl) => (
                <div key={tpl.id} className="arcane-panel rounded-2xl p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-100">{tpl.title}</h3>
                      <p className="text-xs text-slate-400">{tpl.whenToUse}</p>
                    </div>
                    <span className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono-code text-[10px] text-emerald-300">
                      {tpl.complexity}
                    </span>
                  </div>
                  <div className="grid gap-3 lg:grid-cols-2">
                    <div className="rounded-xl border border-cyan-500/25 bg-[#060a13] p-3">
                      <div className="mb-1.5 text-[10px] font-bold uppercase text-cyan-400">Python 3</div>
                      <pre className="overflow-x-auto font-mono-code text-[11px] leading-relaxed text-cyan-100">
                        {tpl.python}
                      </pre>
                    </div>
                    <div className="rounded-xl border border-amber-500/25 bg-[#0a0906] p-3">
                      <div className="mb-1.5 text-[10px] font-bold uppercase text-amber-400">JavaScript</div>
                      <pre className="overflow-x-auto font-mono-code text-[11px] leading-relaxed text-amber-100">
                        {tpl.javascript}
                      </pre>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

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

      {/* TAB 2: PATTERN GRIMOIRE (with Study Mode View All + Side-by-Side Python & JS) */}
      {tab === 'grimoire' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/25 bg-cyan-500/8 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-cyan-100">
              <Eye className="h-4 w-4 text-cyan-400 shrink-0" />
              <span>
                <strong>Study Mode:</strong> Browse all {ALL_WORLDS.length} canonical patterns freely for interview prep, or switch off to view only Worlds you&apos;ve conquered.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1.5 font-semibold text-cyan-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={studyModeAll}
                  onChange={(e) => setStudyModeAll(e.target.checked)}
                  className="accent-cyan-400"
                />
                Study Mode (View All 21)
              </label>
              <label className="flex items-center gap-1.5 font-semibold text-amber-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sideBySideGrimoire}
                  onChange={(e) => setSideBySideGrimoire(e.target.checked)}
                  className="accent-amber-400"
                />
                Side-by-Side Py + JS
              </label>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {ALL_WORLDS.filter((w) => {
              if (!search.trim()) return true;
              const q = search.toLowerCase();
              return (
                w.name.toLowerCase().includes(q) ||
                w.grimoire.patternName.toLowerCase().includes(q) ||
                w.grimoire.coreInvariant.toLowerCase().includes(q)
              );
            }).map((w) => {
              const p = worldProgress[w.id];
              const conquered = Boolean(p && (p.stage1Cleared || p.stage2Cleared || p.stage3Cleared));
              const visible = conquered || studyModeAll;
              const g = w.grimoire;

              return (
                <div key={w.id} className="arcane-panel rounded-2xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                        <span>{w.name}</span>
                        {!conquered && studyModeAll && (
                          <span className="rounded bg-cyan-500/15 border border-cyan-400/30 px-1.5 py-0.5 text-[9px] text-cyan-200">
                            STUDY PREVIEW
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-100">{g.patternName}</h3>
                      <p className="text-xs text-slate-400">{g.tagline}</p>
                    </div>
                    <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 font-mono-code text-[10px] text-emerald-300 shrink-0">
                      {g.complexity.time}
                    </span>
                  </div>

                  {!visible ? (
                    <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-xs text-slate-500">
                      <Lock className="h-4 w-4" /> Complete any stage in <strong>{w.name}</strong> (or toggle Study Mode above) to view this Pattern Rune Card.
                    </div>
                  ) : (
                    <>
                      <div className="text-xs text-slate-200">
                        <strong className="text-amber-300">Core Invariant:</strong>{' '}
                        <InlineMarkdown text={g.coreInvariant} />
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
                      {sideBySideGrimoire ? (
                        <div className="grid gap-2 sm:grid-cols-2">
                          <div className="rounded-xl border border-cyan-500/25 bg-[#060a13] p-2.5">
                            <div className="mb-1 text-[10px] font-bold uppercase text-cyan-400">Python 3</div>
                            <pre className="overflow-x-auto font-mono-code text-[10.5px] text-cyan-100">
                              {g.template.python.trim()}
                            </pre>
                          </div>
                          <div className="rounded-xl border border-amber-500/25 bg-[#0a0906] p-2.5">
                            <div className="mb-1 text-[10px] font-bold uppercase text-amber-400">JavaScript</div>
                            <pre className="overflow-x-auto font-mono-code text-[10.5px] text-amber-100">
                              {g.template.javascript.trim()}
                            </pre>
                          </div>
                        </div>
                      ) : (
                        <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-[#060911] p-3 font-mono-code text-[11px] text-cyan-200">
                          {g.template[preferredLanguage]}
                        </pre>
                      )}
                      <div className="text-[11px] text-rose-300">
                        <strong>Watch out:</strong> <InlineMarkdown text={g.pitfalls.join(' • ')} />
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
