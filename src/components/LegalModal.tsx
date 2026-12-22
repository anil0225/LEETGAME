import React, { useEffect } from 'react';
import { FileText, ShieldCheck, X } from 'lucide-react';

export type LegalDocType = 'privacy' | 'terms' | null;

interface Props {
  doc: LegalDocType;
  onClose: () => void;
}

export const LegalModal: React.FC<Props> = ({ doc, onClose }) => {
  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc, onClose]);

  if (!doc) return null;

  const isPrivacy = doc === 'privacy';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="arcane-panel w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl border border-cyan-500/35 bg-[#080d1a]/98 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4 shrink-0">
          <div className="flex items-center gap-2.5">
            {isPrivacy ? (
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
            ) : (
              <FileText className="h-5 w-5 text-cyan-400" />
            )}
            <div>
              <h2 className="font-display text-lg font-bold text-slate-100">
                {isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
              </h2>
              <p className="text-[11px] text-slate-400">Effective Date: December 22, 2026 • LEETGAME</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close legal modal"
            className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs sm:text-sm leading-relaxed text-slate-300">
          {isPrivacy ? (
            <>
              <section className="space-y-1.5">
                <h3 className="font-bold text-slate-100">1. Local-First, Client-Side Execution</h3>
                <p>
                  LEETGAME runs Python 3 (via Pyodide WebAssembly) and JavaScript (via Web Workers) 100% inside your browser. Your code submissions, personal Codex notes, and test inputs are never uploaded to a backend execution server.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-bold text-slate-100">2. Browser Storage (localStorage)</h3>
                <p>
                  Your XP, mastery stars, code drafts, language preference, and Cheat Codex notes are stored exclusively in your browser&apos;s <code>localStorage</code> under key <code>leetgame-save-v1</code>. You can export, back up, or permanently delete all saved data at any time via <strong>Save / Load</strong>.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-bold text-slate-100">3. Analytics &amp; Third-Party Assets</h3>
                <p>
                  LEETGAME does not sell personal data or require user accounts. Static assets (such as Google Fonts and Pyodide WASM packages via CDN) are fetched directly by your browser. If privacy-friendly, cookieless aggregate pageview analytics are enabled, no cross-site tracking cookies or personally identifiable information are stored.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-bold text-slate-100">4. Contact &amp; Data Requests</h3>
                <p>
                  Because no account or personal profile is collected on our servers, clearing your browser storage or clicking <strong>Reset Campaign</strong> removes all local data immediately. For questions or feedback, open an issue at{' '}
                  <a
                    href="https://github.com/anil0225/LEETGAME/issues"
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-300 underline hover:text-cyan-200"
                  >
                    github.com/anil0225/LEETGAME/issues
                  </a>
                  .
                </p>
              </section>
            </>
          ) : (
            <>
              <section className="space-y-1.5">
                <h3 className="font-bold text-slate-100">1. Educational Purpose &amp; Acceptance</h3>
                <p>
                  LEETGAME (&ldquo;Arcane Circuitry DSA RPG&rdquo;) is a free, interactive educational tool for practicing data structures, algorithms, and coding interview patterns. By using this site, you agree to these terms.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-bold text-slate-100">2. Independent Project &amp; Trademark Disclaimer</h3>
                <p>
                  LEETGAME is an independent educational DSA trainer and is <strong>not affiliated with, endorsed by, or sponsored by LeetCode LLC</strong> or any third-party interview platform. All problem prompts, visual labs, boss narratives, and reference implementations are original educational materials.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-bold text-slate-100">3. Client-Side Code Execution &amp; Warranty</h3>
                <p>
                  All user-entered code executes locally inside your own browser tab/worker. The site is provided &ldquo;as is&rdquo; without warranties of any kind. Please export a JSON backup periodically if you want to preserve long-term campaign progress across browser resets.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-bold text-slate-100">4. External Links &amp; Future Sponsorships</h3>
                <p>
                  External links (such as GitHub repositories or optional clearly disclosed study resources) lead to third-party sites governed by their own policies.
                </p>
              </section>
            </>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-800 px-5 py-3 shrink-0 bg-slate-950/80">
          <button
            onClick={onClose}
            className="rounded-xl border border-cyan-400/50 bg-cyan-500/20 px-4 py-1.5 text-xs font-bold text-cyan-100 hover:bg-cyan-500/30 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
