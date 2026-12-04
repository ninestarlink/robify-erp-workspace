import { useMemo, useState } from 'react'
import { erpStore, useAppStore } from './store/erpStore'
import { computeAllProjectViews } from './lib/progress'
import { ProjectCard } from './components/ProjectCard'
import { TicketDrawer } from './components/TicketDrawer'
import { Icon } from './components/Icon'
import { Avatar, Field, Modal, ProgressBar, Ring, useToast } from './components/ui'
import { formatDate } from './lib/utils'

type Filter = 'all' | 'active' | 'paused' | 'done'

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'active', label: '进行中' },
  { key: 'paused', label: '已暂停' },
  { key: 'done', label: '已归档' },
]

export default function App() {
  const snapshot = useAppStore()
  const toast = useToast()
  const { data } = snapshot

  const views = useMemo(() => computeAllProjectViews(data), [data])

  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(() => {
    const first = Object.values(data.projects).sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0]
    return new Set(first ? [first.id] : [])
  })
  const [ticketProjectId, setTicketProjectId] = useState<string | null>(null)
  const [ticketOpen, setTicketOpen] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [keyword, setKeyword] = useState('')
  const [projectModalOpen, setProjectModalOpen] = useState(false)
  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [newCode, setNewCode] = useState('')
  const [newName, setNewName] = useState('')
  const [newOwner, setNewOwner] = useState('')

  const stats = useMemo(() => {
    const all = views
    const active = all.filter((v) => v.project.status === 'active').length
    const taskDone = all.reduce((n, v) => n + v.taskStat.done, 0)
    const taskTotal = all.reduce((n, v) => n + v.taskStat.total, 0)
    const cpDone = all.reduce((n, v) => n + v.checkpointStat.requiredDone, 0)
    const cpTotal = all.reduce((n, v) => n + v.checkpointStat.requiredTotal, 0)
    const locked = all.reduce((n, v) => n + v.tasks.filter((t) => t.locked).length, 0)
    return { active, taskDone, taskTotal, cpDone, cpTotal, locked }
  }, [views])

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    return views.filter((v) => {
      if (filter !== 'all' && v.project.status !== filter) return false
      if (!kw) return true
      const haystack = [
        v.project.code,
        v.project.name,
        v.project.owner,
        ...v.tasks.map((t) => t.task.title),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(kw)
    })
  }, [views, filter, keyword])

  const toggleProject = (projectId: string) => {
    setExpandedProjects((prev) => {
      const next = new Set(prev)
      if (next.has(projectId)) next.delete(projectId)
      else next.add(projectId)
      return next
    })
  }

  const ensureExpanded = (projectId: string) => {
    setExpandedProjects((prev) => new Set(prev).add(projectId))
  }

  const openTicket = (projectId: string) => {
    setTicketProjectId(projectId)
    setTicketOpen(true)
  }

  const submitProject = () => {
    const result = erpStore.createProject({ code: newCode, name: newName, owner: newOwner })
    if (!result.ok || !result.id) {
      toast(result.message ?? '新建项目失败', 'error')
      return
    }
    const id = result.id
    ensureExpanded(id)
    setNewCode('')
    setNewName('')
    setNewOwner('')
    setProjectModalOpen(false)
    setFilter('all')
    setKeyword('')
    toast(`项目「${newName.trim()}」已创建`, 'success')
    setTicketProjectId(id)
  }

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `robify-erp-backup-${formatDate(new Date().toISOString())}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast('已导出本地数据备份', 'success')
  }

  const saveLabel =
    snapshot.saveStatus === 'error'
      ? '保存失败'
      : snapshot.saveStatus === 'saving'
        ? '保存中…'
        : snapshot.saveStatus === 'saved'
          ? '已自动保存'
          : '本地存储'

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand__mark">
            <Icon name="flow" size={20} />
          </span>
          <div className="brand__text">
            <strong>ROBIFY</strong>
            <span>ERP 项目工作台</span>
          </div>
        </div>

        <div className="header-actions">
          <span
            className={`save-chip save-chip--${snapshot.saveStatus}`}
            title={snapshot.saveError ?? '修改自动保存在本地浏览器'}
          >
            <i className="save-chip__dot" />
            {saveLabel}
            {snapshot.lastSavedAt && snapshot.saveStatus === 'saved'
              ? ` · ${new Date(snapshot.lastSavedAt).toLocaleTimeString('zh-CN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}`
              : ''}
          </span>
          <button type="button" className="btn btn--ghost header-btn" onClick={() => setResetModalOpen(true)}>
            <Icon name="refresh" size={15} />
            <span>重置演示</span>
          </button>
          <button type="button" className="btn btn--primary" onClick={() => setProjectModalOpen(true)}>
            <Icon name="plus" size={15} />
            <span className="header-btn__label">新建项目</span>
          </button>
        </div>
      </header>

      <main className="app-main">
        <section className="hero">
          <div className="hero__copy">
            <span className="hero__eyebrow">PROJECT WORKSPACE · 2026</span>
            <h1>
              项目概览、任务流与检查点，<span className="hero__accent">一处完成</span>
            </h1>
            <p>
              管理者无需在多个页面之间跳转：展开项目即可查看任务流依赖、勾选检查点、上传附件，并同步在线工单。
            </p>
          </div>
          <div className="hero__panel">
            <Ring
              percent={stats.cpTotal ? Math.round((stats.cpDone / stats.cpTotal) * 100) : 0}
              size={72}
              stroke={7}
              label={`${stats.cpTotal ? Math.round((stats.cpDone / stats.cpTotal) * 100) : 0}%`}
            />
            <div>
              <span className="hero__panel-label">必选检查点完成率</span>
              <strong>
                {stats.cpDone}
                <em>/{stats.cpTotal}</em>
              </strong>
              <span className="hero__panel-sub">
                {stats.active} 个进行中项目 · {stats.locked} 个待解锁任务
              </span>
            </div>
          </div>
        </section>

        <section className="kpi-row">
          <div className="kpi">
            <span className="kpi__label">活跃项目</span>
            <strong>{stats.active}</strong>
            <span className="kpi__foot">共 {views.length} 个项目</span>
          </div>
          <div className="kpi">
            <span className="kpi__label">任务完成</span>
            <strong>
              {stats.taskDone}
              <em>/{stats.taskTotal}</em>
            </strong>
            <ProgressBar
              percent={stats.taskTotal ? (stats.taskDone / stats.taskTotal) * 100 : 0}
              height={4}
            />
          </div>
          <div className="kpi">
            <span className="kpi__label">待解锁任务</span>
            <strong>{stats.locked}</strong>
            <span className="kpi__foot">依赖未完成时自动锁定</span>
          </div>
          <div className="kpi">
            <span className="kpi__label">工单同步</span>
            <strong className="kpi__strong-text">同源状态</strong>
            <span className="kpi__foot">任务引用即时双向生效</span>
          </div>
        </section>

        {snapshot.saveStatus === 'error' ? (
          <div className="banner banner--error" role="alert">
            <span className="banner__icon">
              <Icon name="alert" size={16} />
            </span>
            <div className="banner__text">
              <strong>数据尚未保存</strong>
              <span>{snapshot.saveError ?? '本地存储写入失败'}。界面保留当前修改，可重试或导出备份。</span>
            </div>
            <div className="banner__actions">
              <button type="button" className="btn btn--mini btn--ghost" onClick={exportBackup}>
                导出备份
              </button>
              <button
                type="button"
                className="btn btn--mini btn--primary"
                onClick={() => {
                  const result = erpStore.retrySave()
                  toast(result.ok ? '已重新保存到本地' : result.message ?? '仍然失败', result.ok ? 'success' : 'error')
                }}
              >
                重试保存
              </button>
            </div>
          </div>
        ) : null}

        {snapshot.notice && snapshot.saveStatus !== 'error' ? (
          <div className="banner banner--info">
            <span className="banner__icon">
              <Icon name="spark" size={16} />
            </span>
            <div className="banner__text">
              <span>{snapshot.notice}</span>
            </div>
            <button type="button" className="icon-btn" onClick={erpStore.dismissNotice} aria-label="关闭提示">
              <Icon name="close" size={15} />
            </button>
          </div>
        ) : null}

        <div className="list-bar">
          <div className="list-bar__title">
            <h2>项目列表</h2>
            <span className="list-count">{filtered.length}</span>
          </div>
          <div className="list-bar__tools">
            <div className="search-box">
              <Icon name="search" size={15} />
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜索编号 / 名称 / 负责人 / 任务"
                aria-label="搜索项目"
              />
              {keyword ? (
                <button type="button" className="icon-btn icon-btn--tiny" onClick={() => setKeyword('')} aria-label="清空搜索">
                  <Icon name="close" size={13} />
                </button>
              ) : null}
            </div>
            <div className="segmented" role="tablist" aria-label="项目状态筛选">
              {FILTERS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === item.key}
                  className={filter === item.key ? 'is-active' : ''}
                  onClick={() => setFilter(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <section className="project-list">
          {filtered.length ? (
            filtered.map((view) => (
              <ProjectCard
                key={view.project.id}
                view={view}
                expanded={expandedProjects.has(view.project.id)}
                onToggleExpand={() => toggleProject(view.project.id)}
                onOpenTicket={() => openTicket(view.project.id)}
              />
            ))
          ) : (
            <div className="empty-state">
              <div className="empty-state__icon">
                <Icon name="search" size={22} />
              </div>
              <h3>没有匹配的项目</h3>
              <p>换个关键词，或清空筛选条件后再试。</p>
              <button
                type="button"
                className="btn btn--soft"
                onClick={() => {
                  setKeyword('')
                  setFilter('all')
                }}
              >
                清空筛选
              </button>
            </div>
          )}
        </section>

        <footer className="app-footer">
          <span>
            <Avatar name="ROBIFY" size={18} /> ROBIFY 前端技术考核 · 演示数据均为虚构
          </span>
          <span>React + TypeScript + Vite · LocalStorage 持久化</span>
        </footer>
      </main>

      <TicketDrawer
        projectId={ticketProjectId}
        open={ticketOpen}
        onClose={() => setTicketOpen(false)}
        onProjectCreated={(id) => {
          ensureExpanded(id)
          setFilter('all')
          setKeyword('')
          setTicketProjectId(id)
        }}
        onEnsureExpanded={ensureExpanded}
      />

      <Modal
        open={projectModalOpen}
        title="新建项目"
        subtitle="项目创建后会自动生成一个在线工单"
        onClose={() => setProjectModalOpen(false)}
        width={500}
      >
        <div className="form-grid">
          <Field label="项目编号">
            <input
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="RD-DEMO-002"
              autoFocus
            />
          </Field>
          <Field label="项目名称">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="AGV 调度看板开发"
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitProject()
              }}
            />
          </Field>
          <Field label="项目负责人" hint="可留空">
            <input
              value={newOwner}
              onChange={(e) => setNewOwner(e.target.value)}
              placeholder="工程师F"
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitProject()
              }}
            />
          </Field>
          <div className="form-actions">
            <button type="button" className="btn btn--ghost" onClick={() => setProjectModalOpen(false)}>
              取消
            </button>
            <button type="button" className="btn btn--primary" onClick={submitProject}>
              创建项目
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={resetModalOpen}
        title="重置为演示数据"
        subtitle="当前所有任务、检查点、附件记录与工单修改都会被清除"
        onClose={() => setResetModalOpen(false)}
      >
        <p className="modal-copy">
          该操作会清空浏览器本地存储并重新载入考题初始数据，适合在正式录屏前恢复初始状态。此操作不可撤销。
        </p>
        <div className="form-actions">
          <button type="button" className="btn btn--ghost" onClick={() => setResetModalOpen(false)}>
            取消
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={() => {
              erpStore.resetDemo()
              setResetModalOpen(false)
              setTicketOpen(false)
              setTicketProjectId(null)
              toast('已恢复为初始演示数据', 'success')
            }}
          >
            确认重置
          </button>
        </div>
      </Modal>
    </div>
  )
}
