import { NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { IS_DEMO } from '../api'
import { useTheme } from '../hooks/useTheme'
import { LANGUAGES } from '../i18n'
import s from './Layout.module.css'

const NAV = [
  { to: '/', key: 'dashboard', icon: '◧' },
  { to: '/jobs', key: 'jobs', icon: '☰' },
  { to: '/applications', key: 'applications', icon: '✉' },
  { to: '/profile', key: 'profile', icon: '◉' },
  { to: '/settings', key: 'settings', icon: '⚙' },
] as const

const iconProps = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

const SunIcon = () => (
  <svg {...iconProps}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
)
const MoonIcon = () => (
  <svg {...iconProps}><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
)

export function Layout() {
  const { t, i18n } = useTranslation()
  const { theme, toggle } = useTheme()

  return (
    <div className={s.shell}>
      <aside className={s.sidebar}>
        <NavLink to="/" className={s.brand}>
          <span className={s.logo} aria-hidden="true">💼</span>
          <span>
            <span className={s.brandName}>JobHunter</span>
            <span className={s.brandTag}>{t('app.tagline')}</span>
          </span>
        </NavLink>

        <nav className={s.nav} aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={s.link}>
              <span className={s.icon} aria-hidden="true">{n.icon}</span>
              {t(`nav.${n.key}`)}
            </NavLink>
          ))}
        </nav>

        <div className={s.footer}>
          <div className={s.controls}>
            <label className="visually-hidden" htmlFor="lang">{t('lang.label')}</label>
            <select id="lang" className={s.select} value={i18n.language} onChange={(e) => void i18n.changeLanguage(e.target.value)}>
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
            <button
              type="button"
              className={s.iconButton}
              onClick={toggle}
              aria-label={theme === 'dark' ? t('theme.light') : t('theme.dark')}
              title={theme === 'dark' ? t('theme.light') : t('theme.dark')}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
          <a className={s.repo} href="https://github.com/reatixx/JobHunter" target="_blank" rel="noreferrer">GitHub ↗</a>
        </div>
      </aside>

      <main className={s.main}>
        {IS_DEMO && (
          <p className={s.demo}>
            <span aria-hidden="true">🧪</span>
            <span><strong>{t('app.demo')}.</strong> {t('app.demoHint')}</span>
          </p>
        )}
        <Outlet />
      </main>
    </div>
  )
}
