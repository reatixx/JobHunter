import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api, EVENT_KINDS } from '../api'
import { BarList, ColumnChart, Stat } from '../components/Charts'
import { Button, Card, ErrorBox, PageHead, Spinner } from '../components/ui'
import { formatDate } from '../lib/format'
import s from './Dashboard.module.css'

export function Dashboard() {
  const { t, i18n } = useTranslation()
  const { data, error, isPending } = useQuery({ queryKey: ['stats'], queryFn: api.stats })
  const run = useMutation({ mutationFn: api.runAutopilot })

  if (isPending) return <Spinner />
  if (error) return <ErrorBox error={error} />

  const by = data.by_status
  const toReview = (by.new ?? 0) + (by.interesting ?? 0)
  const perDay = Object.entries(data.found_per_day).map(([label, value]) => ({ label, value }))
  const funnelTop = data.applications.funnel.applied || 1
  const lr = data.last_run

  return (
    <>
      <PageHead title={t('dashboard.title')} />

      <div className={s.stats}>
        <Link to="/jobs?status=" className={s.statLink}><Card><Stat label={t('dashboard.found')} value={data.total} /></Card></Link>
        <Link to="/jobs" className={s.statLink}><Card><Stat label={t('dashboard.toReview')} value={toReview} /></Card></Link>
        <Link to="/jobs?status=ready" className={s.statLink}><Card><Stat label={t('dashboard.ready')} value={by.ready ?? 0} /></Card></Link>
        <Link to="/applications" className={s.statLink}>
          <Card><Stat label={t('dashboard.sent')} value={data.applications.total}
            note={t('dashboard.sentWeek', { count: data.applications.last_7_days })} /></Card>
        </Link>
      </div>

      <div className={s.grid}>
        <Card title={t('dashboard.perDay')} hint={t('dashboard.perDayHint')}>
          <ColumnChart
            data={perDay}
            title={t('dashboard.perDay')}
            unit={t('nav.jobs').toLowerCase()}
            formatLabel={(d) => formatDate(d, i18n.language)}
          />
        </Card>

        <Card title={t('dashboard.funnel')}>
          <BarList items={EVENT_KINDS.map((k) => {
            const n = data.applications.funnel[k]
            return { label: t(`event.${k}`), value: n, sub: k === 'applied' ? undefined : ` · ${Math.round((n / funnelTop) * 100)}%` }
          })} />
        </Card>

        <Card title={t('dashboard.lastRun')} className={s.wide}>
          <div className={s.run}>
            <div className={s.runText}>
              {lr ? (
                <>
                  <span>{t('dashboard.lastRunText', { new: lr.new, filtered: lr.filtered, analyzed: lr.analyzed, prepared: lr.prepared })}</span>
                  <span className={s.runMeta}>
                    {formatDate(lr.finished, i18n.language)}, {new Date(lr.finished).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </>
              ) : <span>{t('dashboard.never')}</span>}
            </div>
            <Button variant="primary" onClick={() => run.mutate()} disabled={run.isPending || run.isSuccess}>
              ▶ {run.isSuccess ? t('dashboard.running') : t('dashboard.run')}
            </Button>
          </div>
          {data.open_questions > 0 && <p className={s.questions}>❓ {t('dashboard.questions', { count: data.open_questions })}</p>}
        </Card>

        <Card title={t('dashboard.sources')} className={s.wide}>
          <BarList items={Object.entries(data.by_source)
            .sort((a, b) => b[1] - a[1])
            .map(([label, value]) => ({ label, value }))} />
        </Card>
      </div>
    </>
  )
}
