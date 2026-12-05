import { useEffect, useState } from 'react'
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { api, type JobSummary } from '../api'
import { FilterPanel } from '../components/FilterPanel'
import { JobDrawer } from '../components/JobDrawer'
import { Button, Empty, ErrorBox, PageHead, ScoreRing, Spinner, StatusPill } from '../components/ui'
import { formatDate } from '../lib/format'
import { useJobFilters } from '../hooks/useJobFilters'
import s from './Jobs.module.css'

const PAGE = 30

export function Jobs() {
  const { t, i18n } = useTranslation()
  const { filters, update, reset, isDefault } = useJobFilters()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(filters.q)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const openRid = Number(params.get('job')) || null

  // the URL can change the query too (Back button, reset): adjust the input during render, not in an effect
  const [urlQ, setUrlQ] = useState(filters.q)
  if (urlQ !== filters.q) {
    setUrlQ(filters.q)
    setSearch(filters.q)
  }

  // search as you type, but only send the request when typing pauses
  useEffect(() => {
    const id = setTimeout(() => search !== filters.q && update({ q: search }), 300)
    return () => clearTimeout(id)
  }, [search, filters.q, update])

  const stats = useQuery({ queryKey: ['stats'], queryFn: api.stats })
  const jobs = useInfiniteQuery({
    queryKey: ['jobs', filters, i18n.language],
    queryFn: ({ pageParam }) => api.listJobs(filters, PAGE, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((n, p) => n + p.items.length, 0)
      return loaded < last.total ? loaded : undefined
    },
    placeholderData: keepPreviousData,
  })

  const openJob = (rid: number | null) => {
    const p = new URLSearchParams(params)
    if (rid) p.set('job', String(rid))
    else p.delete('job')
    setParams(p)
  }

  const items = jobs.data?.pages.flatMap((p) => p.items) ?? []
  const total = jobs.data?.pages[0]?.total ?? 0

  return (
    <>
      <PageHead title={t('jobs.title')} />
      <div className={s.layout}>
        <FilterPanel
          filters={filters}
          update={update}
          reset={() => { setSearch(''); reset() }}
          isDefault={isDefault}
          sources={Object.keys(stats.data?.by_source ?? {}).sort()}
          statusCounts={stats.data?.by_status ?? {}}
          open={filtersOpen}
        />

        <div>
          <div className={s.toolbar}>
            <label className="visually-hidden" htmlFor="q">{t('jobs.search')}</label>
            <input id="q" type="search" className={s.search} placeholder={t('jobs.search')}
              value={search} onChange={(e) => setSearch(e.target.value)} />
            <Button className={s.filtersToggle} onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}>
              ⚙ {t('jobs.filters')}
            </Button>
            <span className={s.count} aria-live="polite">{t('jobs.count', { count: total })}</span>
          </div>

          {jobs.isPending && <Spinner />}
          {jobs.error && <ErrorBox error={jobs.error} />}
          {jobs.isSuccess && items.length === 0 && (
            <Empty>
              <span>{t('jobs.empty')}</span>
              {!isDefault && <Button onClick={() => { setSearch(''); reset() }}>{t('jobs.reset')}</Button>}
            </Empty>
          )}

          <ul className={s.list} style={{ opacity: jobs.isPlaceholderData ? 0.6 : 1 }}>
            {items.map((job) => (
              <li key={job.rid}>
                <JobRow job={job} active={job.rid === openRid} onOpen={() => openJob(job.rid)} />
              </li>
            ))}
          </ul>

          {jobs.hasNextPage && (
            <div className={s.more}>
              <Button onClick={() => void jobs.fetchNextPage()} disabled={jobs.isFetchingNextPage}>
                {t('jobs.loadMore')}
              </Button>
            </div>
          )}
        </div>
      </div>

      {openRid && <JobDrawer rid={openRid} onClose={() => openJob(null)} />}
    </>
  )
}

function JobRow({ job, active, onOpen }: { job: JobSummary; active: boolean; onOpen: () => void }) {
  const { t, i18n } = useTranslation()
  const note = job.filtered
    ? t('jobs.filteredOut', { reason: job.filtered })
    : job.analysis?.summary
  return (
    <button type="button" className={s.row} aria-current={active} onClick={onOpen}>
      <ScoreRing score={job.score} />
      <span className={s.rowMain}>
        <span className={s.rowTitle}>{job.title}</span>
        <span className={s.rowMeta}>
          <span>{job.company}</span>
          <span>{job.location}</span>
          {job.salary && <span>💶 {job.salary}</span>}
        </span>
        {note && <span className={s.rowNote}>{note}</span>}
      </span>
      <span className={s.rowSide}>
        <StatusPill status={job.status} />
        <span>{job.source} · {formatDate(job.fetched_at, i18n.language)}</span>
      </span>
    </button>
  )
}
