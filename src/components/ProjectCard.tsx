import { useEffect, useMemo, useRef, useState } from 'react'
import type { ProjectStatus, ProjectView } from '../types'
import { erpStore } from '../store/erpStore'
import { formatDate } from '../lib/utils'
import { FlowLane } from './FlowLane'
import { Icon } from './Icon'
import { TaskCard } from './TaskCard'
import { Avatar, Field, Modal, ProgressBar, useToast } from './ui'

const PROJECT_STATUS: Record<ProjectStatus, { label: string; tone: string }> = {
  active: { label: '进行中', tone: 'blue' },
  paused: { label: '已暂停', tone: 'amber' },
  done: { label: '已归档', tone: 'mint' },
}

type Props = {
  view: ProjectView
  expanded: boolean
  onToggleExpand: () => void
  onOpenTicket: () => void
}

export function ProjectCard({ view, expanded, onToggleExpand, onOpenTicket }: Props) {
  const toast = useToast()
  const { project, taskStat, checkpointStat, tasks, taskMap, flows } = view
  const status = PROJECT_STATUS[project.status]
  const taskPercent = taskStat.total ? Math.round((taskStat.done / taskStat.total) * 100) : 0
  const cpPercent = checkpointStat.requiredTotal
    ? Math.round((checkpointStat.requiredDone / checkpointStat.requiredTotal) * 100)
    : 0

  const flowTaskIds = useMemo(() => {
    const ids = new Set<string>()
    for (const flow of flows) for (const id of flow.taskIds) ids.add(id)
    return ids
  }, [flows])

  const independentTasks = tasks.filter((v) => !flowTaskIds.has(v.task.id))

  const [openTasks, setOpenTasks] = useState<Set<string>>(() => new Set(project.taskIds))
  const knownTaskIds = useRef<Set<string>>(new Set(project.taskIds))

  useEffect(() => {
    const added = project.taskIds.filter((id) => !knownTaskIds.current.has(id))
    if (added.length === 0) return
    for (const id of added) knownTaskIds.current.add(id)
    setOpenTasks((prev) => new Set([...prev, ...added]))
  }, [project.taskIds])

  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [taskTitle, setTaskTitle] = useState('')
  const [taskOwner, setTaskOwner] = useState('')

  const toggleTask = (taskId: string) => {
    setOpenTasks((prev) => {
      const next = new Set(prev)
      if (next.has(taskId)) next.delete(taskId)
      else next.add(taskId)
      return next
    })
  }

  const submitTask = () => {
    const result = erpStore.addTask(project.id, taskTitle, taskOwner)
    if (!result.ok) {
      toast(result.message ?? '新建任务失败', 'error')
      return
    }
    if (result.id) {
      setOpenTasks((prev) => new Set(prev).add(result.id as string))
    }
    toast(`已新建独立任务「${taskTitle.trim()}」`, 'success')
    setTaskTitle('')
    setTaskOwner('')
    setTaskModalOpen(false)
    if (!expanded) onToggleExpand()
  }

  return (
    <article className={`project-card ${expanded ? 'is-expanded' : ''}`}>
      <div className="project-card__top">
        <button
          type="button"
          className="project-card__identity"
          onClick={onToggleExpand}
          aria-expanded={expanded}
        >
          <div className="project-card__code-row">
            <span className="code-chip">{project.code}</span>
            <span className={`pill pill--${status.tone}`}>
              <i className="pill__dot" />
              {status.label}
            </span>
          </div>
          <h3>{project.name}</h3>
          <div className="project-card__meta">
            <Avatar name={project.owner} size={22} />
            <span>{project.owner}</span>
            <span className="dot-sep" />
            <Icon name="clock" size={13} />
            <span>创建于 {formatDate(project.createdAt)}</span>
          </div>
        </button>

        <div className="project-card__metrics">
          <div className="project-metric">
            <div className="project-metric__row">
              <span>任务完成</span>
              <b>
                {taskStat.done}
                <em>/{taskStat.total}</em>
              </b>
            </div>
            <ProgressBar percent={taskPercent} tone="accent" height={5} />
          </div>
          <div className="project-metric">
            <div className="project-metric__row">
              <span>检查点完成</span>
              <b>
                {checkpointStat.requiredDone}
                <em>/{checkpointStat.requiredTotal}</em>
              </b>
            </div>
            <ProgressBar percent={cpPercent} tone="mint" height={5} />
            <span className="project-metric__hint">仅统计必选检查点</span>
          </div>
        </div>

        <div className="project-card__actions">
          <button type="button" className="btn btn--ghost ticket-btn" onClick={onOpenTicket}>
            <Icon name="ticket" size={15} />
            项目工单
          </button>
          <button
            type="button"
            className={`icon-btn expand-btn ${expanded ? 'is-open' : ''}`}
            onClick={onToggleExpand}
            aria-label={expanded ? '收起项目' : '展开项目'}
            aria-expanded={expanded}
          >
            <Icon name="chevron" size={18} />
          </button>
        </div>
      </div>

      <div className={`project-card__collapse ${expanded ? 'is-open' : ''}`}>
        <div className="project-card__collapse-inner">
          <div className="workspace">
            <div className="workspace__bar">
              <div className="legend">
                <span>
                  <i className="legend__dot legend__dot--flow" />
                  任务流
                </span>
                <span>
                  <i className="legend__dot legend__dot--independent" />
                  独立任务
                </span>
                <span className="legend__hint">任务流与独立任务共用同一任务卡片与数据源</span>
              </div>
              <div className="workspace__actions">
                <button
                  type="button"
                  className="btn btn--mini btn--ghost"
                  onClick={() => setTaskModalOpen(true)}
                >
                  <Icon name="plus" size={14} />
                  新建任务
                </button>
                <button type="button" className="btn btn--mini btn--soft" onClick={onOpenTicket}>
                  <Icon name="ticket" size={14} />
                  打开工单
                </button>
              </div>
            </div>

            {flows.map((flow) => (
              <FlowLane
                key={flow.id}
                flow={flow}
                taskMap={taskMap}
                openTasks={openTasks}
                onToggleTask={toggleTask}
              />
            ))}

            <section className="independent">
              <header className="independent__head">
                <div className="flow__title">
                  <span className="flow__icon flow__icon--independent">
                    <Icon name="folder" size={15} />
                  </span>
                  <h4>独立任务</h4>
                  <span className="flow__count">{independentTasks.length} 个 · 不依赖任务流</span>
                </div>
              </header>
              {independentTasks.length ? (
                <div className="independent__grid">
                  {independentTasks.map((v) => (
                    <TaskCard
                      key={v.task.id}
                      view={v}
                      expanded={openTasks.has(v.task.id)}
                      onToggle={() => toggleTask(v.task.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-inline">暂无独立任务，可在工单或此处新建。</div>
              )}
            </section>

            {tasks.length === 0 ? (
              <div className="project-empty">
                <div className="project-empty__icon">
                  <Icon name="spark" size={22} />
                </div>
                <h4>项目还没有任务</h4>
                <p>可以先新建一个独立任务，或从在线工单插入任务卡片。</p>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <Modal
        open={taskModalOpen}
        title="新建独立任务"
        subtitle={`所属项目 · ${project.code}`}
        onClose={() => setTaskModalOpen(false)}
      >
        <div className="form-grid">
          <Field label="任务名称">
            <input
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="例如：导航状态协议联调"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitTask()
              }}
            />
          </Field>
          <Field label="负责人" hint="可留空">
            <input
              value={taskOwner}
              onChange={(e) => setTaskOwner(e.target.value)}
              placeholder="工程师E"
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitTask()
              }}
            />
          </Field>
          <div className="form-actions">
            <button type="button" className="btn btn--ghost" onClick={() => setTaskModalOpen(false)}>
              取消
            </button>
            <button type="button" className="btn btn--primary" onClick={submitTask}>
              创建任务
            </button>
          </div>
          <p className="form-note">新建任务默认作为独立任务，不加入任务流，也不会影响现有依赖。</p>
        </div>
      </Modal>
    </article>
  )
}
