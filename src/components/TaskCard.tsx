import { useEffect, useRef, useState } from 'react'
import type { TaskStatus, TaskView } from '../types'
import { erpStore, useAppStore } from '../store/erpStore'
import { taskProgressPercent, taskProgressText } from '../lib/progress'
import { CheckpointRow } from './CheckpointRow'
import { Icon } from './Icon'
import { Avatar, ProgressBar, useToast } from './ui'

export const TASK_STATUS_META: Record<TaskStatus, { label: string; tone: string }> = {
  done: { label: '已完成', tone: 'mint' },
  doing: { label: '进行中', tone: 'blue' },
  ready: { label: '可开始', tone: 'slate' },
  locked: { label: '待解锁', tone: 'locked' },
  empty: { label: '无检查点', tone: 'gray' },
}

type Props = {
  view: TaskView
  expanded?: boolean
  onToggle?: () => void
  mode?: 'project' | 'ticket'
}

export function TaskCard({ view, expanded = false, onToggle, mode = 'project' }: Props) {
  const toast = useToast()
  const { data } = useAppStore()
  const { task, stat, status, blockedBy } = view
  const meta = TASK_STATUS_META[status]
  const percent = taskProgressPercent(view)
  const isOpen = mode === 'ticket' ? true : expanded
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [required, setRequired] = useState(true)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (adding) inputRef.current?.focus()
  }, [adding])

  const submitCheckpoint = () => {
    const result = erpStore.addCheckpoint(task.id, title, required)
    if (!result.ok) {
      toast(result.message ?? '新增检查点失败', 'error')
      return
    }
    toast(`已为任务${task.seq}新增检查点`, 'success')
    setTitle('')
    setRequired(true)
    setAdding(false)
  }

  const blockerText = blockedBy.map((t) => `任务${t.seq}`).join('、') || '前置任务'

  return (
    <article
      id={`task-${task.id}`}
      className={[
        'task-card',
        `task-card--${meta.tone}`,
        view.locked ? 'is-locked' : '',
        mode === 'ticket' ? 'task-card--ticket' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        className="task-card__head"
        onClick={mode === 'project' ? onToggle : undefined}
        role={mode === 'project' ? 'button' : undefined}
        tabIndex={mode === 'project' ? 0 : undefined}
        aria-expanded={mode === 'project' ? isOpen : undefined}
        onKeyDown={(e) => {
          if (mode === 'project' && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            onToggle?.()
          }
        }}
      >
        <span className="task-card__seq">{task.seq}</span>
        <div className="task-card__ident">
          <div className="task-card__title-row">
            <h4>{task.title}</h4>
            <span className={`pill pill--${meta.tone}`}>
              {status === 'locked' ? <Icon name="lock" size={11} /> : null}
              {meta.label}
            </span>
            {mode === 'ticket' ? <span className="ref-badge">ERP 引用</span> : null}
          </div>
          <div className="task-card__meta">
            <Avatar name={task.owner} size={20} />
            <span>{task.owner}</span>
            <span className="dot-sep" />
            <span className={stat.total === 0 ? 'muted' : ''}>
              检查点 {taskProgressText(view)}
              {stat.requiredTotal === 0 && stat.total > 0 ? '（无必选）' : ''}
            </span>
          </div>
        </div>
        <div className="task-card__progress">
          <span className="task-card__percent">{view.completed ? '100%' : `${percent}%`}</span>
          {mode === 'project' ? (
            <Icon name="chevron" size={16} className={`chevron ${isOpen ? 'is-open' : ''}`} />
          ) : null}
        </div>
      </div>

      <ProgressBar
        percent={view.completed ? 100 : percent}
        tone={view.completed ? 'mint' : view.locked ? 'amber' : 'accent'}
        height={4}
      />

      {view.locked ? (
        <div className="lock-banner">
          <span className="lock-banner__icon">
            <Icon name="lock" size={14} />
          </span>
          <div>
            <strong>待解锁</strong>
            <span>需先完成{blockerText}；该任务检查点操作已限制，已有进度与文件会保留。</span>
          </div>
        </div>
      ) : null}

      {isOpen ? (
        <div className="task-card__body">
          <div className="cp-list">
            {task.checkpointIds.length === 0 ? (
              <div className="cp-empty">
                <Icon name="alert" size={15} />
                <span>暂无检查点，任务不会因 0/0 自动完成。</span>
              </div>
            ) : (
              task.checkpointIds.map((cpId) => {
                const cp = data.checkpoints[cpId]
                if (!cp) return null
                return (
                  <CheckpointRow
                    key={cp.id}
                    checkpoint={cp}
                    view={view}
                    compact={mode === 'ticket'}
                    removable={mode === 'project'}
                  />
                )
              })
            )}
          </div>

          {task.checkpointIds.length === 0 && mode === 'project' ? (
            <label className={`manual-done ${view.locked ? 'is-disabled' : ''}`}>
              <input
                type="checkbox"
                checked={task.manualDone}
                disabled={view.locked}
                onChange={(e) => {
                  const result = erpStore.setManualDone(task.id, e.target.checked)
                  if (!result.ok) toast(result.message ?? '操作失败', 'error')
                }}
              />
              <span>手动标记完成（无检查点任务的兜底方式）</span>
            </label>
          ) : null}

          {mode === 'project' ? (
            adding ? (
              <form
                className="cp-add"
                onSubmit={(e) => {
                  e.preventDefault()
                  submitCheckpoint()
                }}
              >
                <input
                  ref={inputRef}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="检查点名称，例如：地图缩放组件"
                  aria-label="新检查点名称"
                />
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={required}
                    onChange={(e) => setRequired(e.target.checked)}
                  />
                  <span>必选</span>
                </label>
                <button type="submit" className="btn btn--mini btn--primary">
                  添加
                </button>
                <button
                  type="button"
                  className="btn btn--mini btn--ghost"
                  onClick={() => {
                    setAdding(false)
                    setTitle('')
                  }}
                >
                  取消
                </button>
              </form>
            ) : (
              <button
                type="button"
                className={`add-cp-btn ${view.locked ? 'is-disabled' : ''}`}
                onClick={() => {
                  if (view.locked) {
                    toast(`任务${task.seq}尚未解锁：需先完成${blockerText}`, 'error')
                    return
                  }
                  setAdding(true)
                }}
              >
                <Icon name="plus" size={14} /> {view.locked ? '任务锁定，暂不可新增' : '新增检查点'}
              </button>
            )
          ) : null}
        </div>
      ) : null}
    </article>
  )
}
