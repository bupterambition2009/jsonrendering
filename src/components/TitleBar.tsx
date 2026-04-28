import { useAppStore } from '../store';

export function TitleBar() {
  const activeFile = useAppStore((s) => s.activeFile);
  const pipeline = useAppStore((s) => s.getActivePipeline());

  return (
    <header className="titlebar">
      <div className="traffic">
        <i /><i /><i />
      </div>
      <div className="brand">
        pipeline<em>.</em>
      </div>
      <div className="path">
        workspace <span>/</span> {activeFile ?? 'untitled'}
      </div>

      <div className="center-chip">
        <i className="dot" />
        <span>{pipeline ? `${pipeline.stages.length} stages · ${pipeline.stages.reduce((n, s) => n + s.tasks.length, 0)} tasks` : 'no pipeline'}</span>
      </div>

      <div className="actions">
        <button title="Run">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
            <path d="M7 5v14l12-7z" />
          </svg>
        </button>
        <button title="Share">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="6" cy="12" r="2" />
            <circle cx="18" cy="6" r="2" />
            <circle cx="18" cy="18" r="2" />
            <path d="M8 11l8-4M8 13l8 4" />
          </svg>
        </button>
        <button title="More">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
            <circle cx="6" cy="12" r="1.4" />
            <circle cx="12" cy="12" r="1.4" />
            <circle cx="18" cy="12" r="1.4" />
          </svg>
        </button>
      </div>
    </header>
  );
}
