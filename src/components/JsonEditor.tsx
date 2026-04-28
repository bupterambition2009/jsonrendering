import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppStore } from '../store';
import type { Pipeline } from '../types';

function validatePipeline(data: unknown): { ok: true; pipeline: Pipeline } | { ok: false; error: string } {
  if (typeof data !== 'object' || data === null) return { ok: false, error: 'root must be an object' };
  const d = data as Record<string, unknown>;
  if (typeof d.name !== 'string') return { ok: false, error: '`name` must be a string' };
  if (typeof d.description !== 'string') return { ok: false, error: '`description` must be a string' };
  if (!Array.isArray(d.stages)) return { ok: false, error: '`stages` must be an array' };
  for (let i = 0; i < d.stages.length; i++) {
    const s = d.stages[i] as Record<string, unknown>;
    if (!s || typeof s.id !== 'string') return { ok: false, error: `stages[${i}].id must be a string` };
    if (typeof s.name !== 'string') return { ok: false, error: `stages[${i}].name must be a string` };
    if (!Array.isArray(s.tasks)) return { ok: false, error: `stages[${i}].tasks must be an array` };
    for (let j = 0; j < s.tasks.length; j++) {
      const t = s.tasks[j] as Record<string, unknown>;
      if (!t || typeof t.id !== 'string') return { ok: false, error: `stages[${i}].tasks[${j}].id must be a string` };
      if (typeof t.name !== 'string') return { ok: false, error: `stages[${i}].tasks[${j}].name must be a string` };
      if (typeof t.type !== 'string') return { ok: false, error: `stages[${i}].tasks[${j}].type must be a string` };
      if (typeof t.status !== 'string') return { ok: false, error: `stages[${i}].tasks[${j}].status must be a string` };
      if (!Array.isArray(t.dependencies)) return { ok: false, error: `stages[${i}].tasks[${j}].dependencies must be an array` };
    }
  }
  return { ok: true, pipeline: data as Pipeline };
}

function errorLine(text: string, message: string): number | null {
  const m = message.match(/position\s+(\d+)/i);
  if (!m) return null;
  const pos = parseInt(m[1], 10);
  if (Number.isNaN(pos)) return null;
  return text.slice(0, pos).split('\n').length;
}

export function JsonEditor() {
  const activeFile = useAppStore((s) => s.activeFile);
  const pipeline = useAppStore((s) => s.getActivePipeline());
  const savePipeline = useAppStore((s) => s.savePipeline);
  const resetPipeline = useAppStore((s) => s.resetPipeline);
  const dirty = useAppStore((s) => activeFile ? s.dirtyFiles.has(activeFile) : false);

  const original = useMemo(
    () => (pipeline ? JSON.stringify(pipeline, null, 2) : ''),
    [pipeline],
  );

  const [draft, setDraft] = useState(original);
  const [error, setError] = useState<{ line: number | null; message: string } | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraft(original);
    setError(null);
  }, [activeFile, original]);

  useEffect(() => {
    if (!draft) { setError(null); return; }
    try {
      const parsed = JSON.parse(draft);
      const check = validatePipeline(parsed);
      if (check.ok === false) setError({ line: null, message: check.error });
      else setError(null);
    } catch (e) {
      const msg = (e as Error).message;
      setError({ line: errorLine(draft, msg), message: msg });
    }
  }, [draft]);

  const handleScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const lineCount = useMemo(() => draft.split('\n').length, [draft]);
  const modified = draft !== original;

  const handleFormat = () => {
    try {
      const parsed = JSON.parse(draft);
      setDraft(JSON.stringify(parsed, null, 2));
    } catch {
      /* ignore — error is already surfaced */
    }
  };

  const handleSave = () => {
    if (!activeFile || error) return;
    try {
      const parsed = JSON.parse(draft);
      const check = validatePipeline(parsed);
      if (!check.ok) return;
      savePipeline(activeFile, check.pipeline);
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 1200);
    } catch {
      /* no-op */
    }
  };

  const handleReset = () => {
    if (!activeFile) return;
    resetPipeline(activeFile);
    setDraft(original);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = draft.slice(0, start) + '  ' + draft.slice(end);
      setDraft(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      e.preventDefault();
      handleSave();
    }
  };

  if (!activeFile || !pipeline) {
    return (
      <div className="editor-wrap">
        <div className="canvas-empty">no file selected —</div>
      </div>
    );
  }

  const errLine = error?.line ?? null;
  const bytes = new Blob([draft]).size;

  return (
    <div className="editor-wrap">
      <div className="editor-toolbar">
        <div className="eyebrow">Raw JSON · {activeFile}</div>
        <div className="editor-meta">
          <span>{lineCount} lines</span>
          <span>·</span>
          <span>{bytes} B</span>
          {dirty && <><span>·</span><span className="dirty">● modified</span></>}
        </div>
        <div className="editor-actions">
          <button onClick={handleFormat} title="Format (prettify)">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 6h16M4 12h10M4 18h16" />
            </svg>
            Format
          </button>
          <button onClick={handleReset} disabled={!dirty && !modified} title="Revert to original">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            Reset
          </button>
          <button
            className="primary"
            onClick={handleSave}
            disabled={!!error || !modified}
            title="Save (⌘S)"
          >
            {savedFlash ? '✓ saved' : 'Save'}
          </button>
        </div>
      </div>

      <div className="editor-body">
        <div className="gutter" ref={gutterRef}>
          {Array.from({ length: lineCount }, (_, i) => (
            <div
              key={i}
              className={`gutter-line ${errLine === i + 1 ? 'err' : ''}`}
            >
              {i + 1}
            </div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          className="editor-textarea"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
        />
      </div>

      <div className={`editor-status ${error ? 'err' : 'ok'}`}>
        {error ? (
          <>
            <span className="tag">PARSE ERROR</span>
            <span className="msg">{error.message}</span>
            {errLine && <span className="loc">line {errLine}</span>}
          </>
        ) : (
          <>
            <span className="tag ok">SCHEMA OK</span>
            <span className="msg">
              {pipeline.stages.length} stages · {pipeline.stages.reduce((n, s) => n + s.tasks.length, 0)} tasks · ready to save
            </span>
          </>
        )}
      </div>
    </div>
  );
}
