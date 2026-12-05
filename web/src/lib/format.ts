import type { Status } from '../api'

export type Tone = 'neutral' | 'good' | 'warn' | 'bad' | 'info' | 'accent'

export const STATUS_TONE: Record<Status, Tone> = {
  new: 'info',
  ready: 'accent',
  interesting: 'warn',
  applied: 'accent',
  viewed: 'info',
  interview: 'good',
  rejected: 'bad',
  hidden: 'neutral',
}

export function scoreColor(score: number): string {
  return score >= 75 ? 'var(--good)' : score >= 55 ? 'var(--warn)' : 'var(--bad)'
}

export function formatDate(iso: string | null | undefined, lang: string): string {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString(lang, { day: 'numeric', month: 'short' })
}

/** A stable hue per company, so the same employer always gets the same avatar colour. */
export function nameHue(name: string): number {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h % 360
}

export function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase()
}

/** "3 days ago" in the UI language. */
export function relativeDays(iso: string | null | undefined, lang: string): string {
  if (!iso) return ''
  const days = Math.round((new Date(iso).getTime() - Date.now()) / 86_400_000)
  return new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(days, 'day')
}
