import React from 'react';
import { BookOpen, Github, HelpCircle, MessageSquare, Shield, Sparkles } from 'lucide-react';
import { LegalDocType } from './LegalModal';

interface Props {
  onOpenGuide: () => void;
  onOpenCodex: () => void;
  onOpenLegal: (doc: Exclude<LegalDocType, null>) => void;
}

export const Footer: React.FC<Props> = ({ onOpenGuide, onOpenCodex, onOpenLegal }) => {
  return (
    <footer className="mt-10 border-t border-cyan-500/15 bg-[#060912]/90 text-xs text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-500/35 bg-cyan-500/10">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            </div>
            <div>
              <span className="font-display text-sm font-bold text-slate-200 tracking-wider">
                LEET<span className="text-cyan-400">GAME</span>
              </span>
              <span className="ml-2 text-[11px] text-slate-500">
                Arcane Circuitry • Free Client-Side 3D DSA Trainer
              </span>
            </div>
          </div>

          <nav aria-label="Footer Navigation" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium">
            <button
              onClick={onOpenGuide}
              className="inline-flex items-center gap-1 text-slate-300 hover:text-cyan-300 transition cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5" /> Help &amp; Guide
            </button>
            <button
              onClick={onOpenCodex}
              className="inline-flex items-center gap-1 text-slate-300 hover:text-amber-300 transition cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" /> Cheat Sheets
            </button>
            <a
              href="#privacy"
              onClick={(e) => {
                e.preventDefault();
                onOpenLegal('privacy');
              }}
              className="inline-flex items-center gap-1 text-slate-300 hover:text-emerald-300 transition"
            >
              <Shield className="h-3.5 w-3.5" /> Privacy Policy
            </a>
            <a
              href="#terms"
              onClick={(e) => {
                e.preventDefault();
                onOpenLegal('terms');
              }}
              className="text-slate-300 hover:text-cyan-300 transition"
            >
              Terms of Service
            </a>
            <a
              href="https://github.com/anil0225/LEETGAME"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-slate-300 hover:text-white transition"
            >
              <Github className="h-3.5 w-3.5" /> GitHub
            </a>
            <a
              href="https://github.com/anil0225/LEETGAME/issues"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-slate-300 hover:text-cyan-300 transition"
            >
              <MessageSquare className="h-3.5 w-3.5" /> Feedback
            </a>
          </nav>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-3 text-[11px] text-slate-500">
          <p>
            Independent DSA &amp; coding interview trainer; not affiliated with or endorsed by LeetCode LLC.
          </p>
          <p>
            Runs 100% locally in your browser (Python 3 WASM + JavaScript Web Worker) • Built by{' '}
            <a
              href="https://github.com/anil0225"
              target="_blank"
              rel="noreferrer"
              className="text-slate-300 hover:text-cyan-300 underline"
            >
              Anil Tallapudi
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};
