import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// `npm run dev`        → talks to the FastAPI backend (python -m jobhunter.api) through the /api proxy
// `npm run build:demo` → static build with fictional data, no backend (GitHub Pages)
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
})
