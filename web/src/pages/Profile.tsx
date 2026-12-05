import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api, type Profile as ProfileT, type Question, type ResumeTrack } from '../api'
import { Button, ButtonLink, Card, ErrorBox, PageHead, Pill, Spinner } from '../components/ui'
import { formatDate } from '../lib/format'
import s from './Profile.module.css'

const TRACK_ICON: Record<string, string> = { support: '🎧', frontend: '💻', hardware: '🛠' }

/** The candidate: resumes per job track, the fact base they are built from, and the agents' open questions. */
export function Profile() {
  const { t, i18n } = useTranslation()
  const { data, error, isPending } = useQuery({ queryKey: ['profile', i18n.language], queryFn: api.profile })

  if (isPending) return <Spinner />
  if (error) return <ErrorBox error={error} />

  const open = data.questions.filter((q) => q.status === 'open')
  const done = data.questions.filter((q) => q.status !== 'open')

  return (
    <>
      <PageHead title={t('profile.title')} subtitle={t('profile.subtitle')} />

      <h2 className={s.sectionTitle}>{t('profile.resumes')}</h2>
      <div className={s.tracks}>
        {data.tracks.map((track) => <TrackCard key={track.id} track={track} />)}
      </div>

      <div className={s.grid}>
        <FactsEditor facts={data.facts} />

        <Card title={<span className={s.qTitle}>{t('profile.questions')}{open.length > 0 && <span className={s.badge}>{open.length}</span>}</span>}
          hint={t('profile.questionsHint')}>
          {open.length === 0 && <p className={s.muted}>✓ {t('profile.noQuestions')}</p>}
          <ul className={s.questions}>
            {open.map((q) => <li key={q.id}><QuestionItem q={q} /></li>)}
          </ul>
          {done.length > 0 && (
            <details className={s.done}>
              <summary>{t('profile.answered', { count: done.length })}</summary>
              <ul className={s.doneList}>
                {done.map((q) => (
                  <li key={q.id}>
                    <span className={s.doneQ}>{q.q}</span>
                    <span className={s.doneA}>{q.status === 'skipped' ? t('profile.skipped') : q.a}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Card>
      </div>
    </>
  )
}

function TrackCard({ track }: { track: ResumeTrack }) {
  const { t, i18n } = useTranslation()
  const url = track.has_pdf ? api.trackResumeUrl(track.id) : null
  const built = Boolean(track.built_at)
  return (
    <article className={s.track} data-built={built || undefined}>
      <header className={s.trackHead}>
        <span className={s.trackIcon} aria-hidden="true">{TRACK_ICON[track.id] ?? '📄'}</span>
        <span className={s.trackName}>
          <strong>{track.name}</strong>
          <span>{track.roles.slice(0, 2).join(' · ')}</span>
        </span>
        {built
          ? <Pill tone="good">{formatDate(track.built_at, i18n.language)}</Pill>
          : <Pill>{t('profile.notBuilt')}</Pill>}
      </header>

      {built ? (
        <>
          {track.headline && <p className={s.headline}>{track.headline}</p>}
          {track.summary && <p className={s.summary}>{track.summary}</p>}
          {track.keywords.length > 0 && (
            <ul className={s.keywords} aria-label={t('profile.keywords')}>
              {track.keywords.slice(0, 8).map((k) => <li key={k}>{k}</li>)}
            </ul>
          )}
          {track.changes.length > 0 && (
            <details className={s.changes}>
              <summary>{t('profile.changes', { count: track.changes.length })}</summary>
              <ul>{track.changes.map((c) => <li key={c}>{c}</li>)}</ul>
            </details>
          )}
        </>
      ) : (
        <p className={s.muted}>{t('profile.notBuiltHint')}</p>
      )}

      <footer className={s.trackFoot}>
        {url
          ? <ButtonLink href={url} variant="primary">⬇ {t('profile.download')}</ButtonLink>
          : built && <span className={s.muted}>{t('profile.pdfLocal')}</span>}
      </footer>
    </article>
  )
}

function FactsEditor({ facts }: { facts: string }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [text, setText] = useState(facts)
  const dirty = text !== facts
  const save = useMutation({
    mutationFn: () => api.saveFacts(text),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profile'] }),
  })

  // a saved or reloaded fact base replaces the text, unless the user is in the middle of editing
  const [base, setBase] = useState(facts)
  if (base !== facts) {
    setBase(facts)
    if (!dirty) setText(facts)
  }

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const toClarify = (text.match(/TO CLARIFY|POR ACLARAR|УТОЧНИТЬ/g) ?? []).length

  return (
    <Card title={t('profile.facts')}>
      <p className={s.factsHint}>{t('profile.factsHint')}</p>
      <label className="visually-hidden" htmlFor="facts">{t('profile.facts')}</label>
      <textarea id="facts" className={s.facts} value={text} spellCheck={false}
        onChange={(e) => { setText(e.target.value); save.reset() }} />
      <div className={s.factsBar}>
        <Button variant="primary" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>{t('settings.save')}</Button>
        {save.isSuccess && !dirty && <span className={s.saved} role="status">✓ {t('settings.saved')}</span>}
        {save.error && <span role="alert">{String(save.error)}</span>}
        <span className={s.factsMeta}>
          {toClarify > 0 && <Pill tone="warn">{t('profile.toClarify', { count: toClarify })}</Pill>}
          {t('profile.chars', { count: text.length })}
        </span>
      </div>
    </Card>
  )
}

function QuestionItem({ q }: { q: Question }) {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const [answer, setAnswer] = useState('')
  const send = useMutation({
    mutationFn: (body: { answer?: string; skip?: boolean }) => api.answerQuestion(q.id, body),
    onSuccess: (updated) => {
      // move the question to the answered list without waiting for a refetch
      qc.setQueriesData<ProfileT>({ queryKey: ['profile'] }, (p) =>
        p && { ...p, questions: p.questions.map((x) => (x.id === updated.id ? updated : x)) })
    },
  })
  const id = `answer-${q.id}`
  return (
    <form className={s.question} onSubmit={(e) => { e.preventDefault(); if (answer.trim()) send.mutate({ answer }) }}>
      <label className={s.qText} htmlFor={id}>{q.q}</label>
      {q.context && <span className={s.qContext}>{q.context}</span>}
      <textarea id={id} className={s.answer} rows={2} value={answer} placeholder={t('profile.answerPlaceholder')}
        onChange={(e) => setAnswer(e.target.value)} />
      <div className={s.qActions}>
        <Button type="submit" size="small" variant="primary" disabled={!answer.trim() || send.isPending}>{t('profile.answer')}</Button>
        <Button size="small" variant="ghost" disabled={send.isPending} onClick={() => send.mutate({ skip: true })}>{t('profile.skip')}</Button>
        {send.error && <span role="alert">{String(send.error)}</span>}
      </div>
    </form>
  )
}
