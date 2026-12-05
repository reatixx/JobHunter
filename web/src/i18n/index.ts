import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import es from './es.json'
import ru from './ru.json'

export const LANGUAGES = [
  { code: 'es', label: 'Español' },
  { code: 'en', label: 'English' },
  { code: 'ru', label: 'Русский' },
] as const

const STORAGE_KEY = 'jobhunter-lang'
const fromBrowser = navigator.language.slice(0, 2)
const initial = localStorage.getItem(STORAGE_KEY)
  ?? (LANGUAGES.some((l) => l.code === fromBrowser) ? fromBrowser : 'es')

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, es: { translation: es }, ru: { translation: ru } },
  lng: initial,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

i18n.on('languageChanged', (lng) => {
  localStorage.setItem(STORAGE_KEY, lng)
  document.documentElement.lang = lng
})
document.documentElement.lang = i18n.language

export default i18n
