import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Sparkles, X } from 'lucide-react';
import { ActId } from '../types/game';
import { ACT_STORIES } from '../content/storyCampaign';

interface Props {
  act: ActId | null;
  onClose: () => void;
}

export const StoryDialogueModal: React.FC<Props> = ({ act, onClose }) => {
  useEffect(() => {
    if (act === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [act, onClose]);

  if (act === null) return null;
  const chapter = ACT_STORIES[act];
  if (!chapter) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="arcane-panel relative w-full max-w-2xl overflow-hidden rounded-2xl border border-cyan-400/40 shadow-2xl"
      >
        {/* Illustrated Act Biome Banner */}
        <div className="relative h-48 sm:h-56 w-full overflow-hidden bg-slate-950">
          <img
            src={chapter.bannerArt}
            alt={chapter.biomeName}
            className="h-full w-full object-cover opacity-85"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080d18] via-[#080d18]/40 to-transparent" />
          <button
            onClick={onClose}
            className="absolute right-3 top-3 rounded-lg bg-black/60 p-1.5 text-slate-300 hover:bg-black/80 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-3 left-5 right-5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-black/60 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-amber-300 backdrop-blur-md">
              <BookOpen className="h-3 w-3" /> {chapter.biomeName}
            </div>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white drop-shadow">
              {chapter.chapterTitle}
            </h2>
          </div>
        </div>

        {/* Dialogue Beats */}
        <div className="p-5 space-y-4">
          {/* Aetheris Speech */}
          <div className="flex items-start gap-3.5">
            <img
              src={chapter.speakerPortrait}
              alt={chapter.speakerName}
              className="h-14 w-14 shrink-0 rounded-xl border border-cyan-400/50 object-cover bg-slate-900 arcane-glow-cyan"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold text-cyan-200">{chapter.speakerName}</span>
                <span className="text-[11px] text-slate-400">— {chapter.speakerTitle}</span>
              </div>
              {chapter.openingLines.map((line, i) => (
                <p key={i} className="text-sm leading-relaxed text-slate-200">
                  “{line}”
                </p>
              ))}
            </div>
          </div>

          {/* Bit Companion Quip */}
          <div className="flex items-start gap-3 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3">
            <img
              src="./art/companion-bit.jpg"
              alt="Bit"
              className="h-11 w-11 shrink-0 rounded-xl border border-amber-400/50 object-cover bg-slate-900"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <div className="text-xs leading-relaxed text-amber-100">
              <span className="font-bold text-amber-300">Bit (Syntax Familiar): </span>
              {chapter.bitQuip}
            </div>
          </div>

          {/* Mission Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs text-emerald-300">
              <Sparkles className="h-4 w-4" />
              <span>
                <strong>Objective:</strong> {chapter.missionGoal}
              </span>
            </div>
            <button
              onClick={onClose}
              className="rounded-xl border border-cyan-400/60 bg-gradient-to-r from-cyan-500/30 to-emerald-500/30 px-5 py-2 text-xs font-bold text-white hover:brightness-110 arcane-glow-cyan cursor-pointer"
            >
              Begin Chapter →
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
