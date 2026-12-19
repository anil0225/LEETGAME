import React, { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { bracketMatching, HighlightStyle, syntaxHighlighting, indentUnit } from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { tags } from '@lezer/highlight';
import { Language } from '../types/game';

interface Props {
  value: string;
  language: Language;
  onChange: (val: string) => void;
  onRunShortcut?: () => void;
}

const arcaneHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: '#38bdf8', fontWeight: '600' },
  { tag: [tags.name, tags.deleted, tags.character, tags.propertyName, tags.macroName], color: '#e2e8f0' },
  { tag: [tags.function(tags.variableName), tags.labelName], color: '#c084fc' },
  { tag: [tags.color, tags.constant(tags.name), tags.standard(tags.name)], color: '#f59e0b' },
  { tag: [tags.definition(tags.name), tags.separator], color: '#94a3b8' },
  { tag: [tags.number, tags.changed, tags.annotation, tags.modifier, tags.self, tags.namespace], color: '#fbbf24' },
  { tag: [tags.string, tags.inserted], color: '#34d399' },
  { tag: [tags.comment, tags.meta], color: '#64748b', fontStyle: 'italic' },
  { tag: [tags.operator, tags.operatorKeyword], color: '#22d3ee' },
  { tag: [tags.typeName, tags.className], color: '#f472b6' },
  { tag: [tags.bool, tags.null], color: '#fb7185' },
]);

const arcaneTheme = EditorView.theme(
  {
    '&': {
      backgroundColor: '#070b14',
      color: '#e2e8f0',
      height: '100%',
    },
    '.cm-content': {
      caretColor: '#22d3ee',
      padding: '12px 0',
    },
    '.cm-cursor, .cm-dropCursor': {
      borderLeftColor: '#22d3ee',
      borderLeftWidth: '2px',
    },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
      backgroundColor: 'rgba(34, 211, 238, 0.22)',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(34, 211, 238, 0.05)',
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'rgba(34, 211, 238, 0.08)',
      color: '#22d3ee',
    },
  },
  { dark: true }
);

export const CodeEditor: React.FC<Props> = ({ value, language, onChange, onRunShortcut }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRunShortcut);

  onChangeRef.current = onChange;
  onRunRef.current = onRunShortcut;

  useEffect(() => {
    if (!containerRef.current) return;
    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        EditorView.lineWrapping,
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        bracketMatching(),
        indentUnit.of(language === 'python' ? '    ' : '  '),
        language === 'python' ? python() : javascript(),
        syntaxHighlighting(arcaneHighlight),
        arcaneTheme,
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              onRunRef.current?.();
              return true;
            },
          },
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: containerRef.current });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Rebuild editor when language changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  // Sync external programmatic updates (e.g. Reset Starter or Insert Snippet)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  return <div ref={containerRef} className="h-full w-full overflow-hidden rounded-xl border border-cyan-500/20" />;
};
