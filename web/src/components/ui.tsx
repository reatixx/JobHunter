import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { Status } from '../api'
import { initials, nameHue, scoreColor, STATUS_TONE, type Tone } from '../lib/format'
import s from './ui.module.css'

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'ghost' | 'danger'
  size?: 'normal' | 'small'
}

export function Button({ variant = 'default', size = 'normal', className, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={cx(s.button, variant !== 'default' && s[variant], size === 'small' && s.small, className)}
      {...rest}
    />
  )
}

/** A link that looks like a button (a button inside <a> would be invalid HTML). */
export function ButtonLink({ variant = 'default', href, children }: { variant?: 'default' | 'primary'; href: string; children: ReactNode }) {
  return (
    <a className={cx(s.button, variant === 'primary' && s.primary)} href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
}

export function Card({ title, hint, children, className }: { title?: ReactNode; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx(s.card, className)}>
      {title && (
        <h2 className={s.cardTitle}>
          {title}
          {hint && <span className={s.cardHint}>{hint}</span>}
        </h2>
      )}
      {children}
    </section>
  )
}

export function Pill({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx(s.pill, tone !== 'neutral' && s[`tone-${tone}`])}>{children}</span>
}

export function StatusPill({ status }: { status: Status }) {
  const { t } = useTranslation()
  return <Pill tone={STATUS_TONE[status]}>{t(`status.${status}`)}</Pill>
}

/** Match score as a ring: the colour says at a glance whether a job is worth opening. */
export function ScoreRing({ score, size = 44 }: { score: number | null; size?: number }) {
  const { t } = useTranslation()
  const r = size / 2 - 4
  const c = 2 * Math.PI * r
  return (
    <span className={s.score} style={{ width: size, height: size }} title={`${t('job.match')}: ${score ?? '—'}%`}>
      <svg width={size} height={size} aria-hidden="true">
        <circle className={s.scoreTrack} cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="4" />
        {score != null && (
          <circle
            className={s.scoreValue}
            cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth="4" strokeLinecap="round"
            stroke={scoreColor(score)} strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)}
          />
        )}
      </svg>
      {score != null
        ? <span className={s.scoreLabel}>{score}</span>
        : <span className={cx(s.scoreLabel, s.scoreNone)}>—</span>}
    </span>
  )
}

export function Chip({ pressed, count, onClick, children }: { pressed: boolean; count?: number; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={s.chip} aria-pressed={pressed} onClick={onClick}>
      {children}
      {count != null && <span className={s.chipCount}>{count}</span>}
    </button>
  )
}

export function Spinner() {
  return <div className={s.center} role="status"><div className={s.spinner} /></div>
}

export function Empty({ icon = '🔍', children }: { icon?: string; children: ReactNode }) {
  return (
    <div className={s.empty}>
      <span className={s.emptyIcon} aria-hidden="true">{icon}</span>
      {children}
    </div>
  )
}

export function PageHead({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className={s.pageHead} style={actions ? { display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 16, flexWrap: 'wrap' } : undefined}>
      <div style={{ display: 'grid', gap: 4 }}>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions}
    </header>
  )
}

export function ErrorBox({ error }: { error: unknown }) {
  const { t } = useTranslation()
  return (
    <Empty icon="⚠️">
      <strong>{t('error.title')}</strong>
      <span>{error instanceof Error ? error.message : String(error)}</span>
      <code>{t('error.backend')}</code>
    </Empty>
  )
}

/** Company initials on a colour derived from the name: makes long lists easy to scan. */
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span className={s.avatar} style={{ '--h': nameHue(name), width: size, height: size, fontSize: size * 0.36 } as CSSProperties} aria-hidden="true">
      {initials(name)}
    </span>
  )
}
