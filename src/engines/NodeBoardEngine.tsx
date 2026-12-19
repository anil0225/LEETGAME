import React, { useEffect, useMemo, useState } from 'react';
import { FastForward, RotateCcw, Sparkles } from 'lucide-react';
import { NodeBoardConfig, NodeBoardNode } from '../types/game';
import { sfx } from '../lib/audio';

interface Props {
  config: NodeBoardConfig;
  soundEnabled: boolean;
  onComplete: () => void;
}

export const NodeBoardEngine: React.FC<Props> = ({ config, soundEnabled, onComplete }) => {
  const nodeMap = useMemo(() => new Map(config.nodes.map((n) => [n.id, n])), [config.nodes]);

  // Linked list Floyd state
  const [slowId, setSlowId] = useState(config.startId);
  const [fastId, setFastId] = useState(config.startId);
  const [steps, setSteps] = useState(0);

  // Tree DFS / Trie walk state
  const [visitedSeq, setVisitedSeq] = useState<string[]>([]);
  const [triePath, setTriePath] = useState<string[]>([config.startId]);
  const [feedback, setFeedback] = useState(config.objective);
  const [solved, setSolved] = useState(false);

  const reset = () => {
    setSlowId(config.startId);
    setFastId(config.startId);
    setSteps(0);
    setVisitedSeq([]);
    setTriePath([config.startId]);
    setFeedback(config.objective);
    setSolved(false);
  };

  useEffect(() => {
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  const handleFloydStep = () => {
    if (solved) return;
    const slowNode = nodeMap.get(slowId);
    const fast1 = nodeMap.get(fastId);
    const fast2 = fast1?.next ? nodeMap.get(fast1.next) : undefined;
    if (!slowNode?.next || !fast2?.next) return;
    const nextSlow = slowNode.next;
    const nextFast = fast2.next;
    sfx.step(soundEnabled);
    setSlowId(nextSlow);
    setFastId(nextFast);
    const nextSteps = steps + 1;
    setSteps(nextSteps);
    if (nextSlow === nextFast) {
      setSolved(true);
      sfx.victory(soundEnabled);
      setFeedback(
        `Collision at node ${nodeMap.get(nextSlow)?.label} after ${nextSteps} steps! Tortoise & Hare proved the cycle in O(1) extra space.`
      );
      onComplete();
    } else {
      setFeedback(
        `Step ${nextSteps}: slow -> ${nodeMap.get(nextSlow)?.label} (+1), fast -> ${nodeMap.get(nextFast)?.label} (+2).`
      );
    }
  };

  const handleTreeClick = (node: NodeBoardNode) => {
    if (solved || config.mode !== 'tree-dfs-order') return;
    const expected = config.expectedSequence || [];
    const nextExpectedId = expected[visitedSeq.length];
    if (node.id !== nextExpectedId) {
      sfx.error(soundEnabled);
      setFeedback(
        `Not ${node.label}! Remember In-Order DFS visits Left subtree completely, then Root, then Right subtree.`
      );
      return;
    }
    sfx.step(soundEnabled);
    const nextSeq = [...visitedSeq, node.id];
    setVisitedSeq(nextSeq);
    if (nextSeq.length === expected.length) {
      setSolved(true);
      sfx.victory(soundEnabled);
      setFeedback(`Perfect In-Order DFS traversal: [${nextSeq.map((id) => nodeMap.get(id)?.label).join(' → ')}]!`);
      onComplete();
    } else {
      setFeedback(`Visited ${node.label} (${nextSeq.length}/${expected.length}). Pick the next node in DFS order!`);
    }
  };

  const handleTrieClick = (node: NodeBoardNode) => {
    if (solved || config.mode !== 'trie-insert-search') return;
    const curId = triePath[triePath.length - 1];
    const curNode = nodeMap.get(curId);
    const targetWord = config.targetWord || '';
    const charIdx = triePath.length - 1;
    const neededChar = targetWord[charIdx];

    if (!curNode?.children?.includes(node.id)) {
      sfx.error(soundEnabled);
      setFeedback(`"${node.label}" is not a child of the current Trie node! Follow an outgoing edge.`);
      return;
    }
    if (node.label.toLowerCase() !== neededChar?.toLowerCase()) {
      sfx.error(soundEnabled);
      setFeedback(`Searching for "${targetWord}" — next character needed is '${neededChar}', not '${node.label}'.`);
      return;
    }
    sfx.step(soundEnabled);
    const nextPath = [...triePath, node.id];
    setTriePath(nextPath);
    if (nextPath.length - 1 === targetWord.length) {
      setSolved(true);
      sfx.victory(soundEnabled);
      setFeedback(
        `Word "${targetWord}" verified in O(L) = ${targetWord.length} hops independent of dictionary size!`
      );
      onComplete();
    } else {
      setFeedback(`Matched '${node.label}'! Next character: '${targetWord[nextPath.length - 1]}'.`);
    }
  };

  // Build SVG edges
  const edges: { from: NodeBoardNode; to: NodeBoardNode; curved?: boolean }[] = [];
  for (const n of config.nodes) {
    if (n.next && nodeMap.has(n.next)) {
      const target = nodeMap.get(n.next)!;
      edges.push({ from: n, to: target, curved: target.x <= n.x });
    }
    if (n.left && nodeMap.has(n.left)) edges.push({ from: n, to: nodeMap.get(n.left)! });
    if (n.right && nodeMap.has(n.right)) edges.push({ from: n, to: nodeMap.get(n.right)! });
    if (n.children) {
      for (const c of n.children) {
        if (nodeMap.has(c)) edges.push({ from: n, to: nodeMap.get(c)! });
      }
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/20 bg-slate-950/70 px-4 py-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Interactive Visual Lab — Node &amp; Pointer Board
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

      {/* SVG Node Canvas */}
      <div className="rounded-2xl border border-cyan-500/20 bg-[#080d18] p-4">
        <svg viewBox="0 0 640 270" className="h-64 w-full">
          <defs>
            <marker id="arrowCyan" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
              <path d="M0,0 L0,6 L7,3 z" fill="#22d3ee" />
            </marker>
            <marker id="arrowAmber" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
              <path d="M0,0 L0,6 L7,3 z" fill="#f59e0b" />
            </marker>
          </defs>

          {edges.map((e, idx) => {
            if (e.curved) {
              const midX = (e.from.x + e.to.x) / 2;
              const ctrlY = Math.max(e.from.y, e.to.y) + 88;
              return (
                <path
                  key={idx}
                  d={`M ${e.from.x} ${e.from.y + 22} Q ${midX} ${ctrlY} ${e.to.x} ${e.to.y + 24}`}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                  markerEnd="url(#arrowAmber)"
                />
              );
            }
            const dx = e.to.x - e.from.x;
            const dy = e.to.y - e.from.y;
            const len = Math.hypot(dx, dy) || 1;
            const sx = e.from.x + (dx / len) * 24;
            const sy = e.from.y + (dy / len) * 24;
            const ex = e.to.x - (dx / len) * 26;
            const ey = e.to.y - (dy / len) * 26;
            return (
              <line
                key={idx}
                x1={sx}
                y1={sy}
                x2={ex}
                y2={ey}
                stroke="#334155"
                strokeWidth="2.5"
                markerEnd={config.mode === 'linked-list-cycle' ? 'url(#arrowCyan)' : undefined}
              />
            );
          })}

          {config.nodes.map((node) => {
            const isSlow = config.mode === 'linked-list-cycle' && node.id === slowId;
            const isFast = config.mode === 'linked-list-cycle' && node.id === fastId;
            const isVisited = visitedSeq.includes(node.id) || triePath.includes(node.id);
            const isCurrentTrie = config.mode === 'trie-insert-search' && triePath[triePath.length - 1] === node.id;

            const fill =
              isSlow && isFast && steps > 0
                ? '#065f46'
                : isCurrentTrie
                  ? '#155e75'
                  : isVisited
                    ? '#064e3b'
                    : isSlow
                      ? '#164e63'
                      : isFast
                        ? '#78350f'
                        : '#0f172a';
            const stroke =
              isSlow && isFast && steps > 0
                ? '#34d399'
                : isCurrentTrie || isSlow
                  ? '#22d3ee'
                  : isVisited
                    ? '#10b981'
                    : isFast
                      ? '#f59e0b'
                      : '#475569';

            return (
              <g
                key={node.id}
                onClick={() => {
                  if (config.mode === 'tree-dfs-order') handleTreeClick(node);
                  if (config.mode === 'trie-insert-search') handleTrieClick(node);
                }}
                className={config.mode !== 'linked-list-cycle' ? 'cursor-pointer' : ''}
              >
                <circle cx={node.x} cy={node.y} r="23" fill={fill} stroke={stroke} strokeWidth="2.5" />
                <text
                  x={node.x}
                  y={node.y + 5}
                  textAnchor="middle"
                  fill="#f8fafc"
                  className="font-mono-code text-sm font-bold select-none"
                >
                  {node.label}
                </text>
                {node.isEnd && (
                  <circle cx={node.x + 17} cy={node.y - 17} r="5" fill="#f59e0b" />
                )}
                {isSlow && (
                  <text x={node.x} y={node.y - 31} textAnchor="middle" fill="#22d3ee" className="text-[11px] font-bold">
                    SLOW
                  </text>
                )}
                {isFast && (
                  <text x={node.x} y={node.y + 40} textAnchor="middle" fill="#f59e0b" className="text-[11px] font-bold">
                    FAST
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {config.mode === 'tree-dfs-order' && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 font-mono-code text-xs text-emerald-300">
            <span className="text-slate-400">Visited Order:</span>
            {visitedSeq.length === 0 ? (
              <span className="text-slate-500">[ click leftmost leaf first ]</span>
            ) : (
              visitedSeq.map((id, i) => (
                <span key={id} className="rounded bg-emerald-500/15 px-2 py-0.5 border border-emerald-500/40">
                  {i + 1}. {nodeMap.get(id)?.label}
                </span>
              ))
            )}
          </div>
        )}

        {config.mode === 'trie-insert-search' && (
          <div className="mt-2 flex items-center justify-center gap-3 font-mono-code text-xs">
            <span className="text-slate-400">Target Word:</span>
            <span className="rounded bg-amber-500/15 px-2.5 py-1 border border-amber-500/40 text-amber-200 font-bold">
              "{config.targetWord}"
            </span>
            <span className="text-cyan-300">
              Matched: "{triePath.slice(1).map((id) => nodeMap.get(id)?.label).join('')}"
            </span>
          </div>
        )}
      </div>

      {config.mode === 'linked-list-cycle' && (
        <div className="flex justify-center">
          <button
            disabled={solved}
            onClick={handleFloydStep}
            className="flex items-center gap-2 rounded-xl border border-cyan-400/60 bg-cyan-500/20 px-5 py-2.5 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/30 disabled:opacity-40 cursor-pointer"
          >
            <FastForward className="h-4 w-4" /> Step Pointers (Slow +1, Fast +2)
          </button>
        </div>
      )}

      {config.mode !== 'linked-list-cycle' && (
        <div className="flex items-center justify-center gap-2 text-xs text-cyan-300/80">
          <Sparkles className="h-3.5 w-3.5" /> Click directly on the glowing nodes in the diagram above!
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
