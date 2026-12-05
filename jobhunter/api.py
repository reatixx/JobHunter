"""JobHunter HTTP API for the web interface (web/).

Run:  .venv\\Scripts\\python.exe -m jobhunter.api          → http://127.0.0.1:8000
The built frontend (web/dist) is served from the same address; in development Vite proxies /api here.

Local single-user tool: the server listens on 127.0.0.1 only and has no accounts.
"""
from __future__ import annotations

import subprocess
from datetime import datetime, timedelta
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import db, facts
from .config import DEFAULTS, ROOT, load_settings, save_settings

app = FastAPI(title="JobHunter API", version="1.0")

Status = Literal["new", "ready", "interesting", "applied", "viewed", "interview", "rejected", "hidden"]

# heavy text fields left out of list responses (the detail endpoint returns them)
_HEAVY = ("description", "letter", "cv", "tailoring")
# settings the web interface may change; secrets and machine paths stay in .env / settings.json
EDITABLE_SETTINGS = {
    "ui_lang", "location", "home_area", "no_relocation", "skip_ru_by", "letter_language", "applicant_notes",
    "auto_queries", "auto_min_score", "auto_max_prepare", "auto_max_analyze", "auto_remote_only",
    "auto_skip_english_required", "auto_skip_basque", "auto_skip_catalan", "auto_skip_galician",
    "auto_skip_english_ads", "auto_skip_senior", "auto_block_words", "auto_times", "auto_min_gap_hours",
}


def _public(job: dict, full: bool = False) -> dict:
    out = {k: v for k, v in job.items() if full or k not in _HEAVY}
    out["has_resume"] = bool(_resume_pdf(job))
    if not full:
        a = job.get("analysis") or {}
        out["analysis"] = {k: a.get(k) for k in ("verdict", "summary", "seniority", "missing_skills")} if a else None
    return out


def _resume_pdf(job: dict) -> Path | None:
    folder = Path(job["app_dir"]) if job.get("app_dir") else None
    return next(folder.glob("*.pdf"), None) if folder and folder.exists() else None


def _remote(job: dict) -> bool:
    text = f"{job.get('location') or ''} {job.get('title') or ''}".lower()
    return any(w in text for w in ("remot", "teletrabajo", "remote", "a distancia"))


# --- jobs ------------------------------------------------------------------------------
@app.get("/api/jobs")
def list_jobs(
    status: list[Status] = Query(default=[]),
    source: list[str] = Query(default=[]),
    min_score: int | None = None,
    q: str = "",
    remote: bool | None = None,
    days: int | None = Query(default=None, ge=1, description="found in the last N days"),
    sort: Literal["score", "date"] = "score",
    limit: int = Query(default=50, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> dict:
    jobs = db.list_jobs(statuses=list(status) or None, sources=source or None)
    if min_score is not None:
        jobs = [j for j in jobs if (j.get("score") or 0) >= min_score]
    if q:
        needle = db._norm(q)
        jobs = [j for j in jobs if needle in db._norm(f"{j['title']} {j['company']} {j['location']}")]
    if remote is not None:
        jobs = [j for j in jobs if _remote(j) == remote]
    if days:
        since = (datetime.now() - timedelta(days=days)).isoformat()
        jobs = [j for j in jobs if (j.get("fetched_at") or "") >= since]
    if sort == "date":
        jobs.sort(key=lambda j: j.get("fetched_at") or "", reverse=True)
    return {"total": len(jobs), "items": [_public(j) for j in jobs[offset:offset + limit]]}


@app.get("/api/jobs/{rid}")
def get_job(rid: int) -> dict:
    job = db.get_job(rid)
    if not job:
        raise HTTPException(404, "job not found")
    out = _public(job, full=True)
    out["events"] = next((a["events"] for a in db.applications() if a["id"] == job["id"]), {})
    return out


class JobPatch(BaseModel):
    status: Status | None = None
    letter: str | None = None


@app.patch("/api/jobs/{rid}")
def patch_job(rid: int, patch: JobPatch) -> dict:
    job = db.get_job(rid)
    if not job:
        raise HTTPException(404, "job not found")
    fields = patch.model_dump(exclude_none=True)
    if fields.get("status") == "applied" and not job.get("applied_at"):
        db.add_event(job["id"], "applied")  # also sets applied_at
        fields.pop("status")
    if fields:
        db.update_job(job["id"], **fields)
    return get_job(rid)


@app.get("/api/jobs/{rid}/resume.pdf")
def job_resume(rid: int) -> FileResponse:
    job = db.get_job(rid)
    pdf = _resume_pdf(job) if job else None
    if not pdf:
        raise HTTPException(404, "no resume for this job")
    return FileResponse(pdf, media_type="application/pdf", filename=pdf.name)


# --- dashboard ---------------------------------------------------------------------------
@app.get("/api/stats")
def stats() -> dict:
    jobs = db.list_jobs()
    by_status: dict[str, int] = {}
    for j in jobs:
        by_status[j["status"]] = by_status.get(j["status"], 0) + 1
    apps = db.applications()
    week = (datetime.now() - timedelta(days=7)).isoformat()
    per_day: dict[str, int] = {}
    for j in jobs:
        d = (j.get("fetched_at") or "")[:10]
        if d >= (datetime.now() - timedelta(days=30)).date().isoformat():
            per_day[d] = per_day.get(d, 0) + 1
    return {
        "total": len(jobs),
        "by_status": by_status,
        "by_source": db.stats()["by_source"],
        "found_per_day": dict(sorted(per_day.items())),
        "applications": {
            "total": len(apps),
            "last_7_days": sum(1 for a in apps if (a["applied_at"] or "") >= week),
            "funnel": {k: sum(1 for a in apps if k in a["events"]) for k in db.EVENT_KINDS},
        },
        "last_run": db.kv_get("last_run"),
        "open_questions": len(facts.open_questions()),
    }


# --- autopilot ---------------------------------------------------------------------------
@app.post("/api/run")
def run_autopilot() -> dict:
    flags = getattr(subprocess, "DETACHED_PROCESS", 0) | getattr(subprocess, "CREATE_NO_WINDOW", 0)
    subprocess.Popen([str(ROOT / ".venv" / "Scripts" / "pythonw.exe"), "-m", "jobhunter.pipeline"],
                     cwd=ROOT, creationflags=flags)
    return {"started": True}


# --- settings ----------------------------------------------------------------------------
@app.get("/api/settings")
def get_settings() -> dict:
    s = load_settings()
    return {k: s.get(k, DEFAULTS.get(k)) for k in sorted(EDITABLE_SETTINGS)}


@app.put("/api/settings")
def put_settings(changes: dict) -> dict:
    unknown = set(changes) - EDITABLE_SETTINGS
    if unknown:
        raise HTTPException(422, f"not editable: {', '.join(sorted(unknown))}")
    s = load_settings()
    s.update(changes)
    save_settings(s)
    return get_settings()


# --- profile: fact base, the agents' questions, master resumes --------------------------
def _track_info(track: str) -> dict:
    info = facts.TRACKS[track]
    built = db.kv_get(f"master_{track}") or {}
    pdf = Path(built["pdf"]) if built.get("pdf") else None
    has_pdf = bool(pdf and pdf.exists())
    return {
        "id": track,
        "name": info["name"],
        "roles": info["roles"],
        "has_pdf": has_pdf,
        "built_at": datetime.fromtimestamp(pdf.stat().st_mtime).isoformat(timespec="seconds") if has_pdf else None,
        "lang": built.get("lang"),
        "headline": (built.get("resume") or {}).get("headline"),
        "summary": (built.get("resume") or {}).get("summary"),
        "keywords": built.get("keywords_used") or [],
        "changes": built.get("changes_made") or [],
    }


@app.get("/api/profile")
def get_profile() -> dict:
    order = {"open": 0, "answered": 1, "skipped": 2}
    questions = sorted(facts.get_qa(), key=lambda q: (order.get(q["status"], 3), q.get("asked") or ""))
    return {
        "facts": facts.get_facts(),
        "questions": [{k: q.get(k) for k in ("id", "q", "a", "status", "context", "asked")} for q in questions],
        "tracks": [_track_info(t) for t in facts.TRACKS],
    }


class FactsBody(BaseModel):
    text: str


@app.put("/api/profile/facts")
def put_facts(body: FactsBody) -> dict:
    facts.set_facts(body.text)
    return {"facts": facts.get_facts()}


class AnswerBody(BaseModel):
    answer: str | None = None
    skip: bool = False


@app.post("/api/questions/{qid}")
def answer_question(qid: str, body: AnswerBody) -> dict:
    if body.skip:
        q = facts.skip(qid)
    elif body.answer and body.answer.strip():
        q = facts.answer(qid, body.answer)
    else:
        raise HTTPException(422, "answer or skip is required")
    if not q:
        raise HTTPException(404, "question not found")
    return {k: q.get(k) for k in ("id", "q", "a", "status", "context", "asked")}


@app.get("/api/resumes/{track}.pdf")
def master_resume(track: str) -> FileResponse:
    built = db.kv_get(f"master_{track}") if track in facts.TRACKS else None
    pdf = Path(built["pdf"]) if built and built.get("pdf") else None
    if not pdf or not pdf.exists():
        raise HTTPException(404, "no resume built for this track")
    return FileResponse(pdf, media_type="application/pdf", filename=pdf.name)


# --- frontend ----------------------------------------------------------------------------
_DIST = ROOT / "web" / "dist"
if _DIST.exists():
    app.mount("/", StaticFiles(directory=_DIST, html=True), name="web")


def main() -> None:
    import uvicorn
    uvicorn.run("jobhunter.api:app", host="127.0.0.1", port=8000)


if __name__ == "__main__":
    main()
