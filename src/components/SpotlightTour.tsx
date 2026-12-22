import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react';

export interface TourStep {
  target: string; // matches [data-tour="..."]
  title: string;
  body: string;
  tip: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    target: 'language',
    title: '1. Pick Your Coding Language',
    body: 'Switch between Python 3 (WebAssembly) and JavaScript (Web Worker) anytime. All 44 coding bosses, starter templates, hints, and syntax cards adapt instantly.',
    tip: 'Both run 100% locally in your browser — no login or server needed.',
  },
  {
    target: 'next-quest',
    title: '2. Follow Your Current Mission',
    body: 'Never wonder what to click next! This mission tracker always tells you the exact next stage or World to tackle — from Basics Forge all the way to the Singularity.',
    tip: 'Click "Start Step 1: Visual Lab" (or your current active stage CTA) whenever you return.',
  },
  {
    target: 'citadel',
    title: '3. Explore the 3D Arcane Citadel',
    body: 'Each glowing sky-island represents an Act of DSA mastery. Click any unlocked crystal monument directly in 3D, or scroll down to browse the full Act cards.',
    tip: 'You can toggle 3D: ULTRA / LITE in the top bar if you want lighter GPU usage.',
  },
  {
    target: 'modes',
    title: '4. Extra Practice & Review Modes',
    body: 'Start in Skill Tree to learn patterns step by step. Once you clear Act I, sharpen reflexes in Blitz 3D, practice timed Mock Interviews, inspect weak spots in Radar, and review auto-logged traps in Cheat Codex.',
    tip: 'The Cheat Codex fills automatically whenever you clear a World or hit a syntax nuance!',
  },
  {
    target: 'save-load',
    title: '5. Auto-Saved + Portable JSON Backup',
    body: 'Your XP, stars, code drafts, and Codex notes save automatically in your browser. Open Save / Load anytime to download a JSON backup, move to another computer, or reset.',
    tip: 'Need this refresher again? Click the "? Guide" button in the top bar anytime.',
  },
];

interface Props {
  active: boolean;
  onFinish: () => void;
}

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const SpotlightTour: React.FC<Props> = ({ active, onFinish }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<HighlightRect | null>(null);

  useEffect(() => {
    if (!active) {
      setStepIdx(0);
      return;
    }

    const step = TOUR_STEPS[stepIdx];
    const findVisibleTarget = (): HTMLElement | null => {
      const nodes = Array.from(
        document.querySelectorAll(`[data-tour="${step.target}"]`)
      ) as HTMLElement[];
      for (const node of nodes) {
        const r = node.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return node;
      }
      return nodes[0] || null;
    };

    const measure = () => {
      const el = findVisibleTarget();
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) {
        setRect(null);
        return;
      }
      const pad = 6;
      const top = Math.max(4, Math.min(window.innerHeight - 20, r.top - pad));
      const left = Math.max(4, r.left - pad);
      const width = Math.min(window.innerWidth - left - 4, r.width + pad * 2);
      const height = Math.min(window.innerHeight - top - 4, r.height + pad * 2);
      setRect({ top, left, width, height });
    };

    const el = findVisibleTarget();
    if (el) {
      const r = el.getBoundingClientRect();
      const stickyOffset = 76;
      if (r.top < stickyOffset || r.bottom > window.innerHeight - 24) {
        const targetY = window.scrollY + r.top - Math.max(stickyOffset, (window.innerHeight - r.height) / 2);
        window.scrollTo({ top: Math.max(0, targetY), behavior: 'auto' });
      }
    }

    measure();
    const raf = window.requestAnimationFrame(measure);
    const t1 = window.setTimeout(measure, 120);
    const t2 = window.setTimeout(measure, 360);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [active, stepIdx]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFinish();
      else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        if (stepIdx < TOUR_STEPS.length - 1) setStepIdx((i) => i + 1);
        else onFinish();
      } else if (e.key === 'ArrowLeft' && stepIdx > 0) {
        setStepIdx((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, stepIdx, onFinish]);

  const step = TOUR_STEPS[stepIdx];
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  // Smartly position tooltip card below or above the spotlight box without clipping viewport
  const cardWidth = Math.min(390, typeof window !== 'undefined' ? window.innerWidth - 24 : 390);
  let cardTop = 120;
  let cardLeft = typeof window !== 'undefined' ? (window.innerWidth - cardWidth) / 2 : 24;

  if (rect && typeof window !== 'undefined') {
    const spaceBelow = window.innerHeight - (rect.top + rect.height);
    const preferBelow = spaceBelow >= 240;
    cardTop = preferBelow
      ? Math.min(window.innerHeight - 245, rect.top + rect.height + 14)
      : Math.max(16, rect.top - 235);
    cardLeft = Math.max(
      12,
      Math.min(window.innerWidth - cardWidth - 12, rect.left + rect.width / 2 - cardWidth / 2)
    );
  }

  return (
    <AnimatePresence>
      {active && (
        <div className="fixed inset-0 z-[70] pointer-events-auto">
          {/* Backdrop click shield (when no spotlight box found) */}
          {!rect && (
            <div
              className="fixed inset-0 bg-slate-950/80 backdrop-blur-[2px]"
              onClick={onFinish}
            />
          )}

          {/* Crisp Spotlight Cutout Ring */}
          {rect && (
            <motion.div
              animate={{
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 28 }}
              style={{
                boxShadow: '0 0 0 9999px rgba(4, 8, 18, 0.78), 0 0 28px rgba(34, 211, 238, 0.55)',
              }}
              className="fixed rounded-2xl border-2 border-cyan-400 pointer-events-none"
            />
          )}

          {/* Bit's Floating Tooltip Card */}
          <motion.div
            key={stepIdx}
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6 }}
            style={{ top: cardTop, left: cardLeft, width: cardWidth }}
            className="fixed rounded-2xl border border-cyan-400/55 bg-[#0a1226]/98 p-4 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="./art/companion-bit.jpg"
                  alt="Bit"
                  className="h-9 w-9 shrink-0 rounded-xl border border-cyan-400/60 object-cover bg-slate-900"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                    <Sparkles className="h-3 w-3" /> Bit&apos;s Tour • {stepIdx + 1} / {TOUR_STEPS.length}
                  </div>
                  <h3 className="font-display text-sm font-bold text-white">{step.title}</h3>
                </div>
              </div>
              <button
                onClick={onFinish}
                aria-label="Close tour"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-slate-200">{step.body}</p>

            <div className="mt-2.5 rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200/95">
              <strong>Tip:</strong> {step.tip}
            </div>

            {/* Step Dots + Controls */}
            <div className="mt-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {TOUR_STEPS.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setStepIdx(idx)}
                    aria-label={`Go to tour step ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === stepIdx ? 'w-5 bg-cyan-400' : 'w-1.5 bg-slate-700 hover:bg-slate-500'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                {stepIdx > 0 ? (
                  <button
                    onClick={() => setStepIdx((i) => i - 1)}
                    className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
                  >
                    <ArrowLeft className="h-3 w-3" /> Back
                  </button>
                ) : (
                  <button
                    onClick={onFinish}
                    className="rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-slate-400 hover:text-white cursor-pointer"
                  >
                    Skip
                  </button>
                )}

                <button
                  onClick={() => {
                    if (isLast) onFinish();
                    else setStepIdx((i) => i + 1);
                  }}
                  className="flex items-center gap-1 rounded-lg border border-cyan-400/60 bg-cyan-500/25 px-3 py-1.5 text-[11px] font-bold text-cyan-100 hover:bg-cyan-500/35 cursor-pointer"
                >
                  {isLast ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" /> Done
                    </>
                  ) : (
                    <>
                      Next <ArrowRight className="h-3 w-3" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
