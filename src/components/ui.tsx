import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Icon } from './Icon'

type ToastTone = 'success' | 'error' | 'info'
type ToastItem = { id: number; text: string; tone: ToastTone }

const ToastContext = createContext<(text: string, tone?: ToastTone) => void>(() => undefined)

export function useToast() {
  return useContext(ToastContext)
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const seed = useRef(0)

  const push = useCallback((text: string, tone: ToastTone = 'info') => {
    seed.current += 1
    const id = seed.current
    setItems((prev) => [...prev.slice(-3), { id, text, tone }])
    window.setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id))
    }, 3600)
  }, [])

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {items.map((item) => (
          <div key={item.id} className={`toast toast--${item.tone}`}>
            <span className="toast__icon">
              <Icon
                name={item.tone === 'success' ? 'check' : item.tone === 'error' ? 'alert' : 'spark'}
                size={15}
              />
            </span>
            <span>{item.text}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function ProgressBar({
  percent,
  tone = 'accent',
  height = 6,
}: {
  percent: number
  tone?: 'accent' | 'mint' | 'amber'
  height?: number
}) {
  const safe = Math.max(0, Math.min(100, percent))
  return (
    <div className={`progress progress--${tone}`} style={{ height }} aria-hidden="true">
      <span style={{ width: `${safe}%` }} />
    </div>
  )
}

export function Ring({
  percent,
  size = 58,
  stroke = 6,
  label,
}: {
  percent: number
  size?: number
  stroke?: number
  label?: string
}) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const safe = Math.max(0, Math.min(100, percent))
  const offset = circumference - (safe / 100) * circumference
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--line)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#ringGradient)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset .5s cubic-bezier(.22,.8,.3,1)' }}
        />
        <defs>
          <linearGradient id="ringGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4f6df5" />
            <stop offset="100%" stopColor="#4ec9c0" />
          </linearGradient>
        </defs>
      </svg>
      <div className="ring__label">{label ?? `${safe}%`}</div>
    </div>
  )
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  width = 460,
}: {
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  width?: number
}) {
  const [mounted, setMounted] = useState(open)

  useEffect(() => {
    if (open) setMounted(true)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!mounted) return null

  return (
    <div
      className={`overlay ${open ? 'is-open' : 'is-closing'}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      onTransitionEnd={() => {
        if (!open) setMounted(false)
      }}
    >
      <div className="modal" style={{ maxWidth: width }} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal__head">
          <div>
            <h3>{title}</h3>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="关闭">
            <Icon name="close" size={18} />
          </button>
        </header>
        {children}
      </div>
    </div>
  )
}

export function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  const palette = useMemo(() => {
    const colors = [
      ['#e8edff', '#3b55d9'],
      ['#e6f7f4', '#1f8a7d'],
      ['#fff2e2', '#b56a17'],
      ['#f4eaff', '#7a45c0'],
      ['#ffe9ee', '#c0405c'],
    ]
    let hash = 0
    for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % colors.length
    return colors[hash]
  }, [name])

  const text = name.replace(/^工程师/, '').slice(0, 1) || 'U'
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        background: palette[0],
        color: palette[1],
        fontSize: size * 0.4,
      }}
      title={name}
    >
      {text}
    </span>
  )
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="field">
      <span className="field__label">
        {label}
        {hint ? <em>{hint}</em> : null}
      </span>
      {children}
    </label>
  )
}
