/**
 * Fictional data for the public demo: invented companies and jobs, no real people or employers.
 * Generated from a fixed seed, so every visitor sees the same picture.
 */
import type { Analysis, EventKind, Job, Status, Verdict } from '../api/types'

export type Lang = 'es' | 'en' | 'ru'
type L = Record<Lang, string>

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

const COMPANIES = [
  'Nubeluz Sistemas', 'Kalimotxo Labs', 'Itsasoa Tech', 'Puente Digital', 'Ondarra Software',
  'Mirador Cloud', 'Txoko Data', 'Faro Helpdesk Services', 'Larrea Consulting', 'Pixelmar Studio',
  'Arbola Networks', 'Brisa Retail Tech', 'Gaztelu Industrial IT', 'Lumen Fintech', 'Zubia Health Digital',
]

const CITIES = ['Bilbao', 'Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Zaragoza', 'Málaga', 'Donostia']
const SOURCES = ['linkedin', 'infojobs', 'jooble', 'remoteok', 'himalayas', 'jobtoday']

interface Template {
  title: string
  track: 'support' | 'frontend'
  base: number
  missing: L[]
}

const TEMPLATES: Template[] = [
  { title: 'Técnico/a de Soporte IT N1', track: 'support', base: 82, missing: [] },
  { title: 'Helpdesk N1/N2 con inglés', track: 'support', base: 70, missing: [{ es: 'Inglés B2', en: 'English B2', ru: 'Английский B2' }] },
  { title: 'Técnico/a de Sistemas Microinformáticos', track: 'support', base: 74, missing: [{ es: 'Active Directory avanzado', en: 'Advanced Active Directory', ru: 'Active Directory на продвинутом уровне' }] },
  { title: 'Service Desk Analyst', track: 'support', base: 68, missing: [{ es: 'ITIL Foundation', en: 'ITIL Foundation', ru: 'ITIL Foundation' }] },
  { title: 'Soporte de Aplicaciones Junior', track: 'support', base: 77, missing: [{ es: 'SQL básico', en: 'Basic SQL', ru: 'Базовый SQL' }] },
  { title: 'Operador/a NOC 24x7', track: 'support', base: 60, missing: [{ es: 'Turnos de noche', en: 'Night shifts', ru: 'Ночные смены' }] },
  { title: 'Desarrollador/a Frontend Junior (React)', track: 'frontend', base: 72, missing: [{ es: 'Testing con Jest', en: 'Testing with Jest', ru: 'Тестирование на Jest' }] },
  { title: 'Maquetador/a Web HTML/CSS', track: 'frontend', base: 80, missing: [] },
  { title: 'Frontend Developer (TypeScript, Vue)', track: 'frontend', base: 58, missing: [{ es: 'Vue 3', en: 'Vue 3', ru: 'Vue 3' }, { es: '2 años de experiencia', en: '2 years of experience', ru: '2 года опыта' }] },
  { title: 'Desarrollador/a Web WordPress', track: 'frontend', base: 55, missing: [{ es: 'PHP', en: 'PHP', ru: 'PHP' }] },
  { title: 'QA Tester Manual Junior', track: 'support', base: 66, missing: [{ es: 'Jira avanzado', en: 'Advanced Jira', ru: 'Jira на продвинутом уровне' }] },
  { title: 'Técnico/a de Atención al Cliente Digital', track: 'support', base: 79, missing: [] },
]

const SUMMARY: Record<'support' | 'frontend', L> = {
  support: {
    es: 'Soporte a usuarios por teléfono y ticket: incidencias de hardware, software y accesos. Equipo pequeño, formación inicial.',
    en: 'User support by phone and tickets: hardware, software and access incidents. Small team, onboarding training.',
    ru: 'Поддержка пользователей по телефону и в тикетах: инциденты с железом, ПО и доступами. Небольшая команда, есть обучение.',
  },
  frontend: {
    es: 'Maquetación y desarrollo de interfaces para una plataforma web interna, en equipo con diseño y backend.',
    en: 'Building interfaces for an internal web platform, together with design and backend teams.',
    ru: 'Вёрстка и разработка интерфейсов внутренней веб-платформы вместе с дизайнерами и бэкендом.',
  },
}

const MATCHED: Record<'support' | 'frontend', L[]> = {
  support: [
    { es: 'Gestión de incidencias', en: 'Incident management', ru: 'Работа с инцидентами' },
    { es: 'Atención al usuario', en: 'User support', ru: 'Поддержка пользователей' },
    { es: 'Windows 10/11', en: 'Windows 10/11', ru: 'Windows 10/11' },
  ],
  frontend: [
    { es: 'HTML y CSS semántico', en: 'Semantic HTML and CSS', ru: 'Семантичные HTML и CSS' },
    { es: 'React', en: 'React', ru: 'React' },
    { es: 'Git', en: 'Git', ru: 'Git' },
  ],
}

const TIPS: L = {
  es: 'Destaca la experiencia real con usuarios y los proyectos publicados en GitHub.',
  en: 'Highlight real experience with users and the projects published on GitHub.',
  ru: 'Сделай акцент на реальном опыте с пользователями и проектах на GitHub.',
}

const FILTER_REASONS: L[] = [
  { es: 'inglés C1 obligatorio', en: 'English C1 required', ru: 'обязателен английский C1' },
  { es: 'carné de conducir obligatorio', en: 'driving licence required', ru: 'нужны водительские права' },
  { es: 'puesto senior («Senior»)', en: 'senior role («Senior»)', ru: 'старшая роль («Senior»)' },
  { es: 'fuera de la zona (Lisboa)', en: 'outside the area (Lisbon)', ru: 'вне региона (Лиссабон)' },
]

const LETTER = (title: string, company: string) =>
  `Estimado equipo de ${company}:\n\nMe interesa mucho el puesto de ${title}. Tengo experiencia en soporte a usuarios ` +
  'y gestión de incidencias, y disfruto resolviendo problemas de forma clara y paciente.\n\n' +
  'Quedo a su disposición para una entrevista.\n\nUn saludo,\nAlex Demo'

export interface DemoJob extends Omit<Job, 'analysis' | 'filtered'> {
  _template: Template
  _missing: L[]
  _filtered: L | null
  _verdict: Verdict
}

export function makeJobs(now = new Date('2026-12-05T18:00:00')): DemoJob[] {
  const rand = rng(20261205)
  const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)]
  const jobs: DemoJob[] = []
  for (let i = 0; i < 64; i++) {
    const t = pick(TEMPLATES)
    const company = pick(COMPANIES)
    const remote = rand() < 0.3
    const city = pick(CITIES)
    const fetched = new Date(now.getTime() - Math.floor(rand() * 21 * 24) * 3600_000)
    const score = Math.max(15, Math.min(95, Math.round(t.base + (rand() - 0.5) * 30)))
    const filtered = rand() < 0.18 ? pick(FILTER_REASONS) : null
    let status: Status = 'new'
    const events: Partial<Record<EventKind, string>> = {}
    const day = (d: number) => new Date(fetched.getTime() + d * 86400_000).toISOString().slice(0, 19)
    if (filtered) status = 'hidden'
    else if (score >= 75) {
      const r = rand()
      if (r < 0.3) status = 'ready'
      else if (r < 0.85) {
        events.applied = day(1)
        status = 'applied'
        const o = rand()
        if (o < 0.3) { events.viewed = day(3); status = 'viewed' }
        if (o < 0.12) { events.interview = day(6); status = 'interview' }
        else if (o > 0.7) { events.rejected = day(9); status = 'rejected' }
      }
    } else if (score >= 65 && rand() < 0.3) status = 'interesting'
    const verdict: Verdict = score >= 70 ? 'apply' : score >= 50 ? 'maybe' : 'no_match'
    jobs.push({
      rid: i + 1,
      id: `demo:${i + 1}`,
      source: pick(SOURCES),
      title: t.title,
      company,
      location: remote ? 'Remoto (España)' : `${city}, España`,
      url: 'https://example.com/jobs/' + (i + 1),
      salary: rand() < 0.45 ? `${18 + Math.floor(rand() * 10)}.000 – ${26 + Math.floor(rand() * 12)}.000 €` : '',
      posted: fetched.toISOString().slice(0, 10),
      fetched_at: fetched.toISOString().slice(0, 19),
      status,
      score: filtered ? null : score,
      applied_at: events.applied ?? null,
      has_resume: status !== 'new' && status !== 'hidden' && status !== 'interesting',
      description:
        `${company} busca ${t.title} para su equipo${remote ? ' en remoto' : ` en ${city}`}.\n\n` +
        'Funciones: atención a usuarios, documentación, mejora continua.\n' +
        'Requisitos: experiencia previa valorable, ganas de aprender, español fluido.\n' +
        'Ofrecemos: contrato indefinido, horario flexible, formación.',
      letter: status === 'new' || status === 'hidden' ? null : LETTER(t.title, company),
      events,
      _template: t,
      _missing: t.missing,
      _filtered: filtered,
      _verdict: verdict,
    })
  }
  return jobs
}

export function localize(job: DemoJob, lang: Lang): Job {
  const t = job._template
  const analysis: Analysis | null = job.score == null ? null : {
    verdict: job._verdict,
    summary: SUMMARY[t.track][lang],
    seniority: 'junior',
    missing_skills: job._missing.map((m) => m[lang]),
    matched_skills: MATCHED[t.track].map((m) => m[lang]),
    key_requirements: [...MATCHED[t.track], ...job._missing].map((m) => m[lang]),
    red_flags: [],
    application_tips: TIPS[lang],
  }
  const { _template, _missing, _filtered, _verdict, ...rest } = job
  void _template; void _missing; void _verdict
  return { ...rest, analysis, filtered: _filtered ? _filtered[lang] : null }
}
