import { useMemo } from 'react';
import { useAppStore } from '../store';
import { fileTree, pipelineRegistry } from '../data';
import type { FileNode } from '../types';

function countFiles(nodes: FileNode[]): number {
  return nodes.reduce((n, node) => {
    if (node.type === 'file') return n + 1;
    return n + countFiles(node.children ?? []);
  }, 0);
}

function filterTree(nodes: FileNode[], q: string): FileNode[] {
  if (!q) return nodes;
  const lq = q.toLowerCase();
  return nodes
    .map((n) => {
      if (n.type === 'folder') {
        const filtered = filterTree(n.children ?? [], q);
        if (filtered.length || n.name.toLowerCase().includes(lq)) {
          return { ...n, children: filtered };
        }
        return null;
      }
      return n.name.toLowerCase().includes(lq) ? n : null;
    })
    .filter(Boolean) as FileNode[];
}

function Row({ node, depth = 0 }: { node: FileNode; depth?: number }) {
  const activeFile = useAppStore((s) => s.activeFile);
  const expanded = useAppStore((s) => s.expandedFolders);
  const toggleFolder = useAppStore((s) => s.toggleFolder);
  const setActiveFile = useAppStore((s) => s.setActiveFile);

  if (node.type === 'folder') {
    const isOpen = expanded.has(node.id);
    return (
      <>
        <div
          className="tree-row"
          onClick={() => toggleFolder(node.id)}
          style={{ paddingLeft: 14 + depth * 14 }}
        >
          <span className={`chev ${isOpen ? 'open' : ''}`}>
            <svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor">
              <path d="M9 6l6 6-6 6z" />
            </svg>
          </span>
          <span className="icon">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.3">
              <path d="M3 6h6l2 2h10v11H3z" />
            </svg>
          </span>
          <span className="name">{node.name}</span>
        </div>
        {isOpen && (
          <div className="tree-children">
            {(node.children ?? []).map((c) => (
              <Row key={c.id} node={c} depth={depth + 1} />
            ))}
          </div>
        )}
      </>
    );
  }

  const isActive = activeFile === node.id;
  const hasPipeline = !!pipelineRegistry[node.id];

  return (
    <div
      className={`tree-row ${isActive ? 'active' : ''} ${node.disabled ? 'disabled' : ''}`}
      onClick={() => !node.disabled && hasPipeline && setActiveFile(node.id)}
      style={{ paddingLeft: 14 + depth * 14 + 14 }}
    >
      <span className="icon">
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.3">
          <path d="M7 3h8l4 4v14H7z" />
          <path d="M14 3v5h5" />
        </svg>
      </span>
      <span className="name">{node.name}</span>
      {hasPipeline && <span className="badge">JSON</span>}
    </div>
  );
}

export function Explorer() {
  const search = useAppStore((s) => s.search);
  const setSearch = useAppStore((s) => s.setSearch);

  const filtered = useMemo(() => filterTree(fileTree, search), [search]);
  const total = useMemo(() => countFiles(fileTree), []);

  return (
    <div className="explorer">
      <div className="explorer-header">
        <div className="explorer-title">
          <h2>Explorer</h2>
          <span className="count">{total} FILES</span>
        </div>
        <div className="search-input">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="11" cy="11" r="6" />
            <path d="M20 20l-4-4" />
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="search files…"
          />
        </div>
      </div>

      <div className="tree">
        {filtered.map((n) => (
          <Row key={n.id} node={n} />
        ))}
      </div>

      <div className="explorer-footer">
        <span>WORKSPACE</span>
        <span>● live</span>
      </div>
    </div>
  );
}
