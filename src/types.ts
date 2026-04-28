export type TaskStatus = 'success' | 'running' | 'failed' | 'pending' | 'skipped';

export type TaskType =
  | 'source'
  | 'build'
  | 'test'
  | 'sign'
  | 'package'
  | 'deploy'
  | 'notify';

export interface Task {
  id: string;
  name: string;
  type: TaskType;
  status: TaskStatus;
  dependencies: string[];
  duration?: string;
  detail?: string;
}

export interface Stage {
  id: string;
  name: string;
  tasks: Task[];
}

export interface Pipeline {
  name: string;
  description: string;
  stages: Stage[];
}

export interface FileNode {
  id: string;
  name: string;
  type: 'file' | 'folder';
  children?: FileNode[];
  disabled?: boolean;
}
