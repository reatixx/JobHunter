import type { CSSProperties, ReactNode } from 'react'
import { useQueries } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api, type JobSummary, type Status } from '../api'
import { JobDrawer } from '../components/JobDrawer'
import { DEFAULT_FILTERS } from '../hooks/useJobFilters'
import { Avatar, Empty, PageHead, ScoreRing, Spinner } from '../components/ui'
import { formatDate, relativeDays, STATUS_TONE } from '../lib/format'
import s from './Applications.module.css'

type Stage = 'ready' | 'applied' | 'viewed' | 'interview' | 'rejected'
const STAGES: Stage[] = ['ready', 'applied', 'viewed', 'interview', 'rejected']
/** The steps an application goes through; a rejection can happen after any of them. */
const STEPS: Stage[] = ['ready', 'applied', 'viewed', 'interview']

const path = (d: ReactNode) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)
const ICONS: Record<Stage, ReactNode> = {
  ready: path(<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></>),
  applied: path(<><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>),
  viewed: path(<><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>),
  interview: path(<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />),
  rejected: path(<><circle cx="12" cy="12" r="9" /><path d="m15 9-6 6M9 9l6 6" /></>),
}

/** Everything prepared or sent: a pipeline summary on top, then one row per application. */
export function Applications() {
  const { t, i18n } = useTranslation()
  const [params, setParams] = useSearchParams()
  const openRid = Number(params.get('job')) || null
  const stage = (STAGES as string[]).includes(params.get('stage') ?? '') ? (params.get('stage') as Stage) : null

  const queries = useQueries({
    queries: STAGES.map((status) => ({
      queryKey: ['jobs', 'stage', status, i18n.language],
      queryFn: () => api.listJobs({ ...DEFAULT_FILTERS, status: [status as Status], sort: 'date' }, 100, 0),
    })),
  })
  const byStage = Object.fromEntries(STAGES.map((st, i) => [st, queries[i].data])) as Record<Stage, (typeof queries)[number]['data']>
  const count = (st: Stage) => byStage[st]?.total ?? 0
  const sent = count('applied') + count('viewed') + count('interview') + count('rejected')
  const loading = queries.some((q) => q.isPending)

  const setParam = (key: string, value: string | null) => {
    const p = new URLSearchParams(params)
    if (value) p.set(key, value)
    else p.delete(key)
    setParams(p)
  }

  const hint = (st: Stage) => {
    if (st === 'ready') return t('apps.waiting')
    if (st === 'applied') return t('apps.sentTotal', { count: sent })
    return t('apps.ofSent', { pct: sent ? Math.round((count(st) / sent) * 100) : 0 })
  }

  const shown = stage ? [stage] : STAGES

  return (
    <>
      <PageHead title={t('apps.title')} subtitle={t('apps.subtitle')} />

      <nav className={s.pipeline} aria-label={t('apps.pipeline')}>
        {STAGES.map((st) => (
          <button
            key={st}
            type="button"
            className={s.stage}
            data-tone={STATUS_TONE[st]}
            aria-pressed={stage === st}
            onClick={() => setParam('stage', stage === st ? null : st)}
          >
            <span className={s.stageIcon}>{ICONS[st]}</span>
            <span className={s.stageCount}>{byStage[st] ? count(st) : '…'}</span>
            <span className={s.stageLabel}>{t(`status.${st}`)}</span>
            <span className={s.stageHint}>{byStage[st] ? hint(st) : ' '}</span>
          </button>
        ))}
      </nav>

      {stage && (
        <button type="button" className={s.clear} onClick={() => setParam('stage', null)}>
          ← {t('apps.all')}
        </button>
      )}

      {loading && <Spinner />}
      {!loading && shown.every((st) => count(st) === 0) && <Empty icon="📭">{t('apps.empty')}</Empty>}

      {!loading && shown.map((st) => {
        const items = [...(byStage[st]?.items ?? [])].sort((a, b) => (b.applied_at ?? b.fetched_at).localeCompare(a.applied_at ?? a.fetched_at))
        if (items.length === 0) return null
        return (
          <section key={st} className={s.group} data-tone={STATUS_TONE[st]}>
            <h2 className={s.groupHead}>
              <span className={s.groupIcon}>{ICONS[st]}</span>
              {t(`status.${st}`)}
              <span className={s.groupCount}>{count(st)}</span>
            </h2>
            <ul className={s.list}>
              {items.map((job) => (
                <li key={job.rid}>
                  <AppRow job={job} stage={st} active={job.rid === openRid} onOpen={() => setParam('job', String(job.rid))} />
                </li>
              ))}
            </ul>
          </section>
        )
      })}

      {openRid && <JobDrawer rid={openRid} onClose={() => setParam('job', null)} />}
    </>
  )
}

function AppRow({ job, stage, active, onOpen }: { job: JobSummary; stage: Stage; active: boolean; onOpen: () => void }) {
  const { i18n } = useTranslation()
  const date = job.applied_at ?? job.fetched_at
  return (
    <button type="button" className={s.row} aria-current={active} onClick={onOpen}>
      <Avatar name={job.company || job.title} size={44} />
      <span className={s.rowMain}>
        <span className={s.rowTitle}>{job.title}</span>
        <span className={s.rowMeta}>
          <span>{job.company}</span>
          {job.location && <span>{job.location}</span>}
          {job.salary && <span>💶 {job.salary}</span>}
        </span>
      </span>
      <Progress stage={stage} />
      <ScoreRing score={job.score} size={40} />
      <span className={s.rowDate}>
        <span>{relativeDays(date, i18n.language)}</span>
        <span className={s.rowDateLabel}>{formatDate(date, i18n.language)}</span>
      </span>
      <span className={s.chevron} aria-hidden="true">›</span>
    </button>
  )
}

/** How far the application got: filled steps, and a red end if it was rejected. */
function Progress({ stage }: { stage: Stage }) {
  const { t } = useTranslation()
  const rejected = stage === 'rejected'
  // a rejected application was at least sent; we don't keep the exact step it failed at in the list
  const reached = rejected ? 1 : STEPS.indexOf(stage)
  const stop = rejected ? reached + 1 : -1 // the step where the rejection came, shown as a cross
  const label = rejected ? t('status.rejected') : t(`apps.steps.${stage}`)
  return (
    <span className={s.progress} role="img" aria-label={`${t('apps.progress')}: ${label}`}
      style={{ '--done': (rejected ? stop : reached) / (STEPS.length - 1) } as CSSProperties}>
      <span className={s.track}><span className={s.fill} /></span>
      {STEPS.map((st, i) => i === stop
        ? <span key={st} className={s.cross} aria-hidden="true">✕</span>
        : <span key={st} className={s.dot} data-on={i <= reached || undefined} title={t(`apps.steps.${st}`)} />)}
      <span className={s.progressLabel}>{label}</span>
    </span>
  )
}
