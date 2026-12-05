import type { Api, Job, JobFilters, JobSummary, Page, Profile, Question, Settings, Stats } from './types'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${await res.text()}`)
  return res.json() as Promise<T>
}

export function filtersToParams(f: JobFilters): URLSearchParams {
  const p = new URLSearchParams()
  f.status.forEach((s) => p.append('status', s))
  f.source.forEach((s) => p.append('source', s))
  if (f.minScore > 0) p.set('min_score', String(f.minScore))
  if (f.q) p.set('q', f.q)
  if (f.remote !== 'any') p.set('remote', String(f.remote === 'yes'))
  if (f.days) p.set('days', String(f.days))
  p.set('sort', f.sort)
  return p
}

export const httpApi: Api = {
  listJobs(filters, limit, offset) {
    const p = filtersToParams(filters)
    p.set('limit', String(limit))
    p.set('offset', String(offset))
    return request<Page<JobSummary>>(`/jobs?${p}`)
  },
  getJob: (rid) => request<Job>(`/jobs/${rid}`),
  updateJob: (rid, patch) => request<Job>(`/jobs/${rid}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  resumeUrl: (rid) => `/api/jobs/${rid}/resume.pdf`,
  stats: () => request<Stats>('/stats'),
  getSettings: () => request<Settings>('/settings'),
  saveSettings: (changes) => request<Settings>('/settings', { method: 'PUT', body: JSON.stringify(changes) }),
  async runAutopilot() {
    await request('/run', { method: 'POST' })
  },
  profile: () => request<Profile>('/profile'),
  async saveFacts(text) {
    await request('/profile/facts', { method: 'PUT', body: JSON.stringify({ text }) })
  },
  answerQuestion: (id, body) => request<Question>(`/questions/${id}`, { method: 'POST', body: JSON.stringify(body) }),
  trackResumeUrl: (track) => `/api/resumes/${track}.pdf`,
}
