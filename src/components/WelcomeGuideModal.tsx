import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Compass,
  Cpu,
  Eye,
  GraduationCap,
  HelpCircle,
  Keyboard,
  Shield,
  Sparkles,
  Swords,
  Target,
  Timer,
  Wrench,
  X,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { sfx } from '../lib/audio';

export type StarterTrack = 'beginner' | 'patterns' | 'interview';
type HelpTab = 'start' | 'faq' | 'profiler' | 'shortcuts';

interface Props {
  open: boolean;
  onClose: () => void;
  onStartTrack: (track: StarterTrack) => void;
  onStartTour: () => void;
}

const TRACKS: {
  id: StarterTrack;
  badge: string;
  title: string;
  subtitle: string;
  destination: string;
  accent: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'beginner',
    badge: 'Recommended First',
    title: 'Starting Fresh',
    subtitle: 'Build intuition from scratch: warm up syntax, loops, and Hash Maps step by step.',
    destination: 'Launches Act 0: Basics Forge (Visual Lab)',
    accent: 'border-cyan-400/60 bg-cyan-500/12 text-cyan-200',
    icon: <GraduationCap className="h-5 w-5 text-cyan-300" />,
  },
  {
    id: 'patterns',
    badge: 'Know Coding Basics',
    title: 'Master DSA Patterns',
    subtitle: 'Skip the syntax warm-up and dive straight into Two Sum, Sliding Window & 17 core patterns.',
    destination: 'Launches Act I: Arrays & Hashing',
    accent: 'border-amber-400/55 bg-amber-500/12 text-amber-200',
    icon: <Target className="h-5 w-5 text-amber-300" />,
  },
  {
    id: 'interview',
    badge: 'Experienced / Cramming',
    title: 'Interview Crucible',
    subtitle: 'Jump right into timed blind mocks, Boss-Skip challenges, Fog Gauntlets & Big-O profiling.',
    destination: 'Launches Timed Mock Interview Mode',
    accent: 'border-violet-400/55 bg-violet-500/12 text-violet-200',
    icon: <Timer className="h-5 w-5 text-violet-300" />,
  },
];

export const WelcomeGuideModal: React.FC<Props> = ({
  open,
  onClose,
  onStartTrack,
  onStartTour,
}) => {
  const { preferredLanguage, setLanguage, starterTrack = 'beginner', soundEnabled } = useGameStore();
  const [selectedTrack, setSelectedTrack] = useState<StarterTrack>(starterTrack);
  const [activeTab, setActiveTab] = useState<HelpTab>('start');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-2.5 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="arcane-panel relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl border border-cyan-400/45 bg-[#090f1f]/98 shadow-2xl overflow-hidden"
          >
            {/* Compact Header + Help Center Tabs */}
            <div className="relative shrink-0 border-b border-cyan-500/25 bg-gradient-to-r from-cyan-500/15 via-slate-900/90 to-amber-500/15 px-4 pt-3.5 pb-2.5 sm:px-5 sm:pt-4 space-y-2.5">
              <button
                onClick={onClose}
                aria-label="Close guide"
                className="absolute right-3.5 top-3.5 rounded-xl border border-slate-700 bg-slate-900/80 p-1.5 text-slate-400 hover:border-cyan-400/50 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-3.5 pr-8">
                <div className="flex -space-x-2.5 shrink-0">
                  <img
                    src="./art/companion-aetheris.jpg"
                    alt="Archivist Aetheris"
                    className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl border-2 border-cyan-400/70 object-cover shadow-lg bg-slate-900"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <img
                    src="./art/companion-bit.jpg"
                    alt="Bit Familiar"
                    className="h-9 w-9 mt-1.5 rounded-xl border-2 border-amber-400/70 object-cover shadow-lg bg-slate-900"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-cyan-200">
                    <Sparkles className="h-3 w-3" /> Help Center &amp; Quick Start
                  </div>
                  <h2 className="font-display text-base sm:text-xl font-bold text-white leading-tight">
                    Master 21 Core Coding Interview Patterns — One World at a Time
                  </h2>
                </div>
              </div>

              {/* Help Center Tab Strip */}
              <div className="flex overflow-x-auto no-scrollbar gap-1.5 pt-0.5 text-[11px] font-bold">
                {(
                  [
                    { id: 'start', label: 'Start Here', icon: Compass },
                    { id: 'faq', label: 'Scoring & FAQ', icon: HelpCircle },
                    { id: 'profiler', label: 'Big-O Profiler', icon: Activity },
                    { id: 'shortcuts', label: 'Shortcuts & 3D', icon: Keyboard },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        sfx.click(soundEnabled);
                        setActiveTab(t.id);
                      }}
                      className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 transition cursor-pointer ${
                        active
                          ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                          : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 sm:px-5 sm:py-3.5 space-y-3">
              {/* TAB 1: START HERE */}
              {activeTab === 'start' && (
                <>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="rounded-xl border border-cyan-500/30 bg-slate-950/75 p-2.5 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                        <span className="flex h-4 w-4 items-center justify-center rounded bg-cyan-500/20 font-mono-code text-[10px]">
                          1
                        </span>
                        <Eye className="h-3.5 w-3.5" /> Visual Lab
                      </div>
                      <p className="text-[11px] leading-snug text-slate-300">
                        Manipulate live 3D arrays, windows, trees &amp; graphs so the invariant clicks before coding.
                      </p>
                    </div>

                    <div className="rounded-xl border border-amber-500/30 bg-slate-950/75 p-2.5 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                        <span className="flex h-4 w-4 items-center justify-center rounded bg-amber-500/20 font-mono-code text-[10px]">
                          2
                        </span>
                        <Cpu className="h-3.5 w-3.5" /> Tactical Loadout
                      </div>
                      <p className="text-[11px] leading-snug text-slate-300">
                        Diagnose constraints (<code>N ≤ 10^5</code>) to pick the right pattern &amp; Big-O on sight.
                      </p>
                    </div>

                    <div className="rounded-xl border border-emerald-500/30 bg-slate-950/75 p-2.5 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                        <span className="flex h-4 w-4 items-center justify-center rounded bg-emerald-500/20 font-mono-code text-[10px]">
                          3
                        </span>
                        <Shield className="h-3.5 w-3.5" /> 3-Shield Coding Boss
                      </div>
                      <p className="text-[11px] leading-snug text-slate-300">
                        Code in <strong>Python 3</strong> or <strong>JS</strong> to break Correctness, Edge Cases &amp; Big-O Scale shields.
                      </p>
                    </div>
                  </div>

                  {/* Step 1: Pick Language */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2">
                    <div>
                      <div className="text-xs font-bold text-slate-100">Step 1 — Choose Your Coding Language</div>
                      <div className="text-[11px] text-slate-400">
                        Switch anytime in the top bar. Runs 100% locally in your browser.
                      </div>
                    </div>
                    <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 p-0.5 font-mono-code text-xs">
                      <button
                        onClick={() => {
                          sfx.click(soundEnabled);
                          setLanguage('python');
                        }}
                        className={`rounded-lg px-3 py-1 font-bold transition cursor-pointer ${
                          preferredLanguage === 'python'
                            ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Python 3
                      </button>
                      <button
                        onClick={() => {
                          sfx.click(soundEnabled);
                          setLanguage('javascript');
                        }}
                        className={`rounded-lg px-3 py-1 font-bold transition cursor-pointer ${
                          preferredLanguage === 'javascript'
                            ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        JavaScript
                      </button>
                    </div>
                  </div>

                  {/* Step 2: Pick Starting Track */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-slate-100">Step 2 — Where Would You Like to Start?</div>
                      <span className="hidden sm:inline text-[11px] text-slate-400">All modes stay accessible anytime</span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {TRACKS.map((t) => {
                        const active = selectedTrack === t.id;
                        return (
                          <button
                            key={t.id}
                            onClick={() => {
                              sfx.click(soundEnabled);
                              setSelectedTrack(t.id);
                            }}
                            className={`text-left rounded-xl border p-2.5 transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                              active
                                ? `${t.accent} ring-2 ring-cyan-400/40 shadow-lg`
                                : 'border-slate-800 bg-slate-950/65 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-1.5">
                                {t.icon}
                                <span className="rounded-full border border-current/30 bg-slate-950/60 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                                  {t.badge}
                                </span>
                              </div>
                              <div className="font-display text-sm font-bold text-white">{t.title}</div>
                              <p className="text-[11px] leading-snug text-slate-300">{t.subtitle}</p>
                            </div>
                            <div className="pt-1 border-t border-slate-800/80 text-[10px] font-mono-code text-cyan-300/90">
                              → {t.destination}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: SCORING, STARS & RUST FAQ */}
              {activeTab === 'faq' && (
                <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-amber-500/30 bg-slate-950/75 p-3.5 space-y-1">
                    <div className="font-bold text-amber-300">How do Stars (★★★) &amp; Hints work?</div>
                    <p className="text-slate-300 leading-relaxed">
                      <strong>3★</strong> = 0 hints used. <strong>2★</strong> = Tiers 1–2 (Signal / Invariant).{' '}
                      <strong>1★</strong> = Tier 3 (Skeleton). The <strong>Syntax</strong> tab is always{' '}
                      <strong>0★ penalty</strong>—check Python/JS idioms freely!
                    </p>
                  </div>
                  <div className="rounded-xl border border-cyan-500/30 bg-slate-950/75 p-3.5 space-y-1">
                    <div className="font-bold text-cyan-300">What is Tier-4 Study Mode &amp; Re-Forge?</div>
                    <p className="text-slate-300 leading-relaxed">
                      If you reveal the full Tier-4 reference solution, you enter Study Mode so you can understand why it works. Click <strong>Seal &amp; Re-Forge</strong> to reset the editor and solve it cleanly from memory to earn your official clear.
                    </p>
                  </div>
                  <div className="rounded-xl border border-orange-500/30 bg-slate-950/75 p-3.5 space-y-1">
                    <div className="font-bold text-orange-300">What is FSRS Spaced-Repetition Rust?</div>
                    <p className="text-slate-300 leading-relaxed">
                      Mastered Worlds gradually accumulate &ldquo;Rust&rdquo; over days based on memory stability. Completing a quick Visual Lab, Diagnosis, or Boss rematch polishes the World back to 0% Rust and extends its stability interval.
                    </p>
                  </div>
                  <div className="rounded-xl border border-rose-500/30 bg-slate-950/75 p-3.5 space-y-1">
                    <div className="font-bold text-rose-300">What are Fog Gauntlets &amp; Boss Skip?</div>
                    <p className="text-slate-300 leading-relaxed">
                      Each Act ends with a blind <strong>Fog Gauntlet</strong> where pattern labels are hidden—just like a real interview! Already know a pattern? Use <strong>Boss Skip</strong> on any unlocked World card to jump straight to Stage 3.
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 3: SHIELD III BIG-O PROFILER GUIDE */}
              {activeTab === 'profiler' && (
                <div className="space-y-2.5 text-xs">
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/8 p-3 space-y-1">
                      <div className="font-bold text-cyan-300">Shield I — Correctness</div>
                      <p className="text-slate-300 leading-relaxed">
                        Verifies core functional examples and canonical cases to confirm your algorithm logic produces exact outputs.
                      </p>
                    </div>
                    <div className="rounded-xl border border-amber-500/35 bg-amber-500/8 p-3 space-y-1">
                      <div className="font-bold text-amber-300">Shield II — Edge Cases</div>
                      <p className="text-slate-300 leading-relaxed">
                        Tests boundary traps: empty arrays, single elements, negatives, duplicates, skewed trees, and integer precision limits.
                      </p>
                    </div>
                    <div className="rounded-xl border border-violet-500/35 bg-violet-500/8 p-3 space-y-1">
                      <div className="font-bold text-violet-300">Shield III — Scale &amp; Big-O</div>
                      <p className="text-slate-300 leading-relaxed">
                        Runs your function across scaled input sizes (e.g., <code>N = 2.5k, 8.3k, 25k</code>) to empirically profile your time growth curve!
                      </p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-1.5">
                    <div className="font-bold text-emerald-300">Reading the Empirical Big-O Curve</div>
                    <p className="text-slate-300 leading-relaxed">
                      When your input grows by <code>3x</code>: an <strong>O(N)</strong> solution takes ~<code>3x</code> longer, while an <strong>O(N²)</strong> brute-force nested loop jumps by ~<code>9x</code> and gets blocked by Shield III! Check the <strong>Core Cheat Sheets → Input Constraint (N) → Big-O Map</strong> in the Cheat Codex to spot the target complexity before coding.
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 4: KEYBOARD SHORTCUTS & 3D / SAVE TROUBLESHOOTING */}
              {activeTab === 'shortcuts' && (
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-cyan-300">
                      <Keyboard className="h-4 w-4" /> Keyboard &amp; Camera Controls
                    </div>
                    <ul className="space-y-1.5 text-slate-300">
                      <li className="flex items-center justify-between gap-2">
                        <span>Strike Boss / Run Code</span>
                        <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono-code text-[10px] text-cyan-200">
                          Cmd / Ctrl + Enter
                        </kbd>
                      </li>
                      <li className="flex items-center justify-between gap-2">
                        <span>Close Active Modal or Tour</span>
                        <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono-code text-[10px] text-cyan-200">
                          Esc
                        </kbd>
                      </li>
                      <li className="flex items-center justify-between gap-2">
                        <span>Spotlight Tour Next / Back</span>
                        <kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono-code text-[10px] text-cyan-200">
                          ← / → / Enter
                        </kbd>
                      </li>
                      <li className="flex items-center justify-between gap-2">
                        <span>Inspect 3D Boss / Citadel</span>
                        <span className="font-mono-code text-[10px] text-amber-200">Click &amp; Drag 3D Canvas</span>
                      </li>
                    </ul>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-amber-300">
                      <Wrench className="h-4 w-4" /> 3D Performance &amp; Save Troubleshooting
                    </div>
                    <ul className="space-y-1.5 text-slate-300 leading-relaxed">
                      <li>
                        <strong>Fan spinning or low FPS?</strong> Click <strong>3D:ULTRA</strong> in the top bar (or mobile quick drawer) to switch to <strong>3D:LITE</strong>, disabling Bloom postprocessing while keeping crisp 3D rigs.
                      </li>
                      <li>
                        <strong>First Python run takes ~2–4s?</strong> That&apos;s Pyodide WASM initializing once in your browser cache; subsequent runs execute in milliseconds.
                      </li>
                      <li>
                        <strong>Switching computers?</strong> Open <strong>Save / Load</strong> → <strong>Download .json</strong> and upload it on any device.
                      </li>
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* Pinned Above-the-Fold Footer CTAs */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800 bg-slate-950/90 px-4 py-3 sm:px-5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    sfx.click(soundEnabled);
                    onStartTour();
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 transition cursor-pointer"
                >
                  <Compass className="h-4 w-4" /> Take 30s Interactive Tour
                </button>
                <button
                  onClick={onClose}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                >
                  Explore Map First
                </button>
              </div>

              <button
                onClick={() => {
                  sfx.click(soundEnabled);
                  onStartTrack(selectedTrack);
                }}
                className="flex items-center gap-2 rounded-xl border border-emerald-400/60 bg-gradient-to-r from-cyan-500/35 to-emerald-500/35 px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold text-white hover:brightness-110 arcane-glow-cyan transition cursor-pointer"
              >
                <Swords className="h-4 w-4" />
                Launch Selected Path
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
