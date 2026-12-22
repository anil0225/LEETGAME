import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileJson,
  RotateCcw,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { ALL_WORLDS } from '../content/curriculum';
import { SIGIL_SKINS } from '../content/storyCampaign';
import { PlayerSaveData } from '../types/game';
import { sfx } from '../lib/audio';

interface Props {
  open: boolean;
  onClose: () => void;
  onRestored?: () => void;
  onReset?: () => void;
}

interface ParsedPreview {
  fileName: string;
  rawJson: string;
  xp: number;
  worldsCleared: number;
  totalStars: number;
  nuancesCount: number;
  blitzHighScore: number;
  preferredLanguage: string;
  exportedAt?: string;
}

export const SaveModal: React.FC<Props> = ({ open, onClose, onRestored, onReset }) => {
  const {
    xp,
    worldProgress,
    discoveredNuances,
    blitzHighScore = 0,
    soundEnabled,
    exportSaveJson,
    importSaveJson,
    resetProgress,
    simulatedDaysOffset,
    advanceSimulatedDays,
    equippedSigilSkin = 'initiate',
    equipSigilSkin,
  } = useGameStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<ParsedPreview | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const currentCleared = ALL_WORLDS.filter((w) => worldProgress[w.id]?.stage3Cleared).length;
  const currentStars = ALL_WORLDS.reduce((acc, w) => acc + (worldProgress[w.id]?.stars || 0), 0);

  const handleDownload = () => {
    const json = exportSaveJson();
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `leetgame-save-${dateStamp}.json`;
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    sfx.victory(soundEnabled);
    setStatus({ ok: true, text: `Downloaded ${filename}! Keep this file safe to restore anytime.` });
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(exportSaveJson());
      sfx.click(soundEnabled);
      setStatus({ ok: true, text: 'Copied full save JSON to clipboard.' });
    } catch {
      setStatus({ ok: false, text: 'Clipboard copy blocked—use Download JSON instead.' });
    }
  };

  const inspectJsonCandidate = (rawJson: string, fileName: string) => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<PlayerSaveData> & { exportedAt?: string };
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || typeof parsed.xp !== 'number') {
        sfx.error(soundEnabled);
        setPreview(null);
        setStatus({ ok: false, text: `"${fileName}" is not a valid LeetGame JSON save file.` });
        return;
      }
      const progValues = Object.values(parsed.worldProgress || {});
      const worldsCleared = progValues.filter((p) => p?.stage3Cleared).length;
      const totalStars = progValues.reduce((acc, p) => acc + (p?.stars || 0), 0);
      setPreview({
        fileName,
        rawJson,
        xp: parsed.xp,
        worldsCleared,
        totalStars,
        nuancesCount: Array.isArray(parsed.discoveredNuances) ? parsed.discoveredNuances.length : 0,
        blitzHighScore: typeof parsed.blitzHighScore === 'number' ? parsed.blitzHighScore : 0,
        preferredLanguage: parsed.preferredLanguage === 'javascript' ? 'JavaScript' : 'Python 3',
        exportedAt: parsed.exportedAt,
      });
      setStatus(null);
      sfx.click(soundEnabled);
    } catch {
      sfx.error(soundEnabled);
      setPreview(null);
      setStatus({ ok: false, text: `Could not parse JSON in "${fileName}".` });
    }
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      inspectJsonCandidate(text, file.name);
    };
    reader.onerror = () => {
      setStatus({ ok: false, text: 'Failed to read the selected file.' });
    };
    reader.readAsText(file);
  };

  const handleConfirmRestore = () => {
    if (!preview) return;
    const res = importSaveJson(preview.rawJson);
    if (res.ok && res.summary) {
      sfx.victory(soundEnabled);
      setStatus({
        ok: true,
        text: `Restored "${preview.fileName}" — ${res.summary.xp} XP, ${res.summary.worldsCleared}/${ALL_WORLDS.length} Worlds, ${res.summary.totalStars} Stars!`,
      });
      setPreview(null);
      onRestored?.();
    } else {
      sfx.error(soundEnabled);
      setStatus({ ok: false, text: res.error || 'Import failed.' });
    }
  };

  const handleImportPasted = () => {
    const res = importSaveJson(pasteText);
    if (res.ok && res.summary) {
      sfx.victory(soundEnabled);
      setStatus({
        ok: true,
        text: `Restored pasted save — ${res.summary.xp} XP, ${res.summary.worldsCleared}/${ALL_WORLDS.length} Worlds!`,
      });
      setPasteText('');
      setShowPasteBox(false);
      onRestored?.();
    } else {
      sfx.error(soundEnabled);
      setStatus({ ok: false, text: res.error || 'Import failed.' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="arcane-panel max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl p-5 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Save className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-lg font-bold text-slate-100">
              Save &amp; Restore Progress (.json)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* SECTION 1: SAVE & DOWNLOAD JSON */}
        <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              1. Save &amp; Download Current State
            </div>
            <span className="font-mono-code text-[11px] text-slate-400">Auto-saved locally too</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-code text-xs">
            <div className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-2">
              <div className="text-[10px] text-slate-500">XP</div>
              <div className="font-bold text-cyan-300">{xp}</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-2">
              <div className="text-[10px] text-slate-500">WORLDS</div>
              <div className="font-bold text-emerald-300">{currentCleared}/{ALL_WORLDS.length}</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-2">
              <div className="text-[10px] text-slate-500">STARS</div>
              <div className="font-bold text-amber-300">{currentStars}/{ALL_WORLDS.length * 3}</div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-2">
              <div className="text-[10px] text-slate-500">BLITZ / CODEX</div>
              <div className="font-bold text-violet-300">{blitzHighScore} / {discoveredNuances.length}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 rounded-xl border border-cyan-400/60 bg-cyan-500/25 px-4 py-2.5 text-xs font-bold text-cyan-100 hover:bg-cyan-500/35 arcane-glow-cyan cursor-pointer"
            >
              <Download className="h-4 w-4" /> Download Save (.json)
            </button>
            <button
              onClick={handleCopyJson}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/40 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" /> Copy JSON
            </button>
          </div>
        </div>

        {/* SECTION 2: UPLOAD & RESTORE JSON */}
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            2. Re-Upload Save File to Resume
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-5 text-center transition cursor-pointer ${
              dragging
                ? 'border-emerald-400 bg-emerald-500/20'
                : 'border-slate-700 bg-slate-950/70 hover:border-emerald-400/60 hover:bg-emerald-500/10'
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-300">
              <Upload className="h-5 w-5" />
            </div>
            <div className="text-xs font-bold text-slate-100">
              Click to choose a <code className="text-emerald-300">.json</code> save file or drag &amp; drop here
            </div>
            <div className="text-[11px] text-slate-400">
              Restores all worlds, stars, XP, Blitz 3D records, Cheat Codex notes, and code drafts
            </div>
          </div>

          {/* Preview Card before confirming */}
          {preview && (
            <div className="rounded-xl border border-amber-400/50 bg-amber-500/10 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
                  <FileJson className="h-4 w-4 text-amber-400" />
                  Ready to Restore: {preview.fileName}
                </div>
                {preview.exportedAt && (
                  <span className="text-[10px] text-slate-400">
                    {new Date(preview.exportedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-3 font-mono-code text-xs text-slate-200">
                <span>XP: <strong className="text-cyan-300">{preview.xp}</strong></span>
                <span>Worlds: <strong className="text-emerald-300">{preview.worldsCleared}/{ALL_WORLDS.length}</strong></span>
                <span className="flex items-center gap-1">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  <strong className="text-amber-300">{preview.totalStars}</strong>
                </span>
                <span>Blitz Best: <strong className="text-rose-300">{preview.blitzHighScore}</strong></span>
                <span>Lang: <strong className="text-violet-300">{preview.preferredLanguage}</strong></span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleConfirmRestore}
                  className="flex items-center gap-1.5 rounded-xl border border-emerald-400/60 bg-emerald-500/25 px-4 py-2 text-xs font-bold text-emerald-100 hover:bg-emerald-500/35 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" /> Restore &amp; Resume From Here
                </button>
                <button
                  onClick={() => setPreview(null)}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Optional Paste JSON fallback */}
          <div>
            <button
              onClick={() => setShowPasteBox((v) => !v)}
              className="text-[11px] font-semibold text-slate-400 hover:text-cyan-300 underline underline-offset-2 cursor-pointer"
            >
              {showPasteBox ? 'Hide raw JSON paste box' : 'Or paste raw JSON manually'}
            </button>
            {showPasteBox && (
              <div className="mt-2 space-y-2">
                <textarea
                  rows={4}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste exported JSON save here..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 font-mono-code text-[11px] text-slate-200 focus:border-cyan-400/40 focus:outline-none"
                />
                <button
                  onClick={handleImportPasted}
                  disabled={!pasteText.trim()}
                  className="rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-100 hover:bg-emerald-500/25 disabled:opacity-40 cursor-pointer"
                >
                  Restore Pasted JSON
                </button>
              </div>
            )}
          </div>
        </div>

        {status && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
              status.ok
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-500/50 bg-rose-500/15 text-rose-200'
            }`}
          >
            {status.text}
          </div>
        )}

        {/* 3D Player Sigil Cosmetics Wardrobe */}
        <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-3.5 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-violet-300">
            3D Boss Arena Sigil Evolutions
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SIGIL_SKINS.map((sk) => {
              const unlocked = sk.unlockCheck(worldProgress);
              const active = equippedSigilSkin === sk.id;
              return (
                <button
                  key={sk.id}
                  disabled={!unlocked}
                  onClick={() => {
                    equipSigilSkin(sk.id);
                    sfx.click(soundEnabled);
                  }}
                  className={`rounded-lg border p-2 text-left text-[11px] transition ${
                    active
                      ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                      : unlocked
                        ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-violet-400/50 cursor-pointer'
                        : 'border-slate-800 bg-slate-950/60 text-slate-500 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div className="font-bold">{sk.name}</div>
                  <div className="text-[10px] opacity-75">{unlocked ? (active ? 'Equipped ★' : 'Unlocked') : sk.requirement}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* FSRS Rust Time Simulator */}
        <div className="rounded-xl border border-orange-500/25 bg-orange-500/5 p-3.5 space-y-2">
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

        {/* SECTION 3: RESET PROGRESS */}
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
              <RotateCcw className="h-4 w-4" /> 3. Reset Progress
            </div>
            <span className="text-[11px] text-slate-400">Start fresh from 0 XP</span>
          </div>

          {!confirmingReset ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-400">
                Wipes all worlds, stars, XP, Blitz 3D records, personal notes, and draft code back to a clean slate.
              </p>
              <button
                onClick={() => {
                  sfx.click(soundEnabled);
                  setConfirmingReset(true);
                }}
                className="flex items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Reset Campaign
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-rose-400/60 bg-rose-950/40 p-3.5 space-y-3">
              <div className="flex items-start gap-2 text-xs text-rose-100">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <div>
                  <strong>Confirm full reset?</strong> This clears all local progress ({xp} XP, {currentCleared}/{ALL_WORLDS.length} Worlds, {currentStars} Stars). You can download a JSON backup first.
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Download Backup First
                </button>
                <button
                  onClick={() => {
                    resetProgress();
                    setPreview(null);
                    setConfirmingReset(false);
                    sfx.shieldBreak(soundEnabled);
                    setStatus({ ok: true, text: 'Campaign reset! Starting fresh from 0 XP.' });
                    onReset?.();
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-rose-400/70 bg-rose-600/35 px-3.5 py-1.5 text-xs font-bold text-rose-100 hover:bg-rose-600/50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Yes, Reset Everything
                </button>
                <button
                  onClick={() => setConfirmingReset(false)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end border-t border-slate-800 pt-3">
          <button
            onClick={() => {
              setConfirmingReset(false);
              onClose();
            }}
            className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
