import { Fragment } from 'react'
import type { TaskFlow, TaskView } from '../types'
import { Icon } from './Icon'
import { TaskCard } from './TaskCard'

type Props = {
  flow: TaskFlow
  taskMap: Record<string, TaskView>
  openTasks: Set<string>
  onToggleTask: (taskId: string) => void
}

export function FlowLane({ flow, taskMap, openTasks, onToggleTask }: Props) {
  return (
    <section className="flow">
      <header className="flow__head">
        <div className="flow__title">
          <span className="flow__icon">
            <Icon name="flow" size={15} />
          </span>
          <h4>{flow.name}</h4>
          <span className="flow__count">{flow.taskIds.length} 个任务 · 有序引用</span>
        </div>
        <span className="flow__hint">
          <Icon name="lock" size={12} />
          按依赖顺序执行，完成前置任务自动解锁
        </span>
      </header>

      <div className="flow__lane">
        {flow.taskIds.map((taskId, index) => {
          const view = taskMap[taskId]
          if (!view) return null
          const nextView = taskMap[flow.taskIds[index + 1]]
          return (
            <Fragment key={taskId}>
              <div className="flow__item">
                <TaskCard
                  view={view}
                  expanded={openTasks.has(taskId)}
                  onToggle={() => onToggleTask(taskId)}
                />
              </div>
              {index < flow.taskIds.length - 1 ? (
                <div className={`flow__link ${nextView && !nextView.locked ? 'is-active' : ''}`}>
                  <span className="flow__line" />
                  <span className="flow__arrow">
                    <Icon name="arrow" size={14} />
                  </span>
                  <span className="flow__link-label">
                    {nextView?.locked ? '待解锁' : '已解锁'}
                  </span>
                </div>
              ) : null}
            </Fragment>
          )
        })}
      </div>
    </section>
  )
}
