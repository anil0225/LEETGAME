import React, { useState } from 'react';
import { Clock, Download, RotateCcw, Upload, X } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const SaveModal: React.FC<Props> = ({ open, onClose }) => {
  const {
    exportSaveJson,
    importSaveJson,
    resetProgress,
    simulatedDaysOffset,
    advanceSimulatedDays,
  } = useGameStore();

  const [importText, setImportText] = useState('');
  const [msg, setMsg] = useState<string>('');

  if (!open) return null;

  const handleDownload = () => {
    const json = exportSaveJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'leetgame-save.json';
    a.click();
    URL.revokeObjectURL(url);
    setMsg('Exported leetgame-save.json');
  };

  const handleImport = () => {
    const res = importSaveJson(importText);
    setMsg(res.ok ? 'Save imported successfully!' : res.error || 'Import failed');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="arcane-panel w-full max-w-lg rounded-2xl p-5 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="font-display text-lg font-bold text-slate-100">
            Local Save &amp; Spaced-Repetition Settings
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Save Export / Import */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-cyan-400">
            Local-First Save Transfer (JSON)
          </div>
          <p className="text-xs text-slate-400">
            Progress is saved automatically to your browser storage. Export a JSON backup anytime to move between machines.
          </p>
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-500/25 cursor-pointer"
          >
            <Download className="h-4 w-4" /> Export Save JSON
          </button>

          <textarea
            rows={4}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste exported JSON save here to restore..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono-code text-[11px] text-slate-200 focus:border-cyan-400/40 focus:outline-none"
          />
          <button
            onClick={handleImport}
            disabled={!importText.trim()}
            className="flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-100 hover:bg-emerald-500/25 disabled:opacity-40 cursor-pointer"
          >
            <Upload className="h-4 w-4" /> Import Save JSON
          </button>
        </div>

        {/* FSRS Rust Time Simulator */}
        <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-300">
            <Clock className="h-4 w-4" /> Spaced-Repetition Rust Preview (+{simulatedDaysOffset}d offset)
          </div>
          <p className="text-xs text-slate-400">
            Simulate time passing to see how cleared Worlds gradually accumulate Rust and trigger refresher drills.
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => advanceSimulatedDays(7)}
              className="rounded-lg border border-orange-400/40 bg-orange-500/15 px-3 py-1.5 text-xs font-semibold text-orange-200 hover:bg-orange-500/25 cursor-pointer"
            >
              +7 Days
            </button>
            <button
              onClick={() => advanceSimulatedDays(21)}
              className="rounded-lg border border-orange-400/40 bg-orange-500/15 px-3 py-1.5 text-xs font-semibold text-orange-200 hover:bg-orange-500/25 cursor-pointer"
            >
              +21 Days
            </button>
          </div>
        </div>

        {msg && (
          <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-200">
            {msg}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-800 pt-3">
          <button
            onClick={() => {
              resetProgress();
              setMsg('All progress reset to fresh campaign.');
            }}
            className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Campaign
          </button>
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
