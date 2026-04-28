import { create } from 'zustand';
import { pipelineRegistry as initialRegistry } from './data';
import type { Pipeline, Task } from './types';

export type MainView = 'canvas' | 'editor';

interface AppState {
  activeFile: string | null;
  expandedFolders: Set<string>;
  sidebarWidth: number;
  search: string;
  selectedTask: Task | null;
  mainView: MainView;
  registry: Record<string, Pipeline>;
  dirtyFiles: Set<string>;
  setActiveFile: (id: string | null) => void;
  toggleFolder: (id: string) => void;
  setSidebarWidth: (w: number) => void;
  setSearch: (q: string) => void;
  setSelectedTask: (t: Task | null) => void;
  setMainView: (v: MainView) => void;
  savePipeline: (id: string, pipeline: Pipeline) => void;
  resetPipeline: (id: string) => void;
  updateTask: (fileId: string, taskId: string, nextTask: Task) => boolean;
  getActivePipeline: () => Pipeline | null;
}

export const useAppStore = create<AppState>((set, get) => ({
  activeFile: 'ios-release.json',
  expandedFolders: new Set(['folder-mobile', 'folder-desktop', 'folder-web']),
  sidebarWidth: 288,
  search: '',
  selectedTask: null,
  mainView: 'canvas',
  registry: { ...initialRegistry },
  dirtyFiles: new Set(),
  setActiveFile: (id) => set({ activeFile: id, selectedTask: null }),
  toggleFolder: (id) =>
    set((s) => {
      const next = new Set(s.expandedFolders);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { expandedFolders: next };
    }),
  setSidebarWidth: (w) => set({ sidebarWidth: Math.max(220, Math.min(520, w)) }),
  setSearch: (q) => set({ search: q }),
  setSelectedTask: (t) => set({ selectedTask: t }),
  setMainView: (v) => set({ mainView: v }),
  savePipeline: (id, pipeline) =>
    set((s) => {
      const dirty = new Set(s.dirtyFiles);
      dirty.add(id);
      return {
        registry: { ...s.registry, [id]: pipeline },
        dirtyFiles: dirty,
        selectedTask: null,
      };
    }),
  resetPipeline: (id) =>
    set((s) => {
      const dirty = new Set(s.dirtyFiles);
      dirty.delete(id);
      const original = initialRegistry[id];
      if (!original) return { dirtyFiles: dirty };
      return {
        registry: { ...s.registry, [id]: original },
        dirtyFiles: dirty,
        selectedTask: null,
      };
    }),
  updateTask: (fileId, taskId, nextTask) => {
    const state = get();
    const pipeline = state.registry[fileId];
    if (!pipeline) return false;
    let found = false;
    const nextStages = pipeline.stages.map((stage) => {
      if (!stage.tasks.some((t) => t.id === taskId)) return stage;
      return {
        ...stage,
        tasks: stage.tasks.map((t) => {
          if (t.id !== taskId) return t;
          found = true;
          return nextTask;
        }),
      };
    });
    if (!found) return false;
    const nextPipeline: Pipeline = { ...pipeline, stages: nextStages };
    const dirty = new Set(state.dirtyFiles);
    dirty.add(fileId);
    set({
      registry: { ...state.registry, [fileId]: nextPipeline },
      dirtyFiles: dirty,
      selectedTask:
        state.selectedTask && state.selectedTask.id === taskId ? nextTask : state.selectedTask,
    });
    return true;
  },
  getActivePipeline: () => {
    const id = get().activeFile;
    if (!id) return null;
    return get().registry[id] ?? null;
  },
}));
