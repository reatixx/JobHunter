export const STATUSES = ['new', 'ready', 'interesting', 'applied', 'viewed', 'interview', 'rejected', 'hidden'] as const
export type Status = (typeof STATUSES)[number]

export const EVENT_KINDS = ['applied', 'viewed', 'reply', 'interview', 'offer', 'rejected'] as const
export type EventKind = (typeof EVENT_KINDS)[number]

export type Verdict = 'apply' | 'maybe' | 'no_match'

export interface Analysis {
  verdict: Verdict
  summary: string
  seniority: string
  missing_skills: string[]
  key_requirements?: string[]
  matched_skills?: string[]
  red_flags?: string[]
  language_requirements?: string
  salary_info?: string
  application_tips?: string
}

export interface JobSummary {
  rid: number
  id: string
  source: string
  title: string
  company: string
  location: string
  url: string
  salary: string
  posted: string
  fetched_at: string
  status: Status
  score: number | null
  filtered: string | null
  applied_at: string | null
  has_resume: boolean
  analysis: Analysis | null
}

export interface Job extends JobSummary {
  description: string
  letter: string | null
  events: Partial<Record<EventKind, string>>
}

export interface JobFilters {
  status: Status[]
  source: string[]
  minScore: number
  q: string
  remote: 'any' | 'yes' | 'no'
  days: number | null
  sort: 'score' | 'date'
}

export interface Page<T> {
  total: number
  items: T[]
}

export interface LastRun {
  started: string
  finished: string
  new: number
  filtered: number
  analyzed: number
  prepared: number
  error: string
}

export interface Stats {
  total: number
  by_status: Partial<Record<Status, number>>
  by_source: Record<string, number>
  found_per_day: Record<string, number>
  applications: {
    total: number
    last_7_days: number
    funnel: Record<EventKind, number>
  }
  last_run: LastRun | null
  open_questions: number
}

export interface Settings {
  location: string
  home_area: string
  no_relocation: boolean
  skip_ru_by: boolean
  auto_queries: string
  auto_min_score: number
  auto_max_prepare: number
  auto_remote_only: boolean
  auto_skip_english_required: boolean
  auto_skip_basque: boolean
  auto_skip_catalan: boolean
  auto_skip_galician: boolean
  auto_skip_english_ads: boolean
  auto_block_words: string
  auto_times: string
  auto_min_gap_hours: number
  letter_language: string
  applicant_notes: string
  [key: string]: unknown
}

/** Everything the interface needs from a backend. Two implementations: HTTP (real) and demo (in memory). */
export interface Api {
  listJobs(filters: JobFilters, limit: number, offset: number): Promise<Page<JobSummary>>
  getJob(rid: number): Promise<Job>
  updateJob(rid: number, patch: { status?: Status; letter?: string }): Promise<Job>
  resumeUrl(rid: number): string | null
  stats(): Promise<Stats>
  getSettings(): Promise<Settings>
  saveSettings(changes: Partial<Settings>): Promise<Settings>
  runAutopilot(): Promise<void>
  profile(): Promise<Profile>
  saveFacts(text: string): Promise<void>
  answerQuestion(id: string, body: { answer?: string; skip?: boolean }): Promise<Question>
  trackResumeUrl(track: string): string | null
}

export interface Question {
  id: string
  q: string
  a: string
  status: 'open' | 'answered' | 'skipped'
  context: string
  asked: string | null
}

export interface ResumeTrack {
  id: string
  name: string
  roles: string[]
  has_pdf: boolean
  built_at: string | null
  lang: string | null
  headline: string | null
  summary: string | null
  keywords: string[]
  changes: string[]
}

export interface Profile {
  facts: string
  questions: Question[]
  tracks: ResumeTrack[]
}
