import { useEffect, useMemo, useRef, useState } from 'react'
import type { TaskView, TicketBlock } from '../types'
import { erpStore, useAppStore } from '../store/erpStore'
import { computeProjectView } from '../lib/progress'
import { Icon } from './Icon'
import { TaskCard } from './TaskCard'
import { Field, Modal, useToast } from './ui'

type Props = {
  projectId: string | null
  open: boolean
  onClose: () => void
  onProjectCreated: (projectId: string) => void
  onEnsureExpanded: (projectId: string) => void
}

export function TicketDrawer({ projectId, open, onClose, onProjectCreated, onEnsureExpanded }: Props) {
  const { data } = useAppStore()
  const toast = useToast()
  const project = projectId ? data.projects[projectId] : null
  const projectView = useMemo(
    () => (project ? computeProjectView(data, project) : null),
    [data, project],
  )
  const ticket = project ? data.tickets[project.ticketId] : null

  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [projectModalOpen, setProjectModalOpen] = useState(false)
  const [taskTitle, setTaskTitle] = useState('')
  const [taskOwner, setTaskOwner] = useState('')
  const [projectCode, setProjectCode] = useState('')
  const [projectName, setProjectName] = useState('')
  const [projectOwner, setProjectOwner] = useState('')

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!project || !projectView || !ticket) return null

  const referencedIds = new Set(
    ticket.blocks.filter((b) => b.type === 'taskRef').map((b) => b.taskId),
  )

  const handleInsert = (taskId: string) => {
    if (!taskId) return
    if (referencedIds.has(taskId)) {
      toast('该任务已在工单中引用，避免重复插入', 'error')
      return
    }
    const result = erpStore.insertTaskRef(ticket.id, taskId)
    if (!result.ok) {
      toast(result.message ?? '插入失败', 'error')
      return
    }
    toast('已插入 ERP 任务引用，勾选状态双向同步', 'success')
  }

  const submitNewTask = () => {
    const result = erpStore.addTask(project.id, taskTitle, taskOwner)
    if (!result.ok) {
      toast(result.message ?? '新建任务失败', 'error')
      return
    }
    if (result.id) {
      const insert = erpStore.insertTaskRef(ticket.id, result.id)
      if (!insert.ok) toast(insert.message ?? '任务已创建，但插入工单失败', 'error')
    }
    onEnsureExpanded(project.id)
    toast(`已新建任务「${taskTitle.trim()}」，并插入当前工单`, 'success')
    setTaskTitle('')
    setTaskOwner('')
    setTaskModalOpen(false)
  }

  const submitNewProject = () => {
    const result = erpStore.createProject({
      code: projectCode,
      name: projectName,
      owner: projectOwner,
    })
    if (!result.ok || !result.id) {
      toast(result.message ?? '新建项目失败', 'error')
      return
    }
    toast(`已新建项目 ${projectCode.trim()}，并切换到该项目工单`, 'success')
    setProjectCode('')
    setProjectName('')
    setProjectOwner('')
    setProjectModalOpen(false)
    onProjectCreated(result.id)
  }

  return (
    <div
      className={`drawer-layer ${open ? 'is-open' : ''}`}
      aria-hidden={!open}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="在线工单">
        <header className="drawer__head">
          <div>
            <span className="drawer__eyebrow">
              <Icon name="ticket" size={13} /> 在线工单 · 附加题
            </span>
            <h3>{ticket.title}</h3>
            <div className="drawer__project">
              <span className="code-chip">{project.code}</span>
              <span>{project.name}</span>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭工单">
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="drawer__toolbar">
          <button
            type="button"
            className="btn btn--mini btn--soft"
            onClick={() => {
              const result = erpStore.addTextBlock(ticket.id)
              if (!result.ok) toast(result.message ?? '新增段落失败', 'error')
            }}
          >
            <Icon name="plus" size={13} /> 段落
          </button>

          <div className="select-wrap">
            <select
              value=""
              onChange={(e) => {
                handleInsert(e.target.value)
                e.target.value = ''
              }}
              aria-label="插入已有任务卡片"
            >
              <option value="">插入任务卡片…</option>
              {projectView.tasks.map((v) => (
                <option key={v.task.id} value={v.task.id}>
                  任务{v.task.seq} · {v.task.title}
                </option>
              ))}
            </select>
            <Icon name="chevron" size={13} className="select-wrap__icon" />
          </div>

          <button type="button" className="btn btn--mini btn--ghost" onClick={() => setTaskModalOpen(true)}>
            <Icon name="plus" size={13} /> 新建任务
          </button>
          <button
            type="button"
            className="btn btn--mini btn--ghost"
            onClick={() => setProjectModalOpen(true)}
          >
            <Icon name="folder" size={13} /> 新建项目
          </button>
        </div>

        <div className="drawer__body">
          {ticket.blocks.length === 0 ? (
            <div className="ticket-empty">
              <Icon name="spark" size={20} />
              <p>工单还是空的，添加段落或插入任务卡片开始记录。</p>
            </div>
          ) : (
            ticket.blocks.map((block, index) => (
              <TicketBlockView
                key={block.id}
                block={block}
                index={index}
                ticketId={ticket.id}
                taskView={block.type === 'taskRef' ? projectView.taskMap[block.taskId] : undefined}
              />
            ))
          )}
        </div>

        <footer className="drawer__foot">
          <span>
            <Icon name="link" size={12} /> 正文以 JSON 块存储，任务卡片仅保存 taskId 引用
          </span>
          <span className="drawer__sync">
            <i className="live-dot" /> 与项目页共用同一状态源
          </span>
        </footer>
      </aside>

      <Modal
        open={taskModalOpen}
        title="在工单中新建任务"
        subtitle={`将自动加入 ${project.code} 并插入引用卡片`}
        onClose={() => setTaskModalOpen(false)}
      >
        <div className="form-grid">
          <Field label="任务名称">
            <input
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="例如：点云帧率联调"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitNewTask()
              }}
            />
          </Field>
          <Field label="负责人" hint="可留空">
            <input
              value={taskOwner}
              onChange={(e) => setTaskOwner(e.target.value)}
              placeholder="工程师E"
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitNewTask()
              }}
            />
          </Field>
          <div className="form-actions">
            <button type="button" className="btn btn--ghost" onClick={() => setTaskModalOpen(false)}>
              取消
            </button>
            <button type="button" className="btn btn--primary" onClick={submitNewTask}>
              创建并插入
            </button>
          </div>
          <p className="form-note">新任务以独立任务形式创建，出现在所属项目的任务列表中。</p>
        </div>
      </Modal>

      <Modal
        open={projectModalOpen}
        title="在工单中新建项目"
        subtitle="创建后立即出现在项目列表，并切换到新项目工单"
        onClose={() => setProjectModalOpen(false)}
        width={500}
      >
        <div className="form-grid">
          <Field label="项目编号">
            <input
              value={projectCode}
              onChange={(e) => setProjectCode(e.target.value)}
              placeholder="RD-DEMO-002"
              autoFocus
            />
          </Field>
          <Field label="项目名称">
            <input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="AGV 调度看板开发"
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitNewProject()
              }}
            />
          </Field>
          <Field label="负责人" hint="可留空">
            <input value={projectOwner} onChange={(e) => setProjectOwner(e.target.value)} placeholder="工程师F" />
          </Field>
          <div className="form-actions">
            <button type="button" className="btn btn--ghost" onClick={() => setProjectModalOpen(false)}>
              取消
            </button>
            <button type="button" className="btn btn--primary" onClick={submitNewProject}>
              创建项目
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function TicketBlockView({
  block,
  index,
  ticketId,
  taskView,
}: {
  block: TicketBlock
  index: number
  ticketId: string
  taskView?: TaskView
}) {
  const toast = useToast()
  const textRef = useRef<HTMLTextAreaElement>(null)

  const autosize = (el: HTMLTextAreaElement | null) => {
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }

  useEffect(() => {
    if (block.type === 'text') autosize(textRef.current)
  }, [block])

  const remove = () => {
    const result = erpStore.removeBlock(ticketId, block.id)
    if (!result.ok) toast(result.message ?? '删除失败', 'error')
  }

  return (
    <div className={`ticket-block ticket-block--${block.type}`}>
      <div className="ticket-block__gutter">
        <span>{String(index + 1).padStart(2, '0')}</span>
        <button type="button" className="icon-btn icon-btn--tiny" onClick={remove} aria-label="删除此块">
          <Icon name="close" size={13} />
        </button>
      </div>

      {block.type === 'text' ? (
        <textarea
          ref={textRef}
          className="ticket-text"
          value={block.text}
          placeholder="输入项目说明、结论或待办…"
          rows={2}
          onChange={(e) => {
            autosize(e.currentTarget)
            const result = erpStore.updateTextBlock(ticketId, block.id, e.target.value)
            if (!result.ok) toast(result.message ?? '保存失败', 'error')
          }}
        />
      ) : (
        <div className="ticket-taskref">
          <div className="ticket-taskref__label">
            <Icon name="link" size={12} /> 引用 ERP 任务
          </div>
          {taskView ? (
            <TaskCard view={taskView} mode="ticket" />
          ) : (
            <div className="ticket-taskref__broken">引用的任务已不存在（taskId: {block.taskId}）</div>
          )}
        </div>
      )}
    </div>
  )
}
