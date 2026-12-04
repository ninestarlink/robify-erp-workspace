import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { Checkpoint, TaskView } from '../types'
import { erpStore, type ActionResult } from '../store/erpStore'
import { Icon } from './Icon'
import { useToast } from './ui'
import { formatFileSize } from '../lib/utils'

type Props = {
  checkpoint: Checkpoint
  view: TaskView
  compact?: boolean
  removable?: boolean
}

export function CheckpointRow({ checkpoint, view, compact = false, removable = false }: Props) {
  const toast = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<number | null>(null)
  const [uploading, setUploading] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const locked = view.locked

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  const handleResult = (result: ActionResult, successText?: string) => {
    if (!result.ok) {
      toast(result.message ?? '操作失败', 'error')
      return false
    }
    if (successText) toast(successText, 'success')
    return true
  }

  const toggle = () => {
    if (locked) {
      const blocker = view.blockedBy.map((t) => `任务${t.seq}`).join('、') || '前置任务'
      toast(`任务${view.task.seq}尚未解锁：需先完成${blocker}`, 'error')
      return
    }
    handleResult(erpStore.toggleCheckpoint(checkpoint.id), checkpoint.done ? '已取消勾选' : '检查点已完成')
  }

  const pickFile = () => {
    if (locked) {
      const blocker = view.blockedBy.map((t) => `任务${t.seq}`).join('、') || '前置任务'
      toast(`任务${view.task.seq}尚未解锁：需先完成${blocker}`, 'error')
      return
    }
    inputRef.current?.click()
  }

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    timerRef.current = window.setTimeout(() => {
      const result = erpStore.setCheckpointFile(checkpoint.id, {
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        uploadedAt: new Date().toISOString(),
      })
      setUploading(false)
      handleResult(result, `已上传 ${file.name}（仅保存文件元数据）`)
    }, 520)
  }

  const removeFile = () => {
    handleResult(erpStore.setCheckpointFile(checkpoint.id, null), '已移除附件记录')
  }

  const removeCheckpoint = () => {
    if (!confirming) {
      setConfirming(true)
      return
    }
    handleResult(erpStore.removeCheckpoint(checkpoint.id), '检查点已删除')
  }

  return (
    <div
      className={[
        'cp',
        checkpoint.done ? 'is-done' : '',
        locked ? 'is-locked' : '',
        compact ? 'cp--compact' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={checkpoint.done}
        aria-disabled={locked}
        aria-label={`${checkpoint.title}${checkpoint.required ? '（必选）' : ''}`}
        className="cp__check"
        onClick={toggle}
      >
        {checkpoint.done ? <Icon name="check" size={13} /> : null}
      </button>

      <div className="cp__main">
        <div className="cp__title">
          <span>{checkpoint.title}</span>
          <span className={`tag ${checkpoint.required ? 'tag--req' : 'tag--opt'}`}>
            {checkpoint.required ? '必选' : '选填'}
          </span>
        </div>

        <div className="cp__file">
          {checkpoint.file ? (
            <>
              <span className="file-chip" title={`${checkpoint.file.name} · ${formatFileSize(checkpoint.file.size)}`}>
                <Icon name="file" size={13} />
                <span className="file-chip__name">{checkpoint.file.name}</span>
                <span className="file-chip__size">{formatFileSize(checkpoint.file.size)}</span>
              </span>
              <span className="cp__upload-state is-uploaded">已上传</span>
              {!locked ? (
                <button type="button" className="link-btn" onClick={removeFile}>
                  移除
                </button>
              ) : null}
            </>
          ) : (
            <>
              <span className="cp__upload-state">未上传</span>
            </>
          )}
        </div>
      </div>

      <div className="cp__actions">
        {uploading ? (
          <span className="cp__uploading">
            <span className="spinner" /> 上传中
          </span>
        ) : (
          <button
            type="button"
            className={`upload-btn ${locked ? 'is-disabled' : ''}`}
            onClick={pickFile}
            aria-label={checkpoint.file ? '替换附件' : '上传附件'}
          >
            <Icon name="upload" size={14} />
            <span>{checkpoint.file ? '替换' : '上传'}</span>
          </button>
        )}
        {removable && !locked ? (
          confirming ? (
            <span className="cp__confirm">
              <button type="button" className="mini-danger" onClick={removeCheckpoint}>
                删除
              </button>
              <button type="button" className="mini-ghost" onClick={() => setConfirming(false)}>
                取消
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="icon-btn icon-btn--danger"
              onClick={() => setConfirming(true)}
              aria-label="删除检查点"
              title="删除检查点"
            >
              <Icon name="trash" size={15} />
            </button>
          )
        ) : null}
        <input ref={inputRef} type="file" className="sr-only" onChange={onFileChange} />
      </div>
    </div>
  )
}
