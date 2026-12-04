import type { CSSProperties } from 'react'

export type IconName =
  | 'chevron'
  | 'plus'
  | 'upload'
  | 'file'
  | 'check'
  | 'lock'
  | 'unlock'
  | 'trash'
  | 'ticket'
  | 'search'
  | 'clock'
  | 'alert'
  | 'refresh'
  | 'close'
  | 'flow'
  | 'arrow'
  | 'spark'
  | 'folder'
  | 'link'
  | 'dot'

const paths: Record<IconName, string> = {
  chevron: 'M6 9l6 6 6-6',
  plus: 'M12 5v14M5 12h14',
  upload: 'M12 16V4m0 0L7 9m5-5l5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3',
  file: 'M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5zM14 3v5h5',
  check: 'M4 12.5l5 5L20 6.5',
  lock: 'M7 10V7a5 5 0 0110 0v3M5 10h14v10H5V10z',
  unlock: 'M7 10V7a5 5 0 019-3M5 10h14v10H5V10z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  ticket: 'M4 6h16v4a2 2 0 000 4v4H4v-4a2 2 0 000-4V6zM12 6v2M12 11v2M12 16v2',
  search: 'M11 4a7 7 0 105.2 11.7L21 21M11 4a7 7 0 00-3.5 13',
  clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 4v5l3 2',
  alert: 'M12 3l9 17H3L12 3zm0 6v5m0 3v.5',
  refresh: 'M20 12a8 8 0 11-2.3-5.6M20 4v5h-5',
  close: 'M6 6l12 12M18 6L6 18',
  flow: 'M5 6h5v5H5V6zm9 7h5v5h-5v-5zM10 8.5h4a1 1 0 011 1V13M15 13l-1.5-1.5M15 13l1.5-1.5',
  arrow: 'M5 12h14m0 0l-6-6m6 6l-6 6',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z',
  folder: 'M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z',
  link: 'M10 13a5 5 0 007 0l2-2a5 5 0 00-7-7l-1 1M14 11a5 5 0 00-7 0l-2 2a5 5 0 007 7l1-1',
  dot: 'M12 10a2 2 0 100 4 2 2 0 000-4z',
}

export function Icon({
  name,
  size = 18,
  className,
  style,
}: {
  name: IconName
  size?: number
  className?: string
  style?: CSSProperties
}) {
  return (
    <svg
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
