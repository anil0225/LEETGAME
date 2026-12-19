import React from 'react';
import { Activity, BookOpen, Flame, HelpCircle, Map as MapIcon, Save, Sparkles, Star, Timer, Volume2, VolumeX, Zap } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { ALL_WORLDS } from '../content/curriculum';

export type AppView = 'map' | 'world' | 'codex' | 'blitz' | 'interview' | 'radar';

interface Props {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenSettings: () => void;
  onOpenGuide: () => void;
}

export const TopBar: React.FC<Props> = ({
  activeView,
  onNavigate,
  onOpenSettings,
  onOpenGuide,
}) => {
  const {
    preferredLanguage,
    setLanguage,
    soundEnabled,
    toggleSound,
    fxQuality = 'ultra',
    toggleFxQuality,
    xp,
    streakDays,
    worldProgress,
    discoveredNuances,
  } = useGameStore();

  const clearedCount = ALL_WORLDS.filter((w) => worldProgress[w.id]?.stage3Cleared).length;
  const totalStars = ALL_WORLDS.reduce((acc, w) => acc + (worldProgress[w.id]?.stars || 0), 0);

  return (
    <header className="sticky top-0 z-40 border-b border-cyan-500/20 bg-[#070b14]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        {/* Brand */}
        <button
          onClick={() => onNavigate('map')}
          className="flex items-center gap-3 text-left group cursor-pointer"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/50 bg-gradient-to-br from-cyan-500/25 to-amber-500/20 arcane-glow-cyan">
            <Sparkles className="h-5 w-5 text-cyan-300 group-hover:rotate-12 transition-transform" />
          </div>
          <div>
            <div className="font-display text-lg font-bold tracking-wider text-slate-100">
              LEET<span className="text-cyan-400">GAME</span>
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-400/80">
              Arcane Circuitry • DSA Mastery
            </div>
          </div>
        </button>

        {/* Primary Nav */}
        <nav
          data-tour="modes"
          className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/70 p-1"
        >
          <button
            onClick={() => onNavigate('map')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              activeView === 'map' || activeView === 'world'
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" /> Skill Tree
          </button>
          <button
            onClick={() => onNavigate('blitz')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              activeView === 'blitz'
                ? 'bg-rose-500/25 text-rose-100 border border-rose-400/50'
                : 'text-rose-300/90 hover:text-rose-200'
            }`}
          >
            <Zap className="h-3.5 w-3.5 text-amber-400" /> Blitz 3D
          </button>
          <button
            onClick={() => onNavigate('interview')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              activeView === 'interview'
                ? 'bg-violet-500/25 text-violet-100 border border-violet-400/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Timer className="h-3.5 w-3.5 text-violet-400" /> Interview
          </button>
          <button
            onClick={() => onNavigate('radar')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              activeView === 'radar'
                ? 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/50'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="h-3.5 w-3.5 text-emerald-400" /> Radar
          </button>
          <button
            onClick={() => onNavigate('codex')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              activeView === 'codex'
                ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" /> Cheat Codex
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono-code text-[10px] text-amber-300">
              {discoveredNuances.length}
            </span>
          </button>
        </nav>

        {/* Right HUD Stats + Controls */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="hidden sm:flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-1.5 font-mono-code">
            <span className="text-cyan-300 font-semibold" title="Total XP">
              {xp} XP
            </span>
            <span className="text-slate-700">|</span>
            <span className="flex items-center gap-1 text-amber-300" title="Total Mastery Stars">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {totalStars}/{ALL_WORLDS.length * 3}
            </span>
            <span className="text-slate-700">|</span>
            <span className="text-emerald-300" title="Worlds Mastered">
              {clearedCount}/{ALL_WORLDS.length}
            </span>
            <span className="text-slate-700">|</span>
            <span className="flex items-center gap-1 text-orange-400" title="Daily Streak">
              <Flame className="h-3.5 w-3.5" /> {streakDays}d
            </span>
          </div>

          {/* Language Switcher */}
          <div
            data-tour="language"
            className="flex items-center rounded-xl border border-slate-800 bg-slate-950/80 p-0.5 font-mono-code text-[11px]"
          >
            <button
              onClick={() => setLanguage('python')}
              className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                preferredLanguage === 'python'
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Python
            </button>
            <button
              onClick={() => setLanguage('javascript')}
              className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                preferredLanguage === 'javascript'
                  ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              JS
            </button>
          </div>

          <button
            onClick={toggleFxQuality}
            title="Toggle 3D Bloom & Reflections (Ultra vs Lite performance mode)"
            className={`hidden md:flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono-code text-[11px] font-bold transition cursor-pointer ${
              fxQuality === 'ultra'
                ? 'border-violet-400/45 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25'
                : 'border-slate-800 bg-slate-950/80 text-slate-400 hover:text-slate-200'
            }`}
          >
            3D: {fxQuality === 'ultra' ? 'ULTRA' : 'LITE'}
          </button>

          <button
            onClick={toggleSound}
            title={soundEnabled ? 'Mute SFX' : 'Enable SFX'}
            className="rounded-xl border border-slate-800 bg-slate-950/80 p-2 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
          </button>
          <button
            onClick={onOpenGuide}
            title="How to Navigate LeetGame & Interactive Tour"
            className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:border-amber-400/70 hover:bg-amber-500/20 transition cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" /> Guide
          </button>
          <button
            data-tour="save-load"
            onClick={onOpenSettings}
            title="Save / Download or Upload JSON Progress"
            className="flex items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:border-cyan-400/60 hover:bg-cyan-500/20 transition cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" /> Save / Load
          </button>
        </div>
      </div>
    </header>
  );
};
