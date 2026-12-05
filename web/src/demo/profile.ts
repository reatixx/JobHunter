import type { Profile, Question, ResumeTrack } from '../api/types'
import type { Lang } from './data'

/** The fictional candidate of the public demo: «Alex Demo», looking for support or junior frontend work. */
type L = Record<Lang, string>

const FACTS: L = {
  es: `# Alex Demo — base de datos personal

## Experiencia
- 2023–2025 · Técnico de soporte N1, Nubeluz Sistemas (Bilbao). Unos 40 tickets al día en Jira Service Management, altas y bajas de usuarios en Active Directory, incidencias de impresoras y VPN.
- 2022 · Prácticas de desarrollo web, Kalimotxo Labs. Maquetación de landings con HTML, CSS y JavaScript.

## Formación
- CFGS Desarrollo de Aplicaciones Web (2022).
- Curso de React y TypeScript (2025), proyecto final: este panel.

## Idiomas
- Español — nativo · Inglés — B2 · Francés — A2

## POR ACLARAR
- ¿Cuántos usuarios atendía el servicio de soporte?`,
  en: `# Alex Demo — fact base

## Experience
- 2023–2025 · Level 1 support technician, Nubeluz Sistemas (Bilbao). About 40 tickets a day in Jira Service Management, user accounts in Active Directory, printer and VPN incidents.
- 2022 · Web development internship, Kalimotxo Labs. Landing pages in HTML, CSS and JavaScript.

## Education
- Higher vocational diploma in web application development (2022).
- React and TypeScript course (2025); final project: this dashboard.

## Languages
- Spanish — native · English — B2 · French — A2

## TO CLARIFY
- How many users did the support desk serve?`,
  ru: `# Alex Demo — база фактов

## Опыт
- 2023–2025 · Специалист поддержки 1-й линии, Nubeluz Sistemas (Бильбао). Около 40 тикетов в день в Jira Service Management, учётные записи в Active Directory, инциденты с принтерами и VPN.
- 2022 · Стажировка по веб-разработке, Kalimotxo Labs. Вёрстка лендингов на HTML, CSS и JavaScript.

## Образование
- Колледж, веб-разработка (CFGS DAW, 2022).
- Курс React и TypeScript (2025), итоговый проект — эта панель.

## Языки
- Испанский — родной · Английский — B2 · Французский — A2

## УТОЧНИТЬ
- Скольких пользователей обслуживала поддержка?`,
}

const QUESTIONS: { id: string; status: Question['status']; q: L; a?: L; context: L; asked: string }[] = [
  {
    id: 'q1', status: 'open', asked: '2026-12-04T09:12:00',
    q: { es: '¿A cuántos usuarios daba soporte el equipo?', en: 'How many users did the support team serve?', ru: 'Скольких пользователей обслуживала команда поддержки?' },
    context: { es: 'CV principal: Soporte', en: 'master resume: Support', ru: 'основное резюме: Поддержка' },
  },
  {
    id: 'q2', status: 'open', asked: '2026-12-04T09:12:00',
    q: { es: '¿Qué porcentaje de tickets resolvías sin escalar?', en: 'What share of tickets did you solve without escalating?', ru: 'Какую долю тикетов ты решал без эскалации?' },
    context: { es: 'CV principal: Soporte', en: 'master resume: Support', ru: 'основное резюме: Поддержка' },
  },
  {
    id: 'q3', status: 'open', asked: '2026-12-03T15:40:00',
    q: { es: '¿Tienes el proyecto del curso de React publicado en GitHub?', en: 'Is your React course project published on GitHub?', ru: 'Проект с курса React выложен на GitHub?' },
    context: { es: 'CV principal: Frontend', en: 'master resume: Frontend', ru: 'основное резюме: Фронтенд' },
  },
  {
    id: 'q4', status: 'answered', asked: '2026-12-01T10:05:00',
    q: { es: '¿Tienes permiso de trabajo en España?', en: 'Do you have a work permit in Spain?', ru: 'Есть ли разрешение на работу в Испании?' },
    a: { es: 'Sí, NIE y permiso de trabajo.', en: 'Yes, NIE and work permit.', ru: 'Да, NIE и разрешение на работу.' },
    context: { es: 'carta para Ventisca Digital', en: 'letter for Ventisca Digital', ru: 'письмо для Ventisca Digital' },
  },
]

const TRACKS: { id: string; name: L; roles: string[]; headline: L; summary: L; keywords: string[]; changes: L[]; built_at: string | null }[] = [
  {
    id: 'support',
    name: { es: 'Soporte', en: 'Support', ru: 'Поддержка' },
    roles: ['Técnico de soporte IT', 'Helpdesk N1/N2', 'Soporte de aplicaciones'],
    headline: { es: 'Técnico de soporte IT', en: 'IT support technician', ru: 'Специалист IT-поддержки' },
    summary: {
      es: 'Técnico de soporte N1 con dos años de experiencia en entornos Windows y Active Directory. Gestión de incidencias en Jira Service Management, atención a usuarios y resolución de problemas de red y VPN.',
      en: 'Level 1 support technician with two years in Windows and Active Directory environments. Incident handling in Jira Service Management, user support, network and VPN troubleshooting.',
      ru: 'Специалист поддержки 1-й линии, два года с Windows и Active Directory. Инциденты в Jira Service Management, работа с пользователями, проблемы сети и VPN.',
    },
    keywords: ['Active Directory', 'Jira Service Management', 'ITIL', 'Windows 10/11', 'VPN', 'Office 365'],
    changes: [
      { es: 'Los tickets diarios aparecen como cifra en la experiencia', en: 'Daily tickets shown as a number in the experience', ru: 'Тикеты в день указаны цифрой в опыте' },
      { es: 'Habilidades con las palabras exactas de las ofertas', en: 'Skills worded exactly as in the job ads', ru: 'Навыки названы так же, как в вакансиях' },
    ],
    built_at: '2026-12-04T09:12:00',
  },
  {
    id: 'frontend',
    name: { es: 'Frontend', en: 'Frontend', ru: 'Фронтенд' },
    roles: ['Desarrollador Frontend Junior', 'Maquetador web'],
    headline: { es: 'Desarrollador frontend junior', en: 'Junior frontend developer', ru: 'Junior фронтенд-разработчик' },
    summary: {
      es: 'Desarrollador frontend junior con base en HTML, CSS y JavaScript y un proyecto reciente en React y TypeScript. La experiencia en soporte aporta trato con usuarios y gestión de incidencias en producción.',
      en: 'Junior frontend developer grounded in HTML, CSS and JavaScript, with a recent React and TypeScript project. Support experience brings user empathy and production incident handling.',
      ru: 'Junior фронтенд-разработчик: HTML, CSS, JavaScript и свежий проект на React и TypeScript. Опыт поддержки — понимание пользователей и инцидентов в продакшене.',
    },
    keywords: ['React', 'TypeScript', 'HTML5', 'CSS3', 'JavaScript', 'Git'],
    changes: [
      { es: 'El proyecto del curso va primero, con enlace', en: 'The course project comes first, with a link', ru: 'Проект с курса идёт первым, со ссылкой' },
    ],
    built_at: '2026-12-03T15:40:00',
  },
  {
    id: 'hardware',
    name: { es: 'Microinformática', en: 'Hardware', ru: 'Железо' },
    roles: ['Técnico microinformático', 'Técnico de montaje y reparación'],
    headline: { es: '', en: '', ru: '' },
    summary: { es: '', en: '', ru: '' },
    keywords: [],
    changes: [],
    built_at: null,
  },
]

export function makeProfile(lang: Lang, facts: string | null, answers: Record<string, { a: string; status: Question['status'] }>): Profile {
  const questions: Question[] = QUESTIONS.map((q) => ({
    id: q.id,
    q: q.q[lang],
    a: answers[q.id]?.a ?? q.a?.[lang] ?? '',
    status: answers[q.id]?.status ?? q.status,
    context: q.context[lang],
    asked: q.asked,
  }))
  const order = { open: 0, answered: 1, skipped: 2 }
  questions.sort((a, b) => order[a.status] - order[b.status])
  const tracks: ResumeTrack[] = TRACKS.map((t) => ({
    id: t.id,
    name: t.name[lang],
    roles: t.roles,
    has_pdf: false,
    built_at: t.built_at,
    lang: t.built_at ? 'es' : null,
    headline: t.headline[lang] || null,
    summary: t.summary[lang] || null,
    keywords: t.keywords,
    changes: t.changes.map((c) => c[lang]),
  }))
  return { facts: facts ?? FACTS[lang], questions, tracks }
}
