import type { Checkpoint, Project, StoreState, Task, TaskFlow, Ticket } from '../types'

const createdAt = '2026-11-20T09:30:00.000+08:00'
const ticketAt = '2026-11-25T17:10:00.000+08:00'

function cp(
  id: string,
  taskId: string,
  title: string,
  done: boolean,
  required = true,
): Checkpoint {
  return { id, taskId, title, required, done, file: null, createdAt }
}

function task(
  id: string,
  seq: string,
  title: string,
  owner: string,
  checkpointIds: string[],
): Task {
  return {
    id,
    projectId: 'p-demo',
    seq,
    title,
    owner,
    manualDone: false,
    checkpointIds,
    createdAt,
  }
}

export function createSeedState(): StoreState {
  const tasks: Record<string, Task> = {
    't-a': task('t-a', 'A', '导航界面需求与原型设计', '工程师A', ['cp-a1', 'cp-a2', 'cp-a3']),
    't-b': task('t-b', 'B', '激光雷达点云查看界面', '工程师B', ['cp-b1', 'cp-b2', 'cp-b3']),
    't-c': task('t-c', 'C', '地图与导航任务管理界面', '工程师C', ['cp-c1', 'cp-c2', 'cp-c3']),
    't-d': task('t-d', 'D', '运行状态与告警界面', '工程师D', ['cp-d1', 'cp-d2']),
  }

  const checkpointList: Checkpoint[] = [
    cp('cp-a1', 't-a', '功能模块划分', true),
    cp('cp-a2', 't-a', '交互原型设计', true),
    cp('cp-a3', 't-a', '前后端数据字段确认', false),
    cp('cp-b1', 't-b', '模拟点云数据加载界面', false),
    cp('cp-b2', 't-b', '点云参数控制组件', false),
    cp('cp-b3', 't-b', '加载异常提示界面', false),
    cp('cp-c1', 't-c', '导航地图页面布局', false),
    cp('cp-c2', 't-c', '路径起终点选择 UI', false),
    cp('cp-c3', 't-c', '导航状态展示组件', false),
    cp('cp-d1', 't-d', '在线状态组件', true),
    cp('cp-d2', 't-d', '告警列表交互界面', false),
  ]

  const checkpoints: Record<string, Checkpoint> = {}
  for (const item of checkpointList) checkpoints[item.id] = item

  const flow: TaskFlow = {
    id: 'flow-01',
    projectId: 'p-demo',
    name: '任务流 01',
    taskIds: ['t-a', 't-b', 't-c'],
    dependencies: {
      't-a': [],
      't-b': ['t-a'],
      't-c': ['t-b'],
    },
  }

  const ticket: Ticket = {
    id: 'ticket-demo',
    projectId: 'p-demo',
    title: 'AGV 导航前端 · 需求同步工单',
    blocks: [
      {
        id: 'blk-1',
        type: 'text',
        text: '本周目标：完成导航界面原型的字段确认，并同步点云查看界面的验收口径。以下任务卡片引用 ERP 中的真实任务，勾选状态与项目页实时一致。',
      },
      { id: 'blk-2', type: 'taskRef', taskId: 't-a' },
      {
        id: 'blk-3',
        type: 'text',
        text: '待确认：点云帧率与告警阈值。确认后由任务 A 解锁 B / C，前端按冻结字段进入联调。',
      },
    ],
    updatedAt: ticketAt,
  }

  const project: Project = {
    id: 'p-demo',
    code: 'RD-DEMO-001',
    name: 'AGV 导航前端界面开发',
    owner: '工程师A',
    status: 'active',
    createdAt,
    taskIds: ['t-a', 't-b', 't-c', 't-d'],
    flowIds: ['flow-01'],
    ticketId: 'ticket-demo',
  }

  return {
    version: 1,
    projects: { 'p-demo': project },
    tasks,
    checkpoints,
    flows: { 'flow-01': flow },
    tickets: { 'ticket-demo': ticket },
  }
}
