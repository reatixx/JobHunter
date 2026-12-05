import i18n from '../i18n'
import { type DemoJob, type Lang, localize, makeJobs } from '../demo/data'
import { makeProfile } from '../demo/profile'
import type { Api, EventKind, JobFilters, Question, Settings, Stats } from './types'
import { EVENT_KINDS } from './types'

/** In-memory backend for the public demo. Changes live in localStorage, so a visitor's clicks survive a reload. */
const KEY = 'jobhunter-demo-v1'

const DEFAULT_SETTINGS: Settings = {
  location: 'Bilbao',
  home_area: 'bilbao, bizkaia, getxo, barakaldo',
  no_relocation: true,
  skip_ru_by: false,
  auto_queries: 'soporte técnico | Bilbao\nhelpdesk | remoto\nfrontend junior | Bilbao',
  auto_min_score: 65,
  auto_max_prepare: 5,
  auto_remote_only: false,
  auto_skip_english_required: true,
  auto_skip_basque: true,
  auto_skip_catalan: true,
  auto_skip_galician: true,
  auto_skip_english_ads: true,
  auto_block_words: '',
  auto_times: '09:00,15:00',
  auto_min_gap_hours: 4,
  letter_language: 'es',
  applicant_notes: '',
}

interface Saved {
  jobs: Record<number, { status: DemoJob['status']; letter: string | null; applied_at: string | null; events: DemoJob['events'] }>
  settings: Settings
  facts?: string
  answers?: Record<string, { a: string; status: Question['status'] }>
}

const jobs = makeJobs()
const saved: Saved = (() => {
  try {
    return { jobs: {}, settings: DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return { jobs: {}, settings: DEFAULT_SETTINGS }
  }
})()
for (const j of jobs) Object.assign(j, saved.jobs[j.rid] ?? {})

const persist = () => localStorage.setItem(KEY, JSON.stringify(saved))
const lang = () => (['es', 'en', 'ru'].includes(i18n.language) ? i18n.language : 'en') as Lang
const delay = <T,>(value: T) => new Promise<T>((r) => setTimeout(() => r(value), 120))
const norm = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
const isRemote = (j: DemoJob) => /remot/i.test(j.location)

function matches(j: DemoJob, f: JobFilters, now: number): boolean {
  if (f.status.length && !f.status.includes(j.status)) return false
  if (f.source.length && !f.source.includes(j.source)) return false
  if (f.minScore && (j.score ?? 0) < f.minScore) return false
  if (f.q && !norm(`${j.title} ${j.company} ${j.location}`).includes(norm(f.q))) return false
  if (f.remote !== 'any' && isRemote(j) !== (f.remote === 'yes')) return false
  if (f.days && now - new Date(j.fetched_at).getTime() > f.days * 86400_000) return false
  return true
}

export const demoApi: Api = {
  listJobs(f, limit, offset) {
    const now = new Date('2026-12-05T18:00:00').getTime()
    const found = jobs.filter((j) => matches(j, f, now))
    found.sort(f.sort === 'date'
      ? (a, b) => b.fetched_at.localeCompare(a.fetched_at)
      : (a, b) => (b.score ?? -1) - (a.score ?? -1) || b.fetched_at.localeCompare(a.fetched_at))
    const items = found.slice(offset, offset + limit).map((j) => {
      const { description, letter, events, ...summary } = localize(j, lang())
      void description; void letter; void events
      return summary
    })
    return delay({ total: found.length, items })
  },
  getJob(rid) {
    const j = jobs.find((x) => x.rid === rid)
    return j ? delay(localize(j, lang())) : Promise.reject(new Error('404 job not found'))
  },
  updateJob(rid, patch) {
    const j = jobs.find((x) => x.rid === rid)
    if (!j) return Promise.reject(new Error('404 job not found'))
    if (patch.letter !== undefined) j.letter = patch.letter
    if (patch.status) {
      j.status = patch.status
      if (patch.status === 'applied' && !j.applied_at) {
        j.applied_at = new Date().toISOString().slice(0, 19)
        j.events = { ...j.events, applied: j.applied_at }
      }
    }
    saved.jobs[rid] = { status: j.status, letter: j.letter, applied_at: j.applied_at, events: j.events }
    persist()
    return delay(localize(j, lang()))
  },
  resumeUrl: () => null,
  stats() {
    const by_status: Stats['by_status'] = {}
    const by_source: Record<string, number> = {}
    const per_day: Record<string, number> = {}
    for (const j of jobs) {
      by_status[j.status] = (by_status[j.status] ?? 0) + 1
      by_source[j.source] = (by_source[j.source] ?? 0) + 1
      const d = j.fetched_at.slice(0, 10)
      per_day[d] = (per_day[d] ?? 0) + 1
    }
    const apps = jobs.filter((j) => j.applied_at)
    const funnel = Object.fromEntries(EVENT_KINDS.map((k) => [k, apps.filter((a) => a.events[k]).length])) as Record<EventKind, number>
    return delay({
      total: jobs.length,
      by_status,
      by_source,
      found_per_day: Object.fromEntries(Object.entries(per_day).sort()),
      applications: {
        total: apps.length,
        last_7_days: apps.filter((a) => (a.applied_at ?? '') >= '2026-11-28').length,
        funnel,
      },
      last_run: {
        started: '2026-12-05T15:00:07', finished: '2026-12-05T15:13:15',
        new: 38, filtered: 33, analyzed: 5, prepared: 1, error: '',
      },
      open_questions: 3,
    })
  },
  getSettings: () => delay({ ...saved.settings }),
  saveSettings(changes) {
    saved.settings = { ...saved.settings, ...changes }
    persist()
    return delay({ ...saved.settings })
  },
  runAutopilot: () => delay(undefined),
  profile: () => delay(makeProfile(lang(), saved.facts ?? null, saved.answers ?? {})),
  saveFacts(text) {
    saved.facts = text
    persist()
    return delay(undefined)
  },
  answerQuestion(id, body) {
    const status: Question['status'] = body.skip ? 'skipped' : 'answered'
    saved.answers = { ...saved.answers, [id]: { a: body.answer?.trim() ?? '', status } }
    persist()
    const q = makeProfile(lang(), null, saved.answers).questions.find((x) => x.id === id)
    return q ? delay(q) : Promise.reject(new Error('404 question not found'))
  },
  trackResumeUrl: () => null,
}
