import { useEffect, useRef } from 'react';
import { TitleBar } from './components/TitleBar';
import { Explorer } from './components/Explorer';
import { Canvas } from './components/Canvas';
import { JsonEditor } from './components/JsonEditor';
import { DetailsPanel } from './components/DetailsPanel';
import { StatusBar } from './components/StatusBar';
import { useAppStore } from './store';
import './App.css';

function App() {
  const sidebarWidth = useAppStore((s) => s.sidebarWidth);
  const setSidebarWidth = useAppStore((s) => s.setSidebarWidth);
  const dragging = useRef(false);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragging.current) return;
      setSidebarWidth(e.clientX - 44);
    };
    const onUp = () => (dragging.current = false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [setSidebarWidth]);

  return (
    <div className="shell">
      <TitleBar />
      <div className="workbench">
        <aside className="activity-bar">
          <button className="activity-btn active" title="Explorer">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M3 5h6l2 2h10v12H3z" />
            </svg>
          </button>
          <button className="activity-btn" title="Search">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4">
              <circle cx="11" cy="11" r="6" />
              <path d="M20 20l-4-4" />
            </svg>
          </button>
          <button className="activity-btn" title="Graph">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4">
              <circle cx="6" cy="6" r="2" />
              <circle cx="18" cy="6" r="2" />
              <circle cx="12" cy="18" r="2" />
              <path d="M7 7l4 10M17 7l-4 10" />
            </svg>
          </button>
          <button className="activity-btn" title="Settings" style={{ marginTop: 'auto' }}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v3M12 19v3M4 12H1M23 12h-3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" />
            </svg>
          </button>
        </aside>

        <aside className="sidebar" style={{ width: sidebarWidth }}>
          <Explorer />
          <div
            className="resizer"
            onMouseDown={() => (dragging.current = true)}
          />
        </aside>

        <main className="main">
          <ViewTabs />
          <DetailsPanel />
        </main>
      </div>
      <StatusBar />
    </div>
  );
}

function ViewTabs() {
  const mainView = useAppStore((s) => s.mainView);
  const setMainView = useAppStore((s) => s.setMainView);
  const activeFile = useAppStore((s) => s.activeFile);
  const dirty = useAppStore((s) => (activeFile ? s.dirtyFiles.has(activeFile) : false));

  return (
    <div className="view-stack">
      <div className="view-tabs">
        <button
          className={`view-tab ${mainView === 'canvas' ? 'active' : ''}`}
          onClick={() => setMainView('canvas')}
        >
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="6" cy="6" r="2" />
            <circle cx="18" cy="6" r="2" />
            <circle cx="12" cy="18" r="2" />
            <path d="M7 7l4 10M17 7l-4 10" />
          </svg>
          <span>Canvas</span>
        </button>
        <button
          className={`view-tab ${mainView === 'editor' ? 'active' : ''}`}
          onClick={() => setMainView('editor')}
        >
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M4 4h16v16H4z" />
            <path d="M8 8h8M8 12h8M8 16h5" />
          </svg>
          <span>Editor</span>
          {dirty && <i className="dirty-dot" />}
        </button>
        <div className="view-tabs-tail">
          <span className="file-name">{activeFile ?? '—'}</span>
        </div>
      </div>
      <div className="view-body">
        {mainView === 'canvas' ? <Canvas /> : <JsonEditor />}
      </div>
    </div>
  );
}

export default App;
