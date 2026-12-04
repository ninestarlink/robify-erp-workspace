export type ID = string

export type ProjectStatus = 'active' | 'paused' | 'done'

/** 任务状态为派生状态，不落库；locked 由任务流前置依赖计算 */
export type TaskStatus = 'done' | 'doing' | 'ready' | 'locked' | 'empty'

export interface FileMeta {
  name: string
  size: number
  type: string
  uploadedAt: string
}

export interface Checkpoint {
  id: ID
  taskId: ID
  title: string
  required: boolean
  /** 勾选状态 */
  done: boolean
  /** 上传状态，与勾选状态完全独立 */
  file: FileMeta | null
  createdAt: string
}

export interface Task {
  id: ID
  projectId: ID
  /** 展示用短编号 A / B / C ... */
  seq: string
  title: string
  owner: string
  /** 是否手动标记完成，仅用于“无检查点任务”的兜底 */
  manualDone: boolean
  checkpointIds: ID[]
  createdAt: string
}

export interface TaskFlow {
  id: ID
  projectId: ID
  name: string
  /** 有序任务引用（不复制任务数据） */
  taskIds: ID[]
  /** 可维护的依赖关系：taskId -> 前置 taskId 列表 */
  dependencies: Record<ID, ID[]>
}

export type TicketBlock =
  | { id: ID; type: 'text'; text: string }
  | { id: ID; type: 'taskRef'; taskId: ID }

export interface Ticket {
  id: ID
  projectId: ID
  title: string
  blocks: TicketBlock[]
  updatedAt: string
}

export interface Project {
  id: ID
  code: string
  name: string
  owner: string
  status: ProjectStatus
  createdAt: string
  taskIds: ID[]
  flowIds: ID[]
  ticketId: ID
}

export interface StoreState {
  version: 1
  projects: Record<ID, Project>
  tasks: Record<ID, Task>
  checkpoints: Record<ID, Checkpoint>
  flows: Record<ID, TaskFlow>
  tickets: Record<ID, Ticket>
}

export interface CheckpointStat {
  done: number
  total: number
  requiredDone: number
  requiredTotal: number
}

export interface TaskView {
  task: Task
  status: TaskStatus
  stat: CheckpointStat
  completed: boolean
  locked: boolean
  blockedBy: Task[]
}

export interface ProjectView {
  project: Project
  tasks: TaskView[]
  taskMap: Record<ID, TaskView>
  flows: TaskFlow[]
  taskStat: { done: number; total: number }
  checkpointStat: CheckpointStat
}
