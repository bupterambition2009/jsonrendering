import { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '../store';
import type { Task, TaskStatus, TaskType } from '../types';

const labels: Record<TaskStatus, string> = {
  success: 'success',
  running: 'running',
  failed: 'failed',
  pending: 'pending',
  skipped: 'skipped',
};

const VALID_STATUS: TaskStatus[] = ['success', 'running', 'failed', 'pending', 'skipped'];
const VALID_TYPES: TaskType[] = ['source', 'build', 'test', 'sign', 'package', 'deploy', 'notify'];

type TaskValidation =
  | { ok: true; task: Task }
  | { ok: false; error: string };

function validateTask(data: unknown, originalId: string): TaskValidation {
  if (typeof data !== 'object' || data === null) return { ok: false, error: 'root must be an object' };
  const d = data as Record<string, unknown>;
  if (typeof d.id !== 'string') return { ok: false, error: '`id` must be a string' };
  if (d.id !== originalId) return { ok: false, error: '`id` cannot be changed (breaks dependency graph)' };
  if (typeof d.name !== 'string') return { ok: false, error: '`name` must be a string' };
  if (typeof d.type !== 'string') return { ok: false, error: '`type` must be a string' };
  if (!VALID_TYPES.includes(d.type as TaskType)) {
    return { ok: false, error: `\`type\` must be one of: ${VALID_TYPES.join(', ')}` };
  }
  if (typeof d.status !== 'string') return { ok: false, error: '`status` must be a string' };
  if (!VALID_STATUS.includes(d.status as TaskStatus)) {
    return { ok: false, error: `\`status\` must be one of: ${VALID_STATUS.join(', ')}` };
  }
  if (!Array.isArray(d.dependencies)) return { ok: false, error: '`dependencies` must be an array' };
  if (!d.dependencies.every((x) => typeof x === 'string')) {
    return { ok: false, error: '`dependencies` items must be strings' };
  }
  if (d.duration !== undefined && typeof d.duration !== 'string') {
    return { ok: false, error: '`duration` must be a string or omitted' };
  }
  if (d.detail !== undefined && typeof d.detail !== 'string') {
    return { ok: false, error: '`detail` must be a string or omitted' };
  }
  return { ok: true, task: data as Task };
}

interface RawEditorProps {
  task: Task;
  fileId: string;
  knownTaskIds: Set<string>;
}

function RawEditor({ task, fileId, knownTaskIds }: RawEditorProps) {
  const updateTask = useAppStore((s) => s.updateTask);
  const [editing, setEditing] = useState(false);
  const original = useMemo(() => JSON.stringify(task, null, 2), [task]);
  const [draft, setDraft] = useState(original);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    setDraft(original);
    setEditing(false);
    setError(null);
  }, [task.id, original]);

  useEffect(() => {
    if (!editing) return;
    try {
      const parsed = JSON.parse(draft);
      const v = validateTask(parsed, task.id);
      if (v.ok === false) {
        setError(v.error);
        return;
      }
      const unknownDeps = v.task.dependencies.filter((d) => !knownTaskIds.has(d) && d !== task.id);
      if (unknownDeps.length > 0) {
        setError(`unknown dependency id: ${unknownDeps.join(', ')}`);
        return;
      }
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [draft, editing, task.id, knownTaskIds]);

  const modified = draft !== original;

  const handleSave = () => {
    try {
      const parsed = JSON.parse(draft);
      const v = validateTask(parsed, task.id);
      if (v.ok === false) return;
      const ok = updateTask(fileId, task.id, v.task);
      if (ok) {
        setEditing(false);
        setFlash(true);
        setTimeout(() => setFlash(false), 1200);
      }
    } catch {
      /* no-op */
    }
  };

  const handleCancel = () => {
    setDraft(original);
    setError(null);
    setEditing(false);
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
      if (!error && modified) handleSave();
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      handleCancel();
    }
  };

  return (
    <div className="field">
      <div className="raw-head">
        <span className="k">raw</span>
        <div className="raw-actions">
          {!editing ? (
            <button className="raw-btn" onClick={() => setEditing(true)}>
              <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M4 20h4l10-10-4-4L4 16z" />
                <path d="M14 6l4 4" />
              </svg>
              Edit
            </button>
          ) : (
            <>
              <button className="raw-btn" onClick={handleCancel} title="Discard (Esc)">Cancel</button>
              <button
                className="raw-btn primary"
                onClick={handleSave}
                disabled={!!error || !modified}
                title="Save (⌘S)"
              >
                {flash ? '✓ synced' : 'Save'}
              </button>
            </>
          )}
        </div>
      </div>

      {editing ? (
        <>
          <textarea
            className={`raw-textarea ${error ? 'err' : ''}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            rows={Math.min(18, draft.split('\n').length + 1)}
          />
          <div className={`raw-hint ${error ? 'err' : 'ok'}`}>
            {error ? (
              <>
                <span className="tag">ERR</span>
                <span>{error}</span>
              </>
            ) : (
              <>
                <span className="tag ok">OK</span>
                <span>
                  valid · changes will sync to canvas & json editor
                </span>
              </>
            )}
          </div>
        </>
      ) : (
        <pre className="raw-view">{original}</pre>
      )}
    </div>
  );
}

export function DetailsPanel() {
  const task = useAppStore((s) => s.selectedTask);
  const pipeline = useAppStore((s) => s.getActivePipeline());
  const activeFile = useAppStore((s) => s.activeFile);

  if (!task) {
    const total = pipeline?.stages.reduce((n, s) => n + s.tasks.length, 0) ?? 0;
    const counts = { success: 0, running: 0, failed: 0, pending: 0, skipped: 0 } as Record<TaskStatus, number>;
    pipeline?.stages.forEach((s) => s.tasks.forEach((t) => (counts[t.status] += 1)));
    return (
      <section className="details">
        <div>
          <div className="eyebrow">Overview</div>
          <h3 style={{ marginTop: 6 }}>{pipeline?.name ?? 'No pipeline selected'}</h3>
        </div>
        <div className="details-empty">
          <div className="stat-row">
            <span className="k">tasks</span>
            <span className="v">
              {String(total).padStart(2, '0')} <em>total</em>
            </span>
          </div>
          <div className="stat-row">
            <span className="k">stages</span>
            <span className="v">{String(pipeline?.stages.length ?? 0).padStart(2, '0')}</span>
          </div>
          <div className="stat-row">
            <span className="k">success</span>
            <span className="v">{counts.success}</span>
          </div>
          <div className="stat-row">
            <span className="k">running</span>
            <span className="v">{counts.running}</span>
          </div>
          <div className="stat-row">
            <span className="k">failed</span>
            <span className="v">{counts.failed}</span>
          </div>
          <div className="stat-row">
            <span className="k">pending</span>
            <span className="v">{counts.pending}</span>
          </div>
        </div>
        <div className="empty">— click a node to inspect —</div>
      </section>
    );
  }

  const knownTaskIds = new Set<string>();
  pipeline?.stages.forEach((s) => s.tasks.forEach((t) => knownTaskIds.add(t.id)));

  return (
    <section className="details">
      <div>
        <div className="eyebrow">Task · {task.type}</div>
        <h3 style={{ marginTop: 6 }}>{task.name}</h3>
      </div>

      <div>
        <span className={`status-pill status-${task.status}`}>
          <i />
          {labels[task.status]}
        </span>
      </div>

      {task.detail && (
        <div className="field">
          <span className="k">context</span>
          <span className="v" style={{ fontFamily: 'var(--sans)', color: 'var(--fg-dim)', fontSize: 12.5 }}>
            {task.detail}
          </span>
        </div>
      )}

      <div className="field">
        <span className="k">task id</span>
        <span className="v">{task.id}</span>
      </div>

      <div className="field">
        <span className="k">type</span>
        <span className="v">{task.type}</span>
      </div>

      <div className="field">
        <span className="k">duration</span>
        <span className="v">{task.duration ?? '—'}</span>
      </div>

      <div className="field">
        <span className="k">dependencies</span>
        {task.dependencies.length === 0 ? (
          <span className="v" style={{ color: 'var(--fg-ghost)' }}>none</span>
        ) : (
          <div className="deps">
            {task.dependencies.map((d) => (
              <span key={d} className="tag">{d}</span>
            ))}
          </div>
        )}
      </div>

      {activeFile && (
        <RawEditor task={task} fileId={activeFile} knownTaskIds={knownTaskIds} />
      )}
    </section>
  );
}
