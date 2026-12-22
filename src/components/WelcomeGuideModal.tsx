import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  Cpu,
  Eye,
  GraduationCap,
  HelpCircle,
  Shield,
  Sparkles,
  Swords,
  Target,
  Timer,
  X,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { sfx } from '../lib/audio';

export type StarterTrack = 'beginner' | 'patterns' | 'interview';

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
            {/* Compact Header Banner with Aetheris & Bit */}
            <div className="relative shrink-0 border-b border-cyan-500/25 bg-gradient-to-r from-cyan-500/15 via-slate-900/90 to-amber-500/15 px-4 py-3.5 sm:px-5 sm:py-4">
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
                    className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl border-2 border-cyan-400/70 object-cover shadow-lg bg-slate-900"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <img
                    src="./art/companion-bit.jpg"
                    alt="Bit Familiar"
                    className="h-10 w-10 mt-1.5 rounded-xl border-2 border-amber-400/70 object-cover shadow-lg bg-slate-900"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-cyan-200">
                    <Sparkles className="h-3 w-3" /> Welcome to LeetGame • How to Navigate
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-tight">
                    Master 21 Core Coding Interview Patterns — One World at a Time
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-300">
                    Every World follows the same 3-step loop: <strong>See It</strong> → <strong>Diagnose It</strong> → <strong>Shatter 3 Shields</strong>.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4 space-y-3.5">
              {/* 1. Core 3-Step Mastery Loop */}
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded-xl border border-cyan-500/30 bg-slate-950/75 p-2.5 sm:p-3 space-y-0.5">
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

                <div className="rounded-xl border border-amber-500/30 bg-slate-950/75 p-2.5 sm:p-3 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                    <span className="flex h-4 w-4 items-center justify-center rounded bg-amber-500/20 font-mono-code text-[10px]">
                      2
                    </span>
                    <Cpu className="h-3.5 w-3.5" /> Tactical Loadout
                  </div>
                  <p className="text-[11px] leading-snug text-slate-300">
                    Diagnose problem constraints (<code>N ≤ 10^5</code>) to pick the right pattern &amp; Big-O on sight.
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/30 bg-slate-950/75 p-2.5 sm:p-3 space-y-0.5">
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

              {/* 2. Pick Language */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5">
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

              {/* 3. Pick Starting Path */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-100">Step 2 — Where Would You Like to Start?</div>
                  <span className="hidden sm:inline text-[11px] text-slate-400">All modes remain accessible anytime</span>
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
                        className={`text-left rounded-xl border p-3 transition cursor-pointer flex flex-col justify-between gap-1.5 ${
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

              {/* Quick Map of Extra Modes */}
              <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 px-3.5 py-2 text-[11px] text-slate-300 flex flex-wrap items-center gap-x-3.5 gap-y-1">
                <span className="font-bold text-slate-200 flex items-center gap-1">
                  <HelpCircle className="h-3.5 w-3.5 text-cyan-400" /> Modes:
                </span>
                <span>
                  <strong className="text-amber-300">Cheat Codex</strong> = syntax &amp; traps
                </span>
                <span>
                  <strong className="text-rose-300">Blitz 3D</strong> = 60s reflex drill
                </span>
                <span>
                  <strong className="text-emerald-300">Radar</strong> = weak-spot tracker
                </span>
              </div>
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
