import { useTranslation } from 'react-i18next'
import { type JobFilters, type Status, STATUSES } from '../api'
import { Button, Chip } from './ui'
import s from '../pages/Jobs.module.css'

interface Props {
  filters: JobFilters
  update: (patch: Partial<JobFilters>) => void
  reset: () => void
  isDefault: boolean
  sources: string[]
  statusCounts: Partial<Record<Status, number>>
  open: boolean
}

const PERIODS = [null, 1, 3, 7, 30] as const

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}

export function FilterPanel({ filters, update, reset, isDefault, sources, statusCounts, open }: Props) {
  const { t } = useTranslation()

  return (
    <aside className={s.filters} data-open={open} aria-label={t('jobs.filters')}>
      <fieldset className={s.group}>
        <legend className={s.legend}>{t('jobs.status')}</legend>
        <div className={s.chips}>
          {STATUSES.map((st) => (
            <Chip key={st} pressed={filters.status.includes(st)} count={statusCounts[st] ?? 0}
              onClick={() => update({ status: toggle(filters.status, st) })}>
              {t(`status.${st}`)}
            </Chip>
          ))}
        </div>
      </fieldset>

      <div className={s.group}>
        <label className={s.legend} htmlFor="min-score">{t('jobs.minScore')}</label>
        <div className={s.range}>
          <input id="min-score" type="range" min={0} max={95} step={5} value={filters.minScore}
            onChange={(e) => update({ minScore: Number(e.target.value) })} />
          <output className={s.rangeValue} htmlFor="min-score">{filters.minScore}%</output>
        </div>
      </div>

      <fieldset className={s.group}>
        <legend className={s.legend}>{t('jobs.remote')}</legend>
        <div className={s.segmented}>
          {(['any', 'yes', 'no'] as const).map((r) => (
            <button key={r} type="button" aria-pressed={filters.remote === r} onClick={() => update({ remote: r })}>
              {t(`jobs.remote${r === 'any' ? 'Any' : r === 'yes' ? 'Yes' : 'No'}`)}
            </button>
          ))}
        </div>
      </fieldset>

      <div className={s.group}>
        <label className={s.legend} htmlFor="period">{t('jobs.period')}</label>
        <select id="period" className={s.select} value={filters.days ?? ''}
          onChange={(e) => update({ days: e.target.value ? Number(e.target.value) : null })}>
          {PERIODS.map((d) => (
            <option key={d ?? 'any'} value={d ?? ''}>
              {d ? t('jobs.periodDays', { count: d }) : t('jobs.periodAny')}
            </option>
          ))}
        </select>
      </div>

      {sources.length > 0 && (
        <fieldset className={s.group}>
          <legend className={s.legend}>{t('jobs.source')}</legend>
          <div className={s.chips}>
            {sources.map((src) => (
              <Chip key={src} pressed={filters.source.includes(src)} onClick={() => update({ source: toggle(filters.source, src) })}>
                {src}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}

      <div className={s.group}>
        <label className={s.legend} htmlFor="sort">{t('jobs.sort')}</label>
        <select id="sort" className={s.select} value={filters.sort}
          onChange={(e) => update({ sort: e.target.value as JobFilters['sort'] })}>
          <option value="score">{t('jobs.sortScore')}</option>
          <option value="date">{t('jobs.sortDate')}</option>
        </select>
      </div>

      {!isDefault && <Button variant="ghost" size="small" onClick={reset}>{t('jobs.reset')}</Button>}
    </aside>
  )
}
