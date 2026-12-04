import type {
  Checkpoint,
  CheckpointStat,
  ID,
  Project,
  ProjectView,
  StoreState,
  Task,
  TaskView,
} from '../types'

const EMPTY_STAT: CheckpointStat = { done: 0, total: 0, requiredDone: 0, requiredTotal: 0 }

export function checkpointStat(state: StoreState, ids: ID[]): CheckpointStat {
  const stat: CheckpointStat = { ...EMPTY_STAT }
  for (const id of ids) {
    const cp: Checkpoint | undefined = state.checkpoints[id]
    if (!cp) continue
    stat.total += 1
    if (cp.done) stat.done += 1
    if (cp.required) {
      stat.requiredTotal += 1
      if (cp.done) stat.requiredDone += 1
    }
  }
  return stat
}

export function isTaskComplete(task: Task, stat: CheckpointStat): boolean {
  // 0/0 不得自动判定完成：无检查点任务只能由用户显式标记
  if (stat.requiredTotal > 0) return stat.requiredDone === stat.requiredTotal
  if (stat.total === 0) return task.manualDone
  return task.manualDone
}

/** 任务自身不含锁定信息的完成度快照 */
function baseTaskView(state: StoreState, task: Task): TaskView {
  const stat = checkpointStat(state, task.checkpointIds)
  const completed = isTaskComplete(task, stat)
  let status: TaskView['status'] = 'ready'
  if (completed) status = 'done'
  else if (stat.requiredTotal === 0 && stat.total === 0) status = 'empty'
  else if (stat.done > 0) status = 'doing'
  return { task, status, stat, completed, locked: false, blockedBy: [] }
}

function collectDirectDeps(project: Project, state: StoreState): Map<ID, ID[]> {
  const map = new Map<ID, ID[]>()
  for (const flowId of project.flowIds) {
    const flow = state.flows[flowId]
    if (!flow) continue
    for (const taskId of flow.taskIds) {
      const deps = flow.dependencies[taskId] ?? []
      const prev = map.get(taskId) ?? []
      map.set(taskId, Array.from(new Set([...prev, ...deps.filter((d) => d !== taskId)])))
    }
  }
  return map
}

/**
 * 根据任务流依赖计算锁定状态。
 * 前置任务未完成，或前置任务自身被锁定时，当前任务锁定；锁定会向下游传递。
 */
function resolveLocks(
  project: Project,
  state: StoreState,
  views: Map<ID, TaskView>,
): Map<ID, { locked: boolean; blockedBy: Task[] }> {
  const depsMap = collectDirectDeps(project, state)
  const result = new Map<ID, { locked: boolean; blockedBy: Task[] }>()
  const visiting = new Set<ID>()

  const getRootBlockers = (taskId: ID, seen: Set<ID>): Task[] => {
    if (seen.has(taskId)) return []
    seen.add(taskId)
    const out: Task[] = []
    for (const depId of depsMap.get(taskId) ?? []) {
      const depView = views.get(depId)
      if (!depView) continue
      if (!depView.completed) out.push(depView.task)
      else out.push(...getRootBlockers(depId, seen))
    }
    return out
  }

  const visit = (taskId: ID): { locked: boolean; blockedBy: Task[] } => {
    const cached = result.get(taskId)
    if (cached) return cached
    if (!views.has(taskId)) {
      const fallback = { locked: false, blockedBy: [] }
      result.set(taskId, fallback)
      return fallback
    }
    if (visiting.has(taskId)) {
      // 循环依赖兜底：不锁定，避免死锁界面
      const fallback = { locked: false, blockedBy: [] }
      result.set(taskId, fallback)
      return fallback
    }
    visiting.add(taskId)
    const deps = depsMap.get(taskId) ?? []
    let locked = false
    const blockedBy: Task[] = []
    for (const depId of deps) {
      const depView = views.get(depId)
      if (!depView) continue
      const depLock = visit(depId)
      if (!depView.completed || depLock.locked) {
        locked = true
        const roots = depView.completed
          ? getRootBlockers(depId, new Set())
          : [depView.task]
        for (const root of roots.length ? roots : [depView.task]) {
          if (!blockedBy.some((t) => t.id === root.id)) blockedBy.push(root)
        }
      }
    }
    visiting.delete(taskId)
    const value = { locked, blockedBy }
    result.set(taskId, value)
    return value
  }

  for (const taskId of depsMap.keys()) visit(taskId)
  return result
}

export function computeProjectView(state: StoreState, project: Project): ProjectView {
  const views = new Map<ID, TaskView>()
  for (const taskId of project.taskIds) {
    const task = state.tasks[taskId]
    if (task) views.set(taskId, baseTaskView(state, task))
  }

  const locks = resolveLocks(project, state, views)
  for (const [taskId, view] of views) {
    const lock = locks.get(taskId)
    if (!lock) continue
    view.locked = lock.locked
    view.blockedBy = lock.blockedBy
    if (lock.locked) view.status = 'locked'
  }

  const tasks = project.taskIds.map((id) => views.get(id)).filter(Boolean) as TaskView[]
  const flows = project.flowIds.map((id) => state.flows[id]).filter(Boolean)
  const checkpointStatTotal = tasks.reduce(
    (acc, v) => ({
      done: acc.done + v.stat.done,
      total: acc.total + v.stat.total,
      requiredDone: acc.requiredDone + v.stat.requiredDone,
      requiredTotal: acc.requiredTotal + v.stat.requiredTotal,
    }),
    { ...EMPTY_STAT },
  )
  const taskStat = {
    done: tasks.filter((v) => v.completed).length,
    total: tasks.length,
  }

  return {
    project,
    tasks,
    taskMap: Object.fromEntries(tasks.map((v) => [v.task.id, v])),
    flows,
    taskStat,
    checkpointStat: checkpointStatTotal,
  }
}

export function computeAllProjectViews(state: StoreState): ProjectView[] {
  return Object.values(state.projects)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((project) => computeProjectView(state, project))
}

export function isFlowTask(project: Project, state: StoreState, taskId: ID): boolean {
  return project.flowIds.some((flowId) => state.flows[flowId]?.taskIds.includes(taskId))
}

export function taskProgressText(view: TaskView): string {
  if (view.stat.requiredTotal > 0) return `${view.stat.requiredDone}/${view.stat.requiredTotal}`
  if (view.stat.total > 0) return `${view.stat.done}/${view.stat.total}`
  return '0/0'
}

export function taskProgressPercent(view: TaskView): number {
  if (view.stat.requiredTotal > 0) {
    return Math.round((view.stat.requiredDone / view.stat.requiredTotal) * 100)
  }
  if (view.stat.total > 0) return Math.round((view.stat.done / view.stat.total) * 100)
  return view.task.manualDone ? 100 : 0
}
