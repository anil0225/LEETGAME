import React, { useMemo, useState } from 'react';
import { Activity, ArrowRight, Check, Download, Flame, ShieldAlert, Sparkles, Target, Trophy } from 'lucide-react';
import { PillarCategory, WorldId } from '../types/game';
import { ALL_BOSS_ENTRIES, ALL_WORLDS, SYNTAX_DRILLS } from '../content/curriculum';
import { PILLAR_META, WORLD_TO_PILLAR, getPlayerTitle } from '../content/storyCampaign';
import { useGameStore } from '../store/gameStore';
import { downloadMasteryRadarPng } from '../lib/shareCards';
import { sfx } from '../lib/audio';

interface Props {
  onJumpToWorld: (worldId: WorldId) => void;
  onJumpToBlitz: () => void;
  onJumpToInterview: () => void;
}

export const MasteryRadarView: React.FC<Props> = ({
  onJumpToWorld,
  onJumpToBlitz,
  onJumpToInterview,
}) => {
  const {
    xp,
    soundEnabled,
    worldProgress,
    patternStats = {},
    interviewHistory = [],
    syntaxDrillsCleared = [],
    blitzHighScore = 0,
  } = useGameStore();
  const [pngExported, setPngExported] = useState(false);

  const rank = getPlayerTitle(worldProgress);

  const pillarScores = useMemo(() => {
    return PILLAR_META.map((meta) => {
      const worldsInPillar = ALL_WORLDS.filter((w) => WORLD_TO_PILLAR[w.id] === meta.id);
      const maxStars = worldsInPillar.reduce(
        (acc, w) => acc + 3 + (w.bountyBosses?.length || 0) * 3,
        0
      );
      const earnedStars = worldsInPillar.reduce((acc, w) => {
        const p = worldProgress[w.id];
        const bSum = Object.values(p?.bountyStars || {}).reduce((a, b) => a + b, 0);
        return acc + (p?.stars || 0) + bSum;
      }, 0);

      const stat = patternStats[meta.id];
      const blitzTotal = (stat?.blitzHits || 0) + (stat?.blitzMisses || 0);
      const blitzAcc = blitzTotal > 0 ? (stat!.blitzHits / blitzTotal) * 100 : null;
      const campaignPct = maxStars > 0 ? (earnedStars / maxStars) * 100 : 0;

      const score = Math.round(
        blitzAcc !== null ? campaignPct * 0.72 + blitzAcc * 0.28 : campaignPct
      );
      return {
        ...meta,
        score: Math.min(100, Math.max(8, score)),
        rawScore: Math.round(campaignPct),
        earnedStars,
        maxStars,
        edgeFails: stat?.edgeFails || 0,
        scaleFails: stat?.scaleFails || 0,
        blitzHits: stat?.blitzHits || 0,
        blitzMisses: stat?.blitzMisses || 0,
      };
    });
  }, [worldProgress, patternStats]);

  const weakest3 = useMemo(
    () => [...pillarScores].sort((a, b) => a.rawScore - b.rawScore).slice(0, 3),
    [pillarScores]
  );

  // Build 8-axis Radar SVG coordinates
  const cx = 170;
  const cy = 155;
  const maxR = 112;
  const angleFor = (i: number) => -Math.PI / 2 + (i / pillarScores.length) * Math.PI * 2;
  const polyPoints = pillarScores
    .map((p, i) => {
      const r = (p.score / 100) * maxR;
      const a = angleFor(i);
      return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    })
    .join(' ');

  const totalFlagshipCleared = ALL_WORLDS.filter((w) => worldProgress[w.id]?.stage3Cleared).length;
  const totalStarsEarned = ALL_WORLDS.reduce((acc, w) => acc + (worldProgress[w.id]?.stars || 0), 0);
  const totalBounties = ALL_BOSS_ENTRIES.filter((e) => e.isBounty).length;
  const totalBountiesCleared = ALL_WORLDS.reduce(
    (acc, w) => acc + Object.values(worldProgress[w.id]?.bountyStars || {}).filter((s) => s > 0).length,
    0
  );

  const handleDownloadRadarPng = () => {
    const ok = downloadMasteryRadarPng({
      rankTitle: rank.title,
      xp,
      totalStars: totalStarsEarned,
      maxStars: ALL_WORLDS.length * 3,
      worldsCleared: totalFlagshipCleared,
      totalWorlds: ALL_WORLDS.length,
      bountiesCleared: totalBountiesCleared,
      totalBounties,
      blitzHighScore,
      pillars: pillarScores.map((p) => ({ label: p.shortLabel, score: p.score })),
    });
    if (ok) {
      sfx.victory(soundEnabled);
      setPngExported(true);
      window.setTimeout(() => setPngExported(false), 2400);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      {/* Header Stats */}
      <div className="arcane-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src="./art/companion-aetheris.jpg"
            alt="Aetheris"
            className="h-16 w-16 rounded-2xl border border-cyan-400/50 object-cover bg-slate-950 arcane-glow-cyan"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-400">
              <Activity className="h-4 w-4" /> Aetheris’s Mastery Radar &amp; Weakness Coach
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-100">
              Rank: <span className={rank.color}>{rank.title}</span>
            </h1>
            <p className="text-xs text-slate-400">
              Tracks your mastery across all 8 DSA Pillars, 44 Bosses &amp; Bounties, Blitz accuracy, and Shield II/III telemetry.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                onClick={handleDownloadRadarPng}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/60 bg-gradient-to-r from-cyan-500/25 to-emerald-500/25 px-3.5 py-1.5 text-xs font-bold text-cyan-100 hover:brightness-110 arcane-glow-cyan cursor-pointer"
              >
                {pngExported ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Download className="h-3.5 w-3.5" />}
                {pngExported ? 'Readiness Card PNG Downloaded!' : 'Download Readiness Card (PNG)'}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-code text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2">
            <div className="text-[10px] text-slate-500">WORLDS</div>
            <div className="font-bold text-cyan-300">{totalFlagshipCleared}/{ALL_WORLDS.length}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2">
            <div className="text-[10px] text-slate-500">BOUNTIES</div>
            <div className="font-bold text-amber-300">{totalBountiesCleared}/{totalBounties}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2">
            <div className="text-[10px] text-slate-500">SYNTAX DRILLS</div>
            <div className="font-bold text-emerald-300">{syntaxDrillsCleared.length}/{SYNTAX_DRILLS.length}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2">
            <div className="text-[10px] text-slate-500">INTERVIEWS</div>
            <div className="font-bold text-violet-300">{interviewHistory.length} • Blitz {blitzHighScore}</div>
          </div>
        </div>
      </div>

      {/* Main Radar + Weakness Coach */}
      <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
        {/* 8-Axis Arcane Radar Chart */}
        <div className="arcane-panel rounded-2xl p-5 flex flex-col items-center justify-center">
          <div className="mb-2 text-xs font-bold uppercase tracking-widest text-cyan-400">
            8-Pillar Mastery Polygon
          </div>
          <svg viewBox="0 0 340 310" className="w-full max-w-[340px]">
            {[0.25, 0.5, 0.75, 1].map((lvl) => {
              const ringPts = pillarScores
                .map((_, i) => {
                  const a = angleFor(i);
                  const r = maxR * lvl;
                  return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
                })
                .join(' ');
              return (
                <polygon
                  key={lvl}
                  points={ringPts}
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="1"
                />
              );
            })}
            {pillarScores.map((p, i) => {
              const a = angleFor(i);
              const x2 = cx + maxR * Math.cos(a);
              const y2 = cy + maxR * Math.sin(a);
              const lx = cx + (maxR + 24) * Math.cos(a);
              const ly = cy + (maxR + 18) * Math.sin(a);
              return (
                <g key={p.id}>
                  <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#1e293b" strokeWidth="1" />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    fill="#cbd5e1"
                    className="font-mono-code text-[9.5px] font-bold"
                  >
                    {p.shortLabel}
                  </text>
                </g>
              );
            })}
            <polygon
              points={polyPoints}
              fill="rgba(34, 211, 238, 0.22)"
              stroke="#22d3ee"
              strokeWidth="2.2"
            />
            {pillarScores.map((p, i) => {
              const r = (p.score / 100) * maxR;
              const a = angleFor(i);
              return (
                <circle
                  key={p.id}
                  cx={cx + r * Math.cos(a)}
                  cy={cy + r * Math.sin(a)}
                  r="4"
                  fill="#f59e0b"
                  stroke="#0f172a"
                  strokeWidth="1.5"
                />
              );
            })}
          </svg>
        </div>

        {/* Weakness Coach & Targeted Drills */}
        <div className="space-y-4">
          <div className="arcane-panel rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
                <Target className="h-4 w-4" /> Top 3 High-Leverage Weaknesses
              </div>
              <div className="flex gap-2">
                <button
                  onClick={onJumpToBlitz}
                  className="rounded-lg border border-rose-400/50 bg-rose-500/15 px-3 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                >
                  Drill Blitz 3D
                </button>
                <button
                  onClick={onJumpToInterview}
                  className="rounded-lg border border-violet-400/50 bg-violet-500/15 px-3 py-1 text-[11px] font-bold text-violet-200 hover:bg-violet-500/25 cursor-pointer"
                >
                  Test Mock Interview
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {weakest3.map((w) => (
                <div
                  key={w.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-100">{w.label}</span>
                      <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono-code text-[10px] font-bold text-amber-300">
                        {w.rawScore}% Mastery ({w.earnedStars}/{w.maxStars}★)
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-400 font-mono-code">
                      {w.edgeFails > 0 && (
                        <span className="text-rose-300 flex items-center gap-1">
                          <ShieldAlert className="h-3 w-3" /> {w.edgeFails} Edge-Case fails
                        </span>
                      )}
                      {w.scaleFails > 0 && (
                        <span className="text-orange-300 flex items-center gap-1">
                          <Flame className="h-3 w-3" /> {w.scaleFails} Big-O TLEs
                        </span>
                      )}
                      {w.blitzHits + w.blitzMisses > 0 && (
                        <span className="text-cyan-300">
                          Blitz: {w.blitzHits}/{w.blitzHits + w.blitzMisses} hits
                        </span>
                      )}
                      {w.edgeFails === 0 && w.scaleFails === 0 && w.blitzHits + w.blitzMisses === 0 && (
                        <span>Clear Flagship + Bonus Bounties in this pillar to sharpen interview speed.</span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => onJumpToWorld(w.targetWorldId)}
                    className="flex items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-3.5 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-500/25 cursor-pointer"
                  >
                    Train Pillar <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Per-Pillar Breakdown Bars */}
          <div className="arcane-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-400">
              <Sparkles className="h-4 w-4" /> Complete 8-Pillar Progress Matrix
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {pillarScores.map((p) => (
                <div key={p.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200">{p.label}</span>
                    <span className="font-mono-code text-[11px] text-emerald-300">
                      {p.earnedStars}/{p.maxStars}★
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all"
                      style={{ width: `${Math.max(4, p.rawScore)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interview History Strip */}
      {interviewHistory.length > 0 && (
        <div className="arcane-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-violet-300">
            <Trophy className="h-4 w-4 text-amber-400" /> Mock Interview Track Record
          </div>
          <div className="flex flex-wrap gap-2.5">
            {interviewHistory.slice(0, 6).map((rec) => (
              <div key={rec.id} className="rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs font-mono-code">
                <strong className="text-emerald-300">{rec.verdict}</strong> • {rec.score}/100 ({rec.track}, {rec.date})
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
