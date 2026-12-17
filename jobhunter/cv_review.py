"""Weekly resume check against the market: what the jobs found this week ask for, and what the resume shows.

The idea comes from ChatGPT dots (18.12.2026): besides finding jobs, tell the candidate what their
resume is missing. Honest by design: gaps the candidate may really have become questions for the
fact base (answered in Telegram), never invented experience.

CLI (run with the project's .venv python):
  python -m jobhunter.cv_review              — print the review for the last 7 days
  python -m jobhunter.cv_review --days 14    — another period
"""
from __future__ import annotations

import argparse
import html
import json
import re
import sys

from pydantic import Field

from . import db, facts
from .config import load_settings
from .i18n import tr
from .llm import ask_json
from .models import _Strict

MIN_SCORE = 30      # jobs below this are noise (wrong field), they would skew the picture
MAX_JOBS = 60
MIN_JOBS = 5        # fewer analysed jobs than this: not enough to talk about "the market"


class Requirement(_Strict):
    requirement: str = Field(description="A requirement in the candidate's words, short")
    jobs: int = Field(description="In how many of the given jobs it appears")


class Shown(Requirement):
    evidence: str = Field(description="VERBATIM quote (5-15 words, copied exactly) from the fact base that proves "
                                      "the candidate has it. Not from a line marked as unverified")
    advice: str = Field(description="How to show it better in the resume: which fact from the fact base to move up "
                                    "or phrase like the jobs do. One sentence")


class Gap(Requirement):
    kind: str = Field(description="'learn' if the fact base clearly shows the candidate lacks it, 'ask' if the fact "
                                  "base simply says nothing about it")
    advice: str = Field(description="For 'learn': the cheapest concrete way to close it (a free course, a "
                                    "certificate, a small project), one sentence. For 'ask': empty")


class CVReview(_Strict):
    summary: str = Field(description="2-3 sentences: what this week's jobs want most and how the resume fits")
    top: list[Requirement] = Field(description="Up to 8 most frequent requirements across the jobs, most "
                                               "frequent first")
    hidden: list[Shown] = Field(description="Requirements the candidate meets according to the fact base, but the "
                                            "resume does not make visible enough. Up to 5")
    gaps: list[Gap] = Field(description="Frequent requirements not covered by the fact base. Up to 5, most "
                                        "frequent first")
    questions: list[str] = Field(description="For every gap of kind 'ask': one short question to the candidate "
                                             "(do you have / have you done X?), in the interface language")


SYSTEM = (
    "You review a job seeker's resume against the jobs found for them this week. You get the candidate's fact "
    "base (the only source of truth about them) and a list of analysed jobs with their key requirements, "
    "matched and missing skills. Count how often each requirement appears, merge synonyms (e.g. 'ITIL' and "
    "'gestión de incidencias ITIL'). Be strictly honest: never suggest claiming experience that is not in the "
    "fact base; if the fact base is silent, it is a question, not a fact. Lines marked УТОЧНИТЬ / TO CHECK / "
    "TODO / '?' are NOT verified facts: treat them as unknown (a question), never as experience. Every item in "
    "'hidden' needs a verbatim quote from a verified line as evidence; no quote, no item. Don't add details "
    "(tools, channels, numbers) that the quote doesn't contain. Ignore requirements that are just the "
    "job title. Languages: count English/Basque requirements as requirements too. Be concrete and brief.")


def collect(days: int) -> list[dict]:
    with db.connect() as con:
        rows = con.execute(
            "SELECT title, company, score, analysis FROM jobs WHERE fetched_at > datetime('now', ?) "
            "AND score IS NOT NULL AND score >= ? AND analysis IS NOT NULL ORDER BY score DESC LIMIT ?",
            (f"-{days} day", MIN_SCORE, MAX_JOBS)).fetchall()
    jobs = []
    for r in rows:
        try:
            a = json.loads(r["analysis"])
        except (TypeError, json.JSONDecodeError):
            continue
        if not a.get("key_requirements"):
            continue
        jobs.append({"title": r["title"], "company": r["company"], "score": r["score"],
                     "requirements": a.get("key_requirements", []), "matched": a.get("matched_skills", []),
                     "missing": a.get("missing_skills", []), "languages": a.get("language_requirements", "")})
    return jobs


def review(days: int = 7) -> tuple[CVReview | None, int]:
    jobs = collect(days)
    if len(jobs) < MIN_JOBS:
        return None, len(jobs)
    settings = load_settings()
    resume, _ = db.load_resume()
    base = facts.source_text(resume or "")[:12000]
    user = (f"## Candidate's fact base\n{base}\n\n"
            f"## Jobs found in the last {days} days ({len(jobs)})\n"
            + "\n".join(json.dumps(j, ensure_ascii=False) for j in jobs))
    backend = settings.get("backend_resume_analyst", "claude")
    r = ask_json(settings, backend, SYSTEM, user, CVReview)
    r.hidden = [h for h in r.hidden if _verified(h.evidence, base)]
    return r, len(jobs)


_UNVERIFIED = re.compile(r"УТОЧНИТЬ|TO CHECK|TODO|\?\s*$", re.I)


def _norm(s: str) -> str:
    return " ".join(re.sub(r"[^\w]+", " ", s.lower()).split())


def _verified(quote: str, base: str) -> bool:
    """The quote really is in the fact base, and not on a line marked as still to be checked."""
    q = _norm(quote)
    if len(q) < 8:
        return False
    for line in base.splitlines():
        if q in _norm(line):
            return not _UNVERIFIED.search(line)
    return False


def to_text(r: CVReview, n: int, days: int) -> str:
    e = lambda s: html.escape(str(s), quote=False)
    out = [tr("🧭 <b>Resume vs. the market</b> ({0} jobs, last {1} days)", n, days), "", e(r.summary)]
    if r.top:
        out += ["", tr("<b>Asked most often:</b>")] + [f"• {e(t.requirement)} — {t.jobs}" for t in r.top]
    if r.hidden:
        out += ["", tr("<b>You have it, but the resume hides it:</b>")] + [
            f"• {e(h.requirement)} ({h.jobs}): {e(h.advice)}" for h in r.hidden]
    learn = [g for g in r.gaps if g.kind == "learn"]
    if learn:
        out += ["", tr("<b>Worth closing:</b>")] + [f"• {e(g.requirement)} ({g.jobs}): {e(g.advice)}" for g in learn]
    if r.questions:
        out += ["", tr("I've added {0} question(s) below: if you do have it, answer and the resume will show it.",
                       len(r.questions))]
    return "\n".join(out)


def run(days: int = 7) -> str:
    """Review + questions into the fact base. Returns the message text."""
    r, n = review(days)
    if r is None:
        return tr("🧭 Not enough analysed jobs for a resume check this week ({0}).", n)
    facts.add_questions(r.questions, context=tr("resume check against the market"))
    return to_text(r, n, days)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=7)
    a = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    r, n = review(a.days)
    print(to_text(r, n, a.days) if r else f"not enough jobs: {n}")
    if r:
        print("\nquestions:", r.questions)
        print("evidence:", [(h.requirement, h.evidence) for h in r.hidden])


if __name__ == "__main__":
    main()
