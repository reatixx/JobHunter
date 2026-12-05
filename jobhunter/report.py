"""Application tracking report: what was sent, who answered, which channels and job types work.

CLI (run with the project's .venv python):
  python -m jobhunter.report                       — print the report
  python -m jobhunter.report --days 30             — report for another period
  python -m jobhunter.report stats                 — full analytics: answered, invited, rejected, ignored
  python -m jobhunter.report event <name> <kind> [--at YYYY-MM-DD] [--note …]
        kind: applied | viewed | reply | interview | offer | rejected
        name: part of the company or job title (must match exactly one sent application)
  python -m jobhunter.report add <company> <title> --channel <where> --at YYYY-MM-DD [--url …]
"""
from __future__ import annotations

import argparse
import html
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timedelta

from . import db
from .i18n import tr

SILENCE_DAYS = 14   # no news for this long after sending = silence
FOLLOW_UP_DAYS = 10  # waiting this long with no news: a polite reminder may help

# job type by words in the title (first match wins)
TRACKS = [
    ("support", r"soporte|support|helpdesk|help desk|service desk|cau\b|noc\b|n1\b|n2\b|l1\b|l2\b|inform[aá]tic|workplace|sistemas|itsm|account manager"),
    ("ai", r"\bia\b|\bai\b|agentic|agentica|machine learning"),
    ("dev", r"desarroll|programad|developer|frontend|front-end|web|java|python"),
]
TRACK_NAMES = {"support": "Support / helpdesk", "ai": "AI", "dev": "Development", "other": "Other"}


def track_of(title: str) -> str:
    t = (title or "").lower()
    for name, rx in TRACKS:
        if re.search(rx, t):
            return name
    return "other"


def channel_of(job: dict) -> str:
    return (job.get("channel") or job.get("source") or "?").strip().lower()


def _date(s: str | None) -> datetime | None:
    try:
        return datetime.fromisoformat(s[:19]) if s else None
    except ValueError:
        return None


def outcome(job: dict) -> str:
    """Furthest point reached: interview > rejected > viewed (incl. reply) > waiting / silence."""
    ev = job["events"]
    if "interview" in ev or "offer" in ev:
        return "interview"
    if "rejected" in ev:
        return "rejected"
    if "viewed" in ev or "reply" in ev:
        return "viewed"
    sent = _date(job["applied_at"])
    return "silence" if sent and (datetime.now() - sent).days >= SILENCE_DAYS else "waiting"


def company(job: dict) -> str:
    """Short company name: «DIBAL | Soluciones de Pesaje…» → «DIBAL»."""
    return html.escape((job.get("company") or "?").split("|")[0].strip()[:40])


def _rate(group: list[dict]) -> str:
    n = len(group)
    answered = sum(outcome(j) in ("viewed", "rejected", "interview") for j in group)
    return tr("{0} sent, {1} reacted ({2}%)", n, answered, round(100 * answered / n) if n else 0)


def build(days: int = 7) -> str:
    """Report as Telegram HTML."""
    e = html.escape
    apps = db.applications()
    if not apps:
        return tr("No sent applications yet.")
    now = datetime.now()
    since = now - timedelta(days=days)
    recent = [j for j in apps if (_date(j["applied_at"]) or now) >= since]
    events_recent = [(j, k, at) for j in apps for k, at in j["events"].items()
                     if k != "applied" and (_date(at) or since) >= since]
    out = Counter(outcome(j) for j in apps)

    lines = [tr("📊 <b>Applications: last {0} days</b>", days), ""]
    lines.append(tr("Sent: <b>{0}</b>", len(recent))
                 + (" — " + ", ".join(company(j) for j in recent) if recent else ""))
    if events_recent:
        icons = {"viewed": "👀", "reply": "✉️", "interview": "🗣", "offer": "🎉", "rejected": "❌"}
        lines.append(tr("News:"))
        for j, k, at in sorted(events_recent, key=lambda x: _date(x[2]) or now):
            lines.append(f"  {icons.get(k, '•')} {company(j)} — {e(j['title'][:60])}")
    else:
        lines.append(tr("No news from companies this period."))

    lines += ["", tr("<b>All time</b>: {0} applications", len(apps)),
              tr("  🗣 interview: {0}\n  👀 viewed / replied: {1}\n  ❌ rejected: {2}\n  ⏳ waiting (< {5} days): {3}\n  🔇 silence ({5}+ days): {4}",
                 out["interview"], out["viewed"], out["rejected"], out["waiting"], out["silence"], SILENCE_DAYS)]

    by_channel, by_track = defaultdict(list), defaultdict(list)
    for j in apps:
        by_channel[channel_of(j)].append(j)
        by_track[track_of(j["title"])].append(j)
    lines += ["", tr("<b>Where companies react</b>")]
    for ch, group in sorted(by_channel.items(), key=lambda x: -len(x[1])):
        lines.append(f"  {e(ch)}: {_rate(group)}")
    lines += ["", tr("<b>By job type</b>")]
    for t, group in sorted(by_track.items(), key=lambda x: -len(x[1])):
        lines.append(f"  {tr(TRACK_NAMES[t])}: {_rate(group)}")

    follow = [j for j in apps if outcome(j) in ("waiting", "silence")
              and FOLLOW_UP_DAYS <= (now - (_date(j["applied_at"]) or now)).days < 30]
    if follow:
        lines += ["", tr("<b>No answer for {0}+ days</b> (a short reminder may help):", FOLLOW_UP_DAYS)]
        lines += [f"  • {company(j)} — {e(j['title'][:60])}" for j in follow]
    if len(apps) < 30:
        lines += ["", tr("<i>Still few applications: the percentages will mean something after ~30.</i>")]
    return "\n".join(lines)


def detailed(job: dict) -> str:
    """Finer outcome for the analytics: offer > interview > rejected > reply > viewed > silence / waiting."""
    ev = job["events"]
    for kind in ("offer", "interview", "rejected", "reply", "viewed"):
        if kind in ev:
            return kind
    return outcome(job)  # silence or waiting


def _days(a: str | None, b: str | None) -> int | None:
    da, db_ = _date(a), _date(b)
    return (db_ - da).days if da and db_ else None


def _pct(n: int, total: int) -> str:
    return f"{round(100 * n / total)}%" if total else "0%"


def build_stats() -> str:
    """Full funnel of sent applications as Telegram HTML: answered, invited, rejected, ignored, speed, channels."""
    e = html.escape
    apps = db.applications()
    if not apps:
        return tr("No sent applications yet.")
    now = datetime.now()
    n = len(apps)
    res = Counter(detailed(j) for j in apps)
    reacted = sum(res[k] for k in ("offer", "interview", "rejected", "reply", "viewed"))
    no_answer = res["silence"] + res["waiting"]
    first = min((_date(j["applied_at"]) for j in apps if _date(j["applied_at"])), default=now)
    last7 = sum((now - (_date(j["applied_at"]) or now)).days < 7 for j in apps)
    last30 = sum((now - (_date(j["applied_at"]) or now)).days < 30 for j in apps)

    lines = [tr("📈 <b>Applications analytics</b> (since {0})", first.strftime("%d.%m.%Y")), "",
             tr("📨 Sent: <b>{0}</b> (last 7 days: {1}, last 30 days: {2})", n, last7, last30), "",
             tr("💬 Companies reacted: <b>{0}</b> ({1})", reacted, _pct(reacted, n)),
             tr("  🎉 offer: {0}", res["offer"]),
             tr("  🗣 invited to an interview: {0}", res["interview"]),
             tr("  ✉️ replied / viewed or downloaded the CV: {0}", res["reply"] + res["viewed"]),
             tr("  ❌ rejected: {0}", res["rejected"]),
             tr("🤐 No answer: <b>{0}</b> ({1})", no_answer, _pct(no_answer, n)),
             tr("  🔇 ignored ({0}+ days of silence): {1}", SILENCE_DAYS, res["silence"]),
             tr("  ⏳ still waiting (less than {0} days): {1}", SILENCE_DAYS, res["waiting"])]

    # how fast companies answer
    speed = defaultdict(list)
    for j in apps:
        for kind in ("rejected", "viewed", "reply", "interview"):
            d = _days(j["applied_at"], j["events"].get(kind))
            if d is not None and d >= 0:
                speed["positive" if kind != "rejected" else "rejected"].append(d)
    if speed:
        lines += ["", tr("<b>How fast they answer</b>")]
        for key, label in (("rejected", tr("rejection")), ("positive", tr("view / reply / invitation"))):
            if speed[key]:
                v = speed[key]
                lines.append(tr("  {0}: on average after {1} days (from {2} to {3})",
                                label, round(sum(v) / len(v), 1), min(v), max(v)))

    # channels with the full split
    by_channel = defaultdict(list)
    for j in apps:
        by_channel[channel_of(j)].append(j)
    lines += ["", tr("<b>By channel</b> (sent → reacted / rejected / ignored)")]
    for ch, group in sorted(by_channel.items(), key=lambda x: -len(x[1])):
        c = Counter(detailed(j) for j in group)
        react = len(group) - c["silence"] - c["waiting"]
        lines.append(f"  {e(ch)}: {len(group)} → {react} ({_pct(react, len(group))}) / {c['rejected']} / {c['silence']}")

    # weeks
    weeks = defaultdict(list)
    for j in apps:
        d = _date(j["applied_at"])
        if d:
            weeks[(d - timedelta(days=d.weekday())).date()].append(j)
    lines += ["", tr("<b>By week</b> (sent → reacted)")]
    for wk in sorted(weeks):
        group = weeks[wk]
        react = sum(detailed(j) not in ("silence", "waiting") for j in group)
        lines.append(f"  {wk.strftime('%d.%m')}: {len(group)} → {react}")

    # who is where
    icons = {"offer": "🎉", "interview": "🗣", "reply": "✉️", "viewed": "👀", "rejected": "❌",
             "silence": "🔇", "waiting": "⏳"}
    lines += ["", tr("<b>Every application</b>")]
    for kind in ("offer", "interview", "reply", "viewed", "rejected", "silence", "waiting"):
        for j in (j for j in apps if detailed(j) == kind):
            ago = (now - (_date(j["applied_at"]) or now)).days
            lines.append(tr("  {0} {1} — {2} ({3} days ago)", icons[kind], company(j), e(j["title"][:50]), ago))
    if n < 30:
        lines += ["", tr("<i>Still few applications: the percentages will mean something after ~30.</i>")]
    return "\n".join(lines)


def _plain(text: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", text))


def main(argv: list[str] | None = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    p = argparse.ArgumentParser(prog="python -m jobhunter.report")
    p.add_argument("--days", type=int, default=7)
    sub = p.add_subparsers(dest="cmd")
    pe = sub.add_parser("event")
    pe.add_argument("name")
    pe.add_argument("kind", choices=db.EVENT_KINDS)
    pe.add_argument("--at")
    pe.add_argument("--note", default="")
    pa = sub.add_parser("add")
    pa.add_argument("company")
    pa.add_argument("title")
    pa.add_argument("--channel", required=True)
    pa.add_argument("--at", required=True)
    pa.add_argument("--url", default="")
    pa.add_argument("--location", default="")
    sub.add_parser("stats")
    a = p.parse_args(argv)

    if a.cmd == "event":
        found = db.find_applications(a.name)
        if len(found) != 1:
            print(f"'{a.name}': {len(found)} matches", *[f"  {r['id']} | {r['company']} | {r['title']}" for r in found], sep="\n")
            return 1
        ok = db.add_event(found[0]["id"], a.kind, a.at, a.note)
        print(("added" if ok else "already recorded"), a.kind, "→", found[0]["company"], "|", found[0]["title"])
    elif a.cmd == "add":
        print("added", db.add_application(a.company, a.title, a.channel, a.at, a.url, a.location))
    elif a.cmd == "stats":
        print(_plain(build_stats()))
    else:
        print(_plain(build(a.days)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
