import { useSyncExternalStore } from 'react'
import type { Checkpoint, FileMeta, ID, StoreState, Task } from '../types'
import { createSeedState } from '../data/seed'
import { computeProjectView } from '../lib/progress'
import { createId } from '../lib/utils'
import { clearState, loadState, saveState } from '../lib/storage'

export interface AppSnapshot {
  data: StoreState
  saveStatus: 'idle' | 'saving' | 'saved' | 'error'
  saveError: string | null
  lastSavedAt: number | null
  notice: string | null
}

export type ActionResult = { ok: boolean; message?: string; id?: string }

function nowIso(): string {
  return new Date().toISOString()
}

function nextSeq(tasks: Task[]): string {
  const used = new Set(tasks.map((t) => t.seq))
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  for (const ch of alphabet) if (!used.has(ch)) return ch
  let i = 1
  while (used.has(`T${i}`)) i += 1
  return `T${i}`
}

class ErpStore {
  private snapshot: AppSnapshot
  private listeners = new Set<() => void>()

  constructor() {
    const loaded = loadState()
    this.snapshot = {
      data: loaded.state,
      saveStatus: loaded.recovered ? 'error' : 'saved',
      saveError: loaded.error ?? null,
      lastSavedAt: loaded.recovered ? null : Date.now(),
      notice: loaded.error ?? null,
    }
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getSnapshot = (): AppSnapshot => this.snapshot

  private emit(): void {
    for (const listener of this.listeners) listener()
  }

  private commit(next: StoreState): ActionResult {
    this.snapshot = { ...this.snapshot, data: next, saveStatus: 'saving' }
    this.emit()
    const result = saveState(next)
    if (result.ok) {
      this.snapshot = {
        ...this.snapshot,
        saveStatus: 'saved',
        saveError: null,
        lastSavedAt: Date.now(),
        notice: null,
      }
    } else {
      this.snapshot = {
        ...this.snapshot,
        saveStatus: 'error',
        saveError: result.error,
        notice: result.error,
      }
    }
    this.emit()
    return result.ok ? { ok: true } : { ok: false, message: result.error }
  }

  retrySave = (): ActionResult => this.commit(this.snapshot.data)

  dismissNotice = (): void => {
    this.snapshot = { ...this.snapshot, notice: null }
    this.emit()
  }

  resetDemo = (): void => {
    clearState()
    this.snapshot = {
      ...this.snapshot,
      data: createSeedState(),
      saveStatus: 'saved',
      saveError: null,
      lastSavedAt: Date.now(),
      notice: '已恢复为演示数据',
    }
    const result = saveState(this.snapshot.data)
    if (!result.ok) {
      this.snapshot = { ...this.snapshot, saveStatus: 'error', saveError: result.error }
    }
    this.emit()
  }

  /** 锁定校验：锁定任务的检查点操作必须被拦截 */
  private guardTask(taskId: ID): ActionResult | null {
    const task = this.snapshot.data.tasks[taskId]
    if (!task) return { ok: false, message: '任务不存在' }
    const project = this.snapshot.data.projects[task.projectId]
    if (!project) return { ok: false, message: '项目不存在' }
    const view = computeProjectView(this.snapshot.data, project)
    const taskView = view.taskMap[taskId]
    if (taskView?.locked) {
      const blocker = taskView.blockedBy.map((t) => `任务${t.seq}`).join('、') || '前置任务'
      return {
        ok: false,
        message: `任务${task.seq}尚未解锁：需先完成${blocker}`,
      }
    }
    return null
  }

  toggleCheckpoint = (checkpointId: ID): ActionResult => {
    const { checkpoints, tasks } = this.snapshot.data
    const cp = checkpoints[checkpointId]
    if (!cp) return { ok: false, message: '检查点不存在' }
    const guard = this.guardTask(cp.taskId)
    if (guard) return guard
    const task = tasks[cp.taskId]
    if (!task) return { ok: false, message: '检查点未关联任务' }
    const nextCp: Checkpoint = { ...cp, done: !cp.done }
    return this.commit({
      ...this.snapshot.data,
      checkpoints: { ...checkpoints, [cp.id]: nextCp },
    })
  }

  setCheckpointFile = (checkpointId: ID, file: FileMeta | null): ActionResult => {
    const { checkpoints } = this.snapshot.data
    const cp = checkpoints[checkpointId]
    if (!cp) return { ok: false, message: '检查点不存在' }
    const guard = this.guardTask(cp.taskId)
    if (guard) return guard
    return this.commit({
      ...this.snapshot.data,
      checkpoints: {
        ...checkpoints,
        [cp.id]: { ...cp, file },
      },
    })
  }

  addCheckpoint = (taskId: ID, title: string, required: boolean): ActionResult => {
    const trimmed = title.trim()
    if (!trimmed) return { ok: false, message: '检查点名称不能为空' }
    const guard = this.guardTask(taskId)
    if (guard) return guard
    const { tasks, checkpoints } = this.snapshot.data
    const task = tasks[taskId]
    if (!task) return { ok: false, message: '任务不存在' }
    const cp: Checkpoint = {
      id: createId('cp'),
      taskId,
      title: trimmed,
      required,
      done: false,
      file: null,
      createdAt: nowIso(),
    }
    const result = this.commit({
      ...this.snapshot.data,
      checkpoints: { ...checkpoints, [cp.id]: cp },
      tasks: {
        ...tasks,
        [taskId]: { ...task, manualDone: false, checkpointIds: [...task.checkpointIds, cp.id] },
      },
    })
    return result.ok ? { ok: true, id: cp.id } : result
  }

  toggleCheckpointRequired = (checkpointId: ID): ActionResult => {
    const { checkpoints } = this.snapshot.data
    const cp = checkpoints[checkpointId]
    if (!cp) return { ok: false, message: '检查点不存在' }
    const guard = this.guardTask(cp.taskId)
    if (guard) return guard
    return this.commit({
      ...this.snapshot.data,
      checkpoints: { ...checkpoints, [cp.id]: { ...cp, required: !cp.required } },
    })
  }

  removeCheckpoint = (checkpointId: ID): ActionResult => {
    const { checkpoints, tasks } = this.snapshot.data
    const cp = checkpoints[checkpointId]
    if (!cp) return { ok: false, message: '检查点不存在' }
    const guard = this.guardTask(cp.taskId)
    if (guard) return guard
    const task = tasks[cp.taskId]
    if (!task) return { ok: false, message: '检查点未关联任务' }
    const nextCheckpoints = { ...checkpoints }
    delete nextCheckpoints[checkpointId]
    return this.commit({
      ...this.snapshot.data,
      checkpoints: nextCheckpoints,
      tasks: {
        ...tasks,
        [task.id]: { ...task, checkpointIds: task.checkpointIds.filter((id) => id !== checkpointId) },
      },
    })
  }

  setManualDone = (taskId: ID, value: boolean): ActionResult => {
    const guard = this.guardTask(taskId)
    if (guard) return guard
    const task = this.snapshot.data.tasks[taskId]
    if (!task) return { ok: false, message: '任务不存在' }
    if (task.checkpointIds.length > 0) {
      return { ok: false, message: '该任务已有检查点，完成状态由必选检查点自动计算' }
    }
    return this.commit({
      ...this.snapshot.data,
      tasks: { ...this.snapshot.data.tasks, [taskId]: { ...task, manualDone: value } },
    })
  }

  addTask = (projectId: ID, title: string, owner: string): ActionResult => {
    const trimmed = title.trim()
    if (!trimmed) return { ok: false, message: '任务名称不能为空' }
    const project = this.snapshot.data.projects[projectId]
    if (!project) return { ok: false, message: '项目不存在' }
    const projectTasks = project.taskIds
      .map((id) => this.snapshot.data.tasks[id])
      .filter(Boolean) as Task[]
    const task: Task = {
      id: createId('t'),
      projectId,
      seq: nextSeq(projectTasks),
      title: trimmed,
      owner: owner.trim() || '未分配',
      manualDone: false,
      checkpointIds: [],
      createdAt: nowIso(),
    }
    const result = this.commit({
      ...this.snapshot.data,
      tasks: { ...this.snapshot.data.tasks, [task.id]: task },
      projects: {
        ...this.snapshot.data.projects,
        [projectId]: { ...project, taskIds: [...project.taskIds, task.id] },
      },
    })
    return result.ok ? { ok: true, id: task.id } : result
  }

  createProject = (input: {
    code: string
    name: string
    owner: string
  }): ActionResult => {
    const code = input.code.trim()
    const name = input.name.trim()
    if (!code) return { ok: false, message: '项目编号不能为空' }
    if (!name) return { ok: false, message: '项目名称不能为空' }
    const exists = Object.values(this.snapshot.data.projects).some(
      (p) => p.code.toLowerCase() === code.toLowerCase(),
    )
    if (exists) return { ok: false, message: `项目编号 ${code} 已存在` }
    const projectId = createId('p')
    const ticketId = createId('ticket')
    const project = {
      id: projectId,
      code,
      name,
      owner: input.owner.trim() || '未分配',
      status: 'active' as const,
      createdAt: nowIso(),
      taskIds: [],
      flowIds: [],
      ticketId,
    }
    const result = this.commit({
      ...this.snapshot.data,
      projects: { ...this.snapshot.data.projects, [projectId]: project },
      tickets: {
        ...this.snapshot.data.tickets,
        [ticketId]: {
          id: ticketId,
          projectId,
          title: `${name} · 项目工单`,
          blocks: [
            {
              id: createId('blk'),
              type: 'text',
              text: '在此记录项目进展、结论与待办，可插入 ERP 任务卡片进行双向同步。',
            },
          ],
          updatedAt: nowIso(),
        },
      },
    })
    return result.ok ? { ok: true, id: projectId } : result
  }

  addTextBlock = (ticketId: ID, text = ''): ActionResult => {
    const ticket = this.snapshot.data.tickets[ticketId]
    if (!ticket) return { ok: false, message: '工单不存在' }
    const blockId = createId('blk')
    const result = this.commit({
      ...this.snapshot.data,
      tickets: {
        ...this.snapshot.data.tickets,
        [ticketId]: {
          ...ticket,
          blocks: [...ticket.blocks, { id: blockId, type: 'text', text }],
          updatedAt: nowIso(),
        },
      },
    })
    return result.ok ? { ok: true, id: blockId } : result
  }

  updateTextBlock = (ticketId: ID, blockId: ID, text: string): ActionResult => {
    const ticket = this.snapshot.data.tickets[ticketId]
    if (!ticket) return { ok: false, message: '工单不存在' }
    return this.commit({
      ...this.snapshot.data,
      tickets: {
        ...this.snapshot.data.tickets,
        [ticketId]: {
          ...ticket,
          blocks: ticket.blocks.map((b) => (b.id === blockId && b.type === 'text' ? { ...b, text } : b)),
          updatedAt: nowIso(),
        },
      },
    })
  }

  removeBlock = (ticketId: ID, blockId: ID): ActionResult => {
    const ticket = this.snapshot.data.tickets[ticketId]
    if (!ticket) return { ok: false, message: '工单不存在' }
    return this.commit({
      ...this.snapshot.data,
      tickets: {
        ...this.snapshot.data.tickets,
        [ticketId]: {
          ...ticket,
          blocks: ticket.blocks.filter((b) => b.id !== blockId),
          updatedAt: nowIso(),
        },
      },
    })
  }

  insertTaskRef = (ticketId: ID, taskId: ID): ActionResult => {
    const ticket = this.snapshot.data.tickets[ticketId]
    if (!ticket) return { ok: false, message: '工单不存在' }
    if (!this.snapshot.data.tasks[taskId]) return { ok: false, message: '任务不存在' }
    return this.commit({
      ...this.snapshot.data,
      tickets: {
        ...this.snapshot.data.tickets,
        [ticketId]: {
          ...ticket,
          blocks: [...ticket.blocks, { id: createId('blk'), type: 'taskRef', taskId }],
          updatedAt: nowIso(),
        },
      },
    })
  }
}

export const erpStore = new ErpStore()

export function useAppStore(): AppSnapshot {
  return useSyncExternalStore(erpStore.subscribe, erpStore.getSnapshot, erpStore.getSnapshot)
}
