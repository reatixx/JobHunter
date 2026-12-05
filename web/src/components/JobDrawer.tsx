import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api, EVENT_KINDS, type Status } from '../api'
import { formatDate } from '../lib/format'
import { Button, ButtonLink, ErrorBox, Pill, ScoreRing, Spinner, StatusPill } from './ui'
import s from './JobDrawer.module.css'

const VERDICT_TONE = { apply: 'good', maybe: 'warn', no_match: 'bad' } as const

export function JobDrawer({ rid, onClose }: { rid: number; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const closeRef = useRef<HTMLButtonElement>(null)
  const [copied, setCopied] = useState(false)

  const { data: job, error, isPending } = useQuery({
    queryKey: ['job', rid, i18n.language],
    queryFn: () => api.getJob(rid),
  })

  const setStatus = useMutation({
    mutationFn: (status: Status) => api.updateJob(rid, { status }),
    onSuccess: (updated) => {
      qc.setQueryData(['job', rid, i18n.language], updated)
      void qc.invalidateQueries({ queryKey: ['jobs'] })
      void qc.invalidateQueries({ queryKey: ['stats'] })
    },
  })

  // Escape closes; focus moves into the panel when it opens (keyboard and screen reader users)
  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const copyLetter = async () => {
    if (!job?.letter) return
    await navigator.clipboard.writeText(job.letter)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const a = job?.analysis
  const resume = job?.has_resume ? api.resumeUrl(rid) : null

  return (
    <>
      <div className={s.backdrop} onClick={onClose} aria-hidden="true" />
      <div className={s.drawer} role="dialog" aria-modal="true" aria-labelledby="job-title">
        {isPending && <Spinner />}
        {error && <ErrorBox error={error} />}
        {job && (
          <>
            <header className={s.head}>
              <ScoreRing score={job.score} size={52} />
              <div>
                <h2 id="job-title" className={s.title}>{job.title}</h2>
                <div className={s.meta}>
                  <span>{job.company}</span>
                  <span>{job.location}</span>
                  {job.salary && <span>💶 {job.salary}</span>}
                </div>
                <div className={s.meta}>
                  <StatusPill status={job.status} />
                  <span>{job.source}</span>
                  <span>{t('job.found', { date: formatDate(job.fetched_at, i18n.language) })}</span>
                </div>
              </div>
              <button ref={closeRef} type="button" className={s.close} onClick={onClose} aria-label={t('job.close')}>×</button>
            </header>

            <div className={s.actions}>
              {job.url && <ButtonLink variant="primary" href={job.url}>{t('job.open')} ↗</ButtonLink>}
              {resume && <ButtonLink href={resume}>📄 {t('job.resume')}</ButtonLink>}
              {!job.applied_at && (
                <Button onClick={() => setStatus.mutate('applied')} disabled={setStatus.isPending}>✅ {t('job.markSent')}</Button>
              )}
              {job.status === 'new' && (
                <Button onClick={() => setStatus.mutate('interesting')} disabled={setStatus.isPending}>⭐ {t('job.interesting')}</Button>
              )}
              {job.status === 'hidden'
                ? <Button variant="ghost" onClick={() => setStatus.mutate('new')}>↩ {t('job.restore')}</Button>
                : !job.applied_at && <Button variant="ghost" onClick={() => setStatus.mutate('hidden')}>🙈 {t('job.hide')}</Button>}
            </div>

            <div className={s.body}>
              {job.filtered && (
                <p className={`${s.note} ${s.warning}`}>{t('jobs.filteredOut', { reason: job.filtered })}</p>
              )}

              {a && (
                <>
                  <section className={s.section}>
                    <h3>{t('job.summary')}</h3>
                    <div className={s.verdict}><Pill tone={VERDICT_TONE[a.verdict]}>{t(`verdict.${a.verdict}`)}</Pill></div>
                    <p>{a.summary}</p>
                  </section>
                  <div className={s.columns}>
                    {!!a.matched_skills?.length && (
                      <section className={s.section}>
                        <h3>{t('job.matched')}</h3>
                        <ul className={s.tags}>{a.matched_skills.map((x) => <li key={x} className={`${s.tag} ${s.tagGood}`}>{x}</li>)}</ul>
                      </section>
                    )}
                    {!!a.missing_skills?.length && (
                      <section className={s.section}>
                        <h3>{t('job.missing')}</h3>
                        <ul className={s.tags}>{a.missing_skills.map((x) => <li key={x} className={`${s.tag} ${s.tagBad}`}>{x}</li>)}</ul>
                      </section>
                    )}
                  </div>
                  {!!a.red_flags?.length && (
                    <section className={s.section}>
                      <h3>{t('job.redFlags')}</h3>
                      <ul className={s.tags}>{a.red_flags.map((x) => <li key={x} className={`${s.tag} ${s.tagNeutral}`}>{x}</li>)}</ul>
                    </section>
                  )}
                  {a.application_tips && (
                    <section className={s.section}>
                      <h3>{t('job.tips')}</h3>
                      <p className={s.note}>{a.application_tips}</p>
                    </section>
                  )}
                </>
              )}

              {Object.keys(job.events).length > 0 && (
                <section className={s.section}>
                  <h3>{t('job.timeline')}</h3>
                  <ol className={s.timeline}>
                    {EVENT_KINDS.filter((k) => job.events[k]).map((k) => (
                      <li key={k}>{t(`event.${k}`)}<time dateTime={job.events[k]}>{formatDate(job.events[k], i18n.language)}</time></li>
                    ))}
                  </ol>
                </section>
              )}

              {job.letter && (
                <section className={s.section}>
                  <h3>{t('job.letter')}</h3>
                  <pre className={s.letter}>
                    {job.letter}
                    <Button size="small" className={s.copy} onClick={copyLetter}>{copied ? `✓ ${t('job.copied')}` : t('job.copy')}</Button>
                  </pre>
                </section>
              )}

              {job.description && (
                <section className={s.section}>
                  <h3>{t('job.description')}</h3>
                  <div className={s.description}>{job.description}</div>
                </section>
              )}
            </div>
          </>
        )}
      </div>
    </>
  )
}
