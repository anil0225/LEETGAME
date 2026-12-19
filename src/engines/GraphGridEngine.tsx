import React, { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { GraphGridConfig } from '../types/game';
import { sfx } from '../lib/audio';

interface Props {
  config: GraphGridConfig;
  soundEnabled: boolean;
  onComplete: () => void;
}

const keyOf = (r: number, c: number) => `${r},${c}`;

export const GraphGridEngine: React.FC<Props> = ({ config, soundEnabled, onComplete }) => {
  // Grid BFS state
  const grid = config.grid;
  const [queue, setQueue] = useState<[number, number][]>(grid ? [grid.start] : []);
  const [distMap, setDistMap] = useState<Record<string, number>>(
    grid ? { [keyOf(grid.start[0], grid.start[1])]: 0 } : {}
  );
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  // Dijkstra state
  const wg = config.weightedGraph;
  const [dDist, setDDist] = useState<Record<string, number>>(() => {
    if (!wg) return {};
    const m: Record<string, number> = {};
    for (const nd of wg.nodes) m[nd.id] = nd.id === wg.start ? 0 : Infinity;
    return m;
  });
  const [settled, setSettled] = useState<Set<string>>(new Set());

  const [feedback, setFeedback] = useState(config.objective);
  const [solved, setSolved] = useState(false);

  const reset = () => {
    if (grid) {
      setQueue([grid.start]);
      setDistMap({ [keyOf(grid.start[0], grid.start[1])]: 0 });
      setExpanded(new Set());
    }
    if (wg) {
      const m: Record<string, number> = {};
      for (const nd of wg.nodes) m[nd.id] = nd.id === wg.start ? 0 : Infinity;
      setDDist(m);
      setSettled(new Set());
    }
    setFeedback(config.objective);
    setSolved(false);
  };

  useEffect(() => {
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  const handleGridCellClick = (r: number, c: number) => {
    if (!grid || solved || queue.length === 0) return;
    const [headR, headC] = queue[0];
    if (r !== headR || c !== headC) {
      sfx.error(soundEnabled);
      setFeedback(
        `BFS is FIFO! Pop the FRONT of the queue first: cell (${headR}, ${headC}) highlighted in amber.`
      );
      return;
    }
    sfx.step(soundEnabled);
    const curDist = distMap[keyOf(r, c)];
    const wallSet = new Set(grid.walls.map(([wr, wc]) => keyOf(wr, wc)));
    const nextQueue = queue.slice(1);
    const nextDist = { ...distMap };
    const nextExpanded = new Set(expanded);
    nextExpanded.add(keyOf(r, c));

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    let hitGoal = false;
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      const nk = keyOf(nr, nc);
      if (nr < 0 || nc < 0 || nr >= grid.rows || nc >= grid.cols) continue;
      if (wallSet.has(nk) || nextDist[nk] !== undefined) continue;
      nextDist[nk] = curDist + 1;
      nextQueue.push([nr, nc]);
      if (nr === grid.goal[0] && nc === grid.goal[1]) hitGoal = true;
    }

    setQueue(nextQueue);
    setDistMap(nextDist);
    setExpanded(nextExpanded);

    if (hitGoal) {
      setSolved(true);
      sfx.victory(soundEnabled);
      setFeedback(`Goal reached in shortest unweighted distance = ${curDist + 1} via BFS wave expansion!`);
      onComplete();
    } else {
      setFeedback(`Expanded (${r},${c}) at layer d=${curDist}. Next in FIFO Queue: (${nextQueue[0]?.[0]}, ${nextQueue[0]?.[1]}).`);
    }
  };

  const handleDijkstraClick = (nodeId: string) => {
    if (!wg || solved) return;
    if (settled.has(nodeId)) {
      sfx.error(soundEnabled);
      setFeedback(`Node ${nodeId} is already settled!`);
      return;
    }
    // Find minimum-distance unsettled node
    let minD = Infinity;
    for (const nd of wg.nodes) {
      if (!settled.has(nd.id) && dDist[nd.id] < minD) minD = dDist[nd.id];
    }
    if (dDist[nodeId] !== minD) {
      sfx.error(soundEnabled);
      setFeedback(
        `Dijkstra's Greedy Min-Heap rule: always pop an unsettled node with the SMALLEST current distance (${minD})!`
      );
      return;
    }

    sfx.step(soundEnabled);
    const nextSettled = new Set(settled);
    nextSettled.add(nodeId);
    const nextDist = { ...dDist };
    for (const e of wg.edges) {
      if (e.from === nodeId) {
        const cand = dDist[nodeId] + e.weight;
        if (cand < nextDist[e.to]) nextDist[e.to] = cand;
      }
    }
    setSettled(nextSettled);
    setDDist(nextDist);

    if (nodeId === wg.goal) {
      setSolved(true);
      sfx.victory(soundEnabled);
      setFeedback(`Shortest weighted path to ${wg.goal} locked at cost ${dDist[nodeId]}! Greedy relaxation works because all weights >= 0.`);
      onComplete();
    } else {
      setFeedback(`Settled ${nodeId} (dist=${dDist[nodeId]}) and relaxed its outgoing edges. Pop the next smallest unsettled node!`);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/20 bg-slate-950/70 px-4 py-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Interactive Visual Lab — Graph &amp; Grid Explorer
          </div>
          <h3 className="text-base font-bold text-slate-100">{config.title}</h3>
        </div>
        <button
          onClick={reset}
          className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-cyan-400/50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      {config.mode === 'grid-bfs' && grid && (
        <div className="grid gap-4 md:grid-cols-[1fr_220px] rounded-2xl border border-cyan-500/20 bg-[#080d18] p-5">
          <div className="flex items-center justify-center">
            <div
              className="grid gap-2"
              style={{ gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: grid.rows }).map((_, r) =>
                Array.from({ length: grid.cols }).map((__, c) => {
                  const k = keyOf(r, c);
                  const isWall = grid.walls.some(([wr, wc]) => wr === r && wc === c);
                  const isGoal = grid.goal[0] === r && grid.goal[1] === c;
                  const isHead = queue[0]?.[0] === r && queue[0]?.[1] === c;
                  const d = distMap[k];
                  const isExp = expanded.has(k);
                  return (
                    <button
                      key={k}
                      disabled={isWall || solved}
                      onClick={() => handleGridCellClick(r, c)}
                      className={`flex h-14 w-14 flex-col items-center justify-center rounded-xl border font-mono-code text-xs transition ${
                        isWall
                          ? 'border-slate-800 bg-slate-950 text-slate-700 cursor-not-allowed'
                          : isHead
                            ? 'border-amber-400 bg-amber-500/25 text-amber-100 arcane-glow-amber cursor-pointer animate-pulse'
                            : isGoal
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                              : isExp
                                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                                : d !== undefined
                                  ? 'border-violet-400/50 bg-violet-500/15 text-violet-200 cursor-pointer'
                                  : 'border-slate-700 bg-slate-900 text-slate-500'
                      }`}
                    >
                      <span>{isWall ? '▓' : isGoal ? 'GOAL' : `(${r},${c})`}</span>
                      {d !== undefined && <span className="font-bold text-[11px]">d={d}</span>}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
              FIFO Queue (Click Front!)
            </div>
            <div className="flex flex-wrap gap-1.5 font-mono-code text-xs">
              {queue.map(([qr, qc], i) => (
                <span
                  key={`${qr}-${qc}`}
                  className={`rounded-md border px-2 py-1 ${
                    i === 0
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200 font-bold'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  ({qr},{qc})
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {config.mode === 'dijkstra-weighted' && wg && (
        <div className="rounded-2xl border border-cyan-500/20 bg-[#080d18] p-4">
          <svg viewBox="0 0 600 240" className="h-60 w-full">
            <defs>
              <marker id="dijkArrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L0,6 L7,3 z" fill="#64748b" />
              </marker>
            </defs>
            {wg.edges.map((e, i) => {
              const from = wg.nodes.find((n) => n.id === e.from)!;
              const to = wg.nodes.find((n) => n.id === e.to)!;
              const dx = to.x - from.x;
              const dy = to.y - from.y;
              const len = Math.hypot(dx, dy) || 1;
              const sx = from.x + (dx / len) * 26;
              const sy = from.y + (dy / len) * 26;
              const ex = to.x - (dx / len) * 28;
              const ey = to.y - (dy / len) * 28;
              const mx = (sx + ex) / 2;
              const my = (sy + ey) / 2 - 8;
              return (
                <g key={i}>
                  <line x1={sx} y1={sy} x2={ex} y2={ey} stroke="#475569" strokeWidth="2.5" markerEnd="url(#dijkArrow)" />
                  <rect x={mx - 12} y={my - 10} width="24" height="18" rx="4" fill="#0f172a" stroke="#334155" />
                  <text x={mx} y={my + 3} textAnchor="middle" fill="#fbbf24" className="font-mono-code text-xs font-bold">
                    {e.weight}
                  </text>
                </g>
              );
            })}
            {wg.nodes.map((n) => {
              const isSet = settled.has(n.id);
              const d = dDist[n.id];
              const isGoal = n.id === wg.goal;
              return (
                <g key={n.id} onClick={() => handleDijkstraClick(n.id)} className="cursor-pointer">
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r="26"
                    fill={isSet ? '#064e3b' : d < Infinity ? '#164e63' : '#0f172a'}
                    stroke={isSet ? '#10b981' : isGoal ? '#f59e0b' : d < Infinity ? '#22d3ee' : '#475569'}
                    strokeWidth="2.5"
                  />
                  <text x={n.x} y={n.y - 2} textAnchor="middle" fill="#f8fafc" className="font-mono-code text-sm font-bold select-none">
                    {n.id}
                  </text>
                  <text x={n.x} y={n.y + 14} textAnchor="middle" fill="#67e8f9" className="font-mono-code text-[11px] select-none">
                    d={d === Infinity ? '∞' : d}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <div
        className={`rounded-xl border px-4 py-3 text-sm ${
          solved ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' : 'border-slate-700/80 bg-slate-900/70 text-slate-300'
        }`}
      >
        <div className="font-medium">{feedback}</div>
        <div className="mt-1 text-xs text-slate-400">Invariant: {config.invariantHint}</div>
      </div>
    </div>
  );
};
