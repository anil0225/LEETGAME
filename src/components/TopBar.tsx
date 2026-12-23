import React, { useState } from 'react';
import {
  Activity,
  BookOpen,
  Flame,
  HelpCircle,
  Map as MapIcon,
  Save,
  SlidersHorizontal,
  Sparkles,
  Star,
  Timer,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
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

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const clearedCount = ALL_WORLDS.filter((w) => worldProgress[w.id]?.stage3Cleared).length;
  const totalStars = ALL_WORLDS.reduce((acc, w) => acc + (worldProgress[w.id]?.stars || 0), 0);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-cyan-500/20 bg-[#070b14]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl 2xl:max-w-[1480px] items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3">
          {/* Brand */}
          <button
            onClick={() => onNavigate('map')}
            className="flex items-center gap-2 sm:gap-3 text-left group cursor-pointer shrink-0"
          >
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-cyan-400/50 bg-gradient-to-br from-cyan-500/25 to-amber-500/20 arcane-glow-cyan">
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-300 group-hover:rotate-12 transition-transform" />
            </div>
            <div>
              <div className="font-display text-base sm:text-lg font-bold tracking-wider text-slate-100 leading-tight">
                LEET<span className="text-cyan-400">GAME</span>
              </div>
              <div className="hidden 2xl:block text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-400/80">
                Arcane Circuitry • DSA Mastery
              </div>
            </div>
          </button>

          {/* Desktop Primary Nav */}
          <nav
            data-tour="modes"
            className="hidden md:flex items-center gap-0.5 lg:gap-1 2xl:gap-1.5 rounded-xl border border-slate-800 bg-slate-950/70 p-1 shrink-0"
          >
            <button
              onClick={() => onNavigate('map')}
              className={`flex items-center gap-1 lg:gap-1.5 rounded-lg px-2 lg:px-2.5 2xl:px-3 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                activeView === 'map' || activeView === 'world'
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden lg:inline">Skill Tree</span>
              <span className="lg:hidden">Map</span>
            </button>
            <button
              onClick={() => onNavigate('blitz')}
              className={`flex items-center gap-1 lg:gap-1.5 rounded-lg px-2 lg:px-2.5 2xl:px-3 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                activeView === 'blitz'
                  ? 'bg-rose-500/25 text-rose-100 border border-rose-400/50'
                  : 'text-rose-300/90 hover:text-rose-200'
              }`}
            >
              <Zap className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span className="hidden lg:inline">Blitz 3D</span>
              <span className="lg:hidden">Blitz</span>
            </button>
            <button
              onClick={() => onNavigate('interview')}
              className={`flex items-center gap-1 lg:gap-1.5 rounded-lg px-2 lg:px-2.5 2xl:px-3 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                activeView === 'interview'
                  ? 'bg-violet-500/25 text-violet-100 border border-violet-400/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Timer className="h-3.5 w-3.5 text-violet-400 shrink-0" />
              <span className="hidden lg:inline">Interview</span>
              <span className="lg:hidden">Mock</span>
            </button>
            <button
              onClick={() => onNavigate('radar')}
              className={`flex items-center gap-1 lg:gap-1.5 rounded-lg px-2 lg:px-2.5 2xl:px-3 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                activeView === 'radar'
                  ? 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity className="h-3.5 w-3.5 text-emerald-400 shrink-0" /> Radar
            </button>
            <button
              onClick={() => onNavigate('codex')}
              className={`flex items-center gap-1 lg:gap-1.5 rounded-lg px-2 lg:px-2.5 2xl:px-3 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                activeView === 'codex'
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden xl:inline">Cheat Codex</span>
              <span className="xl:hidden">Codex</span>
              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono-code text-[10px] text-amber-300">
                {discoveredNuances.length}
              </span>
            </button>
          </nav>

          {/* Right HUD Stats + Controls */}
          <div className="flex items-center gap-1.5 text-xs shrink-0">
            <div className="hidden xl:flex items-center gap-2 2xl:gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-2.5 2xl:px-3 py-1.5 font-mono-code whitespace-nowrap">
              <span className="text-cyan-300 font-semibold" title="Total XP">
                {xp} XP
              </span>
              <span className="text-slate-700">|</span>
              <span className="flex items-center gap-1 text-amber-300" title="Total Mastery Stars">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {totalStars}/{ALL_WORLDS.length * 3}
              </span>
              <span className="hidden 2xl:inline text-slate-700">|</span>
              <span className="hidden 2xl:inline text-emerald-300" title="Worlds Mastered">
                {clearedCount}/{ALL_WORLDS.length}
              </span>
              <span className="hidden 2xl:inline text-slate-700">|</span>
              <span className="hidden 2xl:flex items-center gap-1 text-orange-400" title="Daily Streak">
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
                className={`rounded-lg px-2 py-1 font-semibold transition cursor-pointer ${
                  preferredLanguage === 'python'
                    ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="xl:hidden">Py</span>
                <span className="hidden xl:inline">Python</span>
              </button>
              <button
                onClick={() => setLanguage('javascript')}
                className={`rounded-lg px-2 py-1 font-semibold transition cursor-pointer ${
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
              className={`hidden xl:flex items-center gap-1 rounded-xl border px-2 py-1.5 font-mono-code text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                fxQuality === 'ultra'
                  ? 'border-violet-400/45 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25'
                  : 'border-slate-800 bg-slate-950/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              3D:{fxQuality === 'ultra' ? 'ULTRA' : 'LITE'}
            </button>

            <button
              onClick={toggleSound}
              title={soundEnabled ? 'Mute SFX' : 'Enable SFX'}
              className="hidden md:flex rounded-xl border border-slate-800 bg-slate-950/80 p-1.5 lg:p-2 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200 cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
            </button>

            <button
              onClick={onOpenGuide}
              title="How to Navigate LeetGame & Interactive Tour"
              aria-label="Open Guide"
              className="flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/10 px-2 lg:px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:border-amber-400/70 hover:bg-amber-500/20 transition cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden lg:inline">Guide</span>
            </button>

            <button
              data-tour="save-load"
              onClick={onOpenSettings}
              title="Save / Download or Upload JSON Progress"
              aria-label="Save or Load Progress"
              className="flex items-center gap-1 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-2 lg:px-2.5 py-1.5 text-xs font-semibold text-cyan-200 hover:border-cyan-400/60 hover:bg-cyan-500/20 transition cursor-pointer whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden xl:inline">Save / Load</span>
              <span className="hidden sm:inline xl:hidden">Save</span>
            </button>

            {/* Mobile Quick Controls Toggle (Stats, 3D FX, Audio) */}
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle quick stats and settings"
              className="flex md:hidden items-center justify-center rounded-xl border border-slate-800 bg-slate-950/80 p-1.5 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <SlidersHorizontal className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Expandable Stats & Preferences Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800/80 bg-[#080e1c]/98 px-3 py-3 space-y-2.5">
            <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 p-2 text-center font-mono-code text-[11px]">
              <div>
                <div className="text-cyan-300 font-bold">{xp}</div>
                <div className="text-[9px] text-slate-500 uppercase">XP</div>
              </div>
              <div>
                <div className="text-amber-300 font-bold flex items-center justify-center gap-0.5">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {totalStars}
                </div>
                <div className="text-[9px] text-slate-500 uppercase">Stars</div>
              </div>
              <div>
                <div className="text-emerald-300 font-bold">
                  {clearedCount}/{ALL_WORLDS.length}
                </div>
                <div className="text-[9px] text-slate-500 uppercase">Worlds</div>
              </div>
              <div>
                <div className="text-orange-400 font-bold flex items-center justify-center gap-0.5">
                  <Flame className="h-3 w-3" />
                  {streakDays}d
                </div>
                <div className="text-[9px] text-slate-500 uppercase">Streak</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={toggleFxQuality}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 font-mono-code text-xs font-bold transition cursor-pointer ${
                  fxQuality === 'ultra'
                    ? 'border-violet-400/50 bg-violet-500/15 text-violet-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                3D FX: {fxQuality === 'ultra' ? 'ULTRA' : 'LITE'}
              </button>
              <button
                onClick={toggleSound}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 py-2 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="h-3.5 w-3.5 text-cyan-300" /> : <VolumeX className="h-3.5 w-3.5 text-slate-500" />}
                {soundEnabled ? 'Sound On' : 'Muted'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Fixed Mobile Bottom Navigation Bar */}
      <nav
        data-tour="modes"
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-cyan-500/25 bg-[#070b14]/95 backdrop-blur-lg px-2 pt-1.5 pb-safe"
      >
        <div className="grid grid-cols-5 gap-1">
          {[
            { id: 'map' as AppView, label: 'Map', icon: MapIcon, activeClass: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/40' },
            { id: 'blitz' as AppView, label: 'Blitz', icon: Zap, activeClass: 'text-rose-200 bg-rose-500/20 border-rose-400/40' },
            { id: 'interview' as AppView, label: 'Mock', icon: Timer, activeClass: 'text-violet-200 bg-violet-500/20 border-violet-400/40' },
            { id: 'radar' as AppView, label: 'Radar', icon: Activity, activeClass: 'text-emerald-200 bg-emerald-500/20 border-emerald-400/40' },
            { id: 'codex' as AppView, label: 'Codex', icon: BookOpen, activeClass: 'text-amber-200 bg-amber-500/20 border-amber-400/40', badge: discoveredNuances.length },
          ].map((item) => {
            const Icon = item.icon;
            const isActive =
              activeView === item.id || (item.id === 'map' && activeView === 'world');
            return (
              <button
                key={item.id}
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate(item.id);
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl border py-1.5 text-[10px] font-semibold transition cursor-pointer ${
                  isActive
                    ? item.activeClass
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="absolute right-1.5 top-1 rounded bg-amber-500/25 px-1 font-mono-code text-[9px] text-amber-300">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
