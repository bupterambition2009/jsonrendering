import { useAppStore } from '../store';

export function StatusBar() {
  const pipeline = useAppStore((s) => s.getActivePipeline());
  const activeFile = useAppStore((s) => s.activeFile);
  const task = useAppStore((s) => s.selectedTask);

  return (
    <footer className="statusbar">
      <div className="sb-item accent">
        <i />
        <span>main</span>
      </div>
      <div className="sb-item">
        <span>utf-8</span>
      </div>
      <div className="sb-item">
        <span>json</span>
      </div>
      <div className="sb-item">
        <span>{activeFile ?? '—'}</span>
      </div>
      <div className="sb-spacer" />
      {task && (
        <div className="sb-item">
          <span>selected: {task.id}</span>
        </div>
      )}
      <div className="sb-item">
        <span>{pipeline?.stages.length ?? 0} stages</span>
      </div>
      <div className="sb-item">
        <span>ln 1 · col 1</span>
      </div>
    </footer>
  );
}
