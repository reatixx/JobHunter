# JobHunter web UI

React 19 + TypeScript + Vite frontend for JobHunter. It talks to the FastAPI backend (`jobhunter/api.py`), or runs on fictional data in demo mode.

```bash
npm install
npm run dev          # UI on :5173, proxies /api to the backend on :8000
npm run dev:demo     # same UI on built-in demo data, no backend needed
npm run build        # web/dist, served by `python -m jobhunter.api` at http://localhost:8000
npm run build:demo   # web/dist-demo, a static site for GitHub Pages
```

- Data: TanStack Query; filters live in the URL, so Back works and a filtered view can be shared.
- i18n: i18next, Spanish / English / Russian (`src/i18n`).
- Styling: CSS Modules over design tokens in `src/index.css`, light and dark themes, no UI library.
- Charts: hand-written SVG with tooltips and a table for screen readers.
