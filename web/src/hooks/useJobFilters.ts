import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { type JobFilters, type Status, STATUSES } from '../api'

export const DEFAULT_FILTERS: JobFilters = {
  status: ['new', 'ready', 'interesting'],
  source: [],
  minScore: 0,
  q: '',
  remote: 'any',
  days: null,
  sort: 'score',
}

/**
 * Filters live in the URL (?status=new&min=60…): a filtered list can be bookmarked or shared,
 * and the browser's Back button undoes a filter change.
 */
export function useJobFilters() {
  const [params, setParams] = useSearchParams()

  const filters = useMemo<JobFilters>(() => {
    const status = params.getAll('status').filter((x): x is Status => (STATUSES as readonly string[]).includes(x))
    const remote = params.get('remote')
    const days = Number(params.get('days'))
    return {
      status: params.has('status') ? status : DEFAULT_FILTERS.status,
      source: params.getAll('source'),
      minScore: Number(params.get('min')) || 0,
      q: params.get('q') ?? '',
      remote: remote === 'yes' || remote === 'no' ? remote : 'any',
      days: days > 0 ? days : null,
      sort: params.get('sort') === 'date' ? 'date' : 'score',
    }
  }, [params])

  const update = useCallback((patch: Partial<JobFilters>) => {
    const f = { ...filters, ...patch }
    const p = new URLSearchParams()
    if (f.status.length === 0) p.set('status', '')
    else f.status.forEach((x) => p.append('status', x))
    f.source.forEach((x) => p.append('source', x))
    if (f.minScore) p.set('min', String(f.minScore))
    if (f.q) p.set('q', f.q)
    if (f.remote !== 'any') p.set('remote', f.remote)
    if (f.days) p.set('days', String(f.days))
    if (f.sort !== 'score') p.set('sort', f.sort)
    const job = params.get('job')
    if (job) p.set('job', job)
    setParams(p, { replace: patch.q !== undefined })
  }, [filters, params, setParams])

  const reset = useCallback(() => setParams(new URLSearchParams()), [setParams])

  const isDefault = JSON.stringify(filters) === JSON.stringify(DEFAULT_FILTERS)

  return { filters, update, reset, isDefault }
}
