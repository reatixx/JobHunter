import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark'
const KEY = 'jobhunter-theme'

/** The theme is applied in index.html before React starts; this hook only reads and toggles it. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme as Theme) ?? 'light')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(KEY, theme)
  }, [theme])
  return { theme, toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }
}
