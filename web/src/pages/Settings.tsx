import { type FormEvent, type ReactNode, useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api, type Settings as SettingsT } from '../api'
import { Button, Card, ErrorBox, PageHead, Spinner } from '../components/ui'
import s from './Settings.module.css'

type Draft = Partial<SettingsT>

export function Settings() {
  const { t } = useTranslation()
  const qc = useQueryClient()
  const { data, error, isPending } = useQuery({ queryKey: ['settings'], queryFn: api.getSettings })
  const [draft, setDraft] = useState<Draft>({})
  const save = useMutation({
    mutationFn: api.saveSettings,
    onSuccess: (saved) => { qc.setQueryData(['settings'], saved); setDraft({}) },
  })

  // leaving the page with unsaved edits asks first
  const dirty = Object.keys(draft).length > 0
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (isPending) return <Spinner />
  if (error) return <ErrorBox error={error} />

  const v = { ...data, ...draft }
  const set = (patch: Draft) => { setDraft((d) => ({ ...d, ...patch })); save.reset() }
  const onSubmit = (e: FormEvent) => { e.preventDefault(); save.mutate(draft) }

  const text = (key: keyof SettingsT, label: string, hint?: string, multiline = false) => (
    <Field id={key as string} label={label} hint={hint}>
      {multiline
        ? <textarea id={key as string} className={s.input} value={String(v[key] ?? '')} onChange={(e) => set({ [key]: e.target.value })} />
        : <input id={key as string} className={s.input} value={String(v[key] ?? '')} onChange={(e) => set({ [key]: e.target.value })} />}
    </Field>
  )
  const number = (key: keyof SettingsT, label: string, min: number, max: number) => (
    <Field id={key as string} label={label}>
      <input id={key as string} type="number" min={min} max={max} className={s.input} value={Number(v[key] ?? 0)}
        onChange={(e) => set({ [key]: Number(e.target.value) })} />
    </Field>
  )
  const check = (key: keyof SettingsT, label: string) => (
    <label className={s.check}>
      <input type="checkbox" checked={Boolean(v[key])} onChange={(e) => set({ [key]: e.target.checked })} />
      {label}
    </label>
  )

  return (
    <>
      <PageHead title={t('settings.title')} subtitle={t('settings.subtitle')} />
      <form className={s.form} onSubmit={onSubmit}>
        <Card title={t('settings.search')}>
          <div className={s.fields}>
            {text('location', t('settings.location'))}
            {check('no_relocation', t('settings.noRelocation'))}
            {text('home_area', t('settings.homeArea'), t('settings.homeAreaHint'), true)}
            {text('auto_queries', t('settings.queries'), t('settings.queriesHint'), true)}
          </div>
        </Card>

        <Card title={t('settings.filters')}>
          <div className={s.fields}>
            {check('auto_remote_only', t('settings.remoteOnly'))}
            {check('auto_skip_english_required', t('settings.skipEnglish'))}
            {check('auto_skip_english_ads', t('settings.skipEnglishAds'))}
            {check('auto_skip_basque', t('settings.skipBasque'))}
            {check('auto_skip_catalan', t('settings.skipCatalan'))}
            {check('auto_skip_galician', t('settings.skipGalician'))}
            {check('skip_ru_by', t('settings.skipRuBy'))}
            {text('auto_block_words', t('settings.blockWords'), t('settings.blockWordsHint'))}
          </div>
        </Card>

        <Card title={t('settings.autopilot')}>
          <div className={s.fields}>
            <div className={s.row}>
              {number('auto_min_score', t('settings.minScore'), 0, 100)}
              {number('auto_max_prepare', t('settings.maxPrepare'), 0, 20)}
            </div>
            {text('auto_times', t('settings.times'), t('settings.timesHint'))}
          </div>
        </Card>

        <Card title={t('settings.letters')}>
          <div className={s.fields}>
            <Field id="letter_language" label={t('settings.letterLanguage')}>
              <select id="letter_language" className={s.input} value={String(v.letter_language ?? 'es')}
                onChange={(e) => set({ letter_language: e.target.value })}>
                <option value="es">Español</option>
                <option value="en">English</option>
              </select>
            </Field>
            {text('applicant_notes', t('settings.notes'), t('settings.notesHint'), true)}
          </div>
        </Card>

        <div className={s.bar}>
          <Button type="submit" variant="primary" disabled={!dirty || save.isPending}>{t('settings.save')}</Button>
          {save.isSuccess && <span className={s.saved} role="status">✓ {t('settings.saved')}</span>}
          {save.error && <span role="alert">{String(save.error)}</span>}
        </div>
      </form>
    </>
  )
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>{label}</label>
      {children}
      {hint && <span className={s.hint}>{hint}</span>}
    </div>
  )
}
