# JobHunter

**My job search assistant for Spain, built on AI agents.**

**[▶ Try the demo](https://reatixx.github.io/JobHunter/)** (fictional data, nothing to install) · [Español](README.md)

Looking for work in Spain took me hours: checking several job boards, skipping ads that require C1 English
or a car, tailoring the resume and writing a letter for each one. JobHunter automates the repetitive part
and leaves me only what needs a human decision: reviewing and sending.

![Dashboard](docs/screenshots/dashboard.jpg)

## What it does

**1. Finds jobs** across several sources, without duplicates:
LinkedIn (public view), InfoJobs (official API), Jooble (API), Job Today, remote job boards
(Remotive, RemoteOK, Himalayas, Jobicy, Arbeitnow) and Telegram channels. Jobs can also be added by hand.
Reposts of the same job through aggregators (Jobleads, Jooble, Talent…) are recognised and hidden.

**2. Filters without AI** (fast and free), showing the reason for every job it drops:
- mandatory B2/C1 English ("a plus" doesn't count);
- mandatory Basque, Catalan or Galician;
- remote or close to home only (no relocation);
- manager or senior roles;
- unpaid internships;
- driving licence or own car required;
- the user's own blocked words.

**3. Scores** each job with a local model (Ollama, `qwen2.5:14b`): match %, requirements, gaps, red flags.

**4. Prepares the application** for the best ones (Claude): a resume tailored to the job as PDF and DOCX,
optimised for ATS, and a cover letter in Spanish.
Resumes are built from a **fact base** about the candidate, not from the old resume, so the agents
don't invent experience. When a fact is missing, the agent asks instead of guessing.

**5. Notifies on Telegram** about each ready application: one message with the card and the letter, the PDF resume
behind a button, and "✅ Sent", "🙈 Skip" and "✏️ Edit letter" buttons (you say what to change and the agent rewrites it).

**6. Runs by itself** on the Windows Task Scheduler. It never sends anything without me.

## Web interface

React + TypeScript over a FastAPI backend. Spanish, English and Russian; light and dark themes.

| Applications by stage | Job details |
|---|---|
| ![Applications](docs/screenshots/applications.jpg) | ![Job](docs/screenshots/job.jpg) |

- **Dashboard**: jobs found per day, application funnel, sources, the last autopilot run.
- **Jobs**: filters by status, match, work format, date and source. Filters live in the URL, so Back works and a filtered view can be shared.
- **Applications**: from draft to answer, with each one's progress.
- **Profile**: resumes per job type, the fact base and the agents' open questions.

![Profile](docs/screenshots/profile.jpg)

The demo is the same interface running on fictional data in the browser. It is published to GitHub Pages on every change to `web/`.

## Agents

| # | Agent | What it does | Backend |
|---|---|---|---|
| 1 | Resume analysis | profile, strengths and weaknesses, keywords | Claude |
| 2 | Job analysis | match %, requirements, gaps | Ollama (local) |
| 3 | Cover letter | a letter in Spanish tailored to the job | Claude |
| 4 | Resume tailoring | profile and keywords for the job | Claude |
| 5 | ATS audit | the real keywords in the job ads, knockout criteria | Claude |
| 6 | New resume | rewrites the resume for ATS (real facts only) → PDF and DOCX | Claude |

The final PDF is checked the way an ATS would read it: the text is extracted again and keyword coverage recalculated.

## Tech

**Backend:** Python · FastAPI · SQLite · Pydantic (structured model output) · Anthropic SDK (Claude) ·
Ollama · requests/BeautifulSoup · fpdf2 and python-docx · Telegram Bot API · Windows Task Scheduler.

**Frontend:** React 19 · TypeScript · Vite · TanStack Query · React Router · i18next · CSS Modules ·
hand-written SVG charts, no UI library.

**CI:** GitHub Actions (lint, build and deploy the demo to GitHub Pages).

## Getting started

```bat
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
copy .env.example .env      :: keys: Claude, Jooble, InfoJobs, Telegram

cd web
npm install
npm run build
cd ..
.venv\Scripts\python.exe -m jobhunter.api      :: web interface at http://localhost:8000
```

The earlier Streamlit interface is still there: `run.bat` → http://localhost:8501.

Manual autopilot run: `.venv\Scripts\python.exe -m jobhunter.pipeline [--skip-search] [--max-prepare N]`;
schedule: `--install-schedule` / `--remove-schedule`.

Languages: the web interface, the Streamlit app and the Telegram bot come in Spanish, English and Russian
(`web/src/i18n`, `locales/`). The agents write their explanations in the interface language,
and resumes and letters in the language of the job ad (Spanish or English).

## How I built it

Built with **Claude Code** (AI-assisted development). I defined what I needed and the filtering rules,
based on my own experience of looking for work, and tested the system on real job ads; the AI wrote the code
to those specifications. I have prepared and sent real applications with JobHunter.
