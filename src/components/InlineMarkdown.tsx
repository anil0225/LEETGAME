import React from 'react';

interface Props {
  text: string;
  className?: string;
}

/**
 * Lightweight, XSS-safe inline Markdown renderer for problem statements,
 * hints, examples, and Codex notes. Renders `inline code` and **bold** spans
 * without touching math expressions like O(N * M).
 */
export const InlineMarkdown: React.FC<Props> = ({ text, className }) => {
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  const parts = text.split(tokenRegex);

  return (
    <span className={className}>
      {parts.map((part, i) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={i}
              className="mx-0.5 rounded border border-slate-700/80 bg-slate-900/90 px-1.5 py-0.5 font-mono-code text-[0.88em] text-cyan-200"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
          return (
            <strong key={i} className="font-semibold text-slate-100">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </span>
  );
};
