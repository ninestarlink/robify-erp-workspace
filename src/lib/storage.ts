import type { StoreState } from '../types'
import { createSeedState } from '../data/seed'

export const STORAGE_KEY = 'robify.erp.state.v1'

export type LoadResult = {
  state: StoreState
  recovered: boolean
  error?: string
}

function isStoreState(value: unknown): value is StoreState {
  if (!value || typeof value !== 'object') return false
  const v = value as Partial<StoreState>
  return (
    v.version === 1 &&
    !!v.projects &&
    typeof v.projects === 'object' &&
    !!v.tasks &&
    typeof v.tasks === 'object' &&
    !!v.checkpoints &&
    typeof v.checkpoints === 'object' &&
    !!v.flows &&
    typeof v.flows === 'object' &&
    !!v.tickets &&
    typeof v.tickets === 'object'
  )
}

export function loadState(): LoadResult {
  if (typeof localStorage === 'undefined') {
    return { state: createSeedState(), recovered: true, error: '当前环境不支持本地存储，已加载演示数据。' }
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { state: createSeedState(), recovered: false }
    const parsed: unknown = JSON.parse(raw)
    if (!isStoreState(parsed)) {
      return {
        state: createSeedState(),
        recovered: true,
        error: '本地数据格式已升级或损坏，已重置为演示数据。',
      }
    }
    return { state: parsed, recovered: false }
  } catch {
    return {
      state: createSeedState(),
      recovered: true,
      error: '读取本地数据失败，已加载演示数据。',
    }
  }
}

export type SaveResult = { ok: true } | { ok: false; error: string }

export function saveState(state: StoreState): SaveResult {
  if (typeof localStorage === 'undefined') {
    return { ok: false, error: '当前环境不支持本地存储' }
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return { ok: true }
  } catch (err) {
    const name = err instanceof Error ? err.name : 'UnknownError'
    const message =
      name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED'
        ? '本地存储空间不足，修改尚未保存'
        : '写入本地存储失败，修改尚未保存'
    return { ok: false, error: message }
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* 忽略清理失败 */
  }
}
