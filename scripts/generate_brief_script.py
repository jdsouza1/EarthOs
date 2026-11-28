#!/usr/bin/env python3
"""Writes the script for the monthly Brief video: video/brief-data.json.

Standard library only. Every number and every sentence comes from files that are already checked:
  data/briefs/YYYY-MM.json   the saved Brief for the month (scores, movers, gains)
  data/policy_impact.csv     dated, sourced milestones (block = timeline)
No model writes any of the words: the narration is fixed templates filled with those values.

  python scripts/generate_brief_script.py [YYYY-MM] [--today YYYY-MM-DD]

The month defaults to the newest saved Brief. --today caps which milestones count as having happened
(default: today, UTC). Run scripts/generate_brief_audio.py afterwards to add the voice.
"""
from __future__ import annotations

import csv
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BRIEFS = ROOT / "data" / "briefs"
OUT = ROOT / "video" / "brief-data.json"
MANIFEST_VERSION = 1

TIER_ORDER = ["existential", "systemic", "tech", "flourishing"]
KIND = {"measured": "Measured", "modelled": "Modelled", "expert": "Expert judgement"}
MONTHS = {
    "Jan": "January", "Feb": "February", "Mar": "March", "Apr": "April", "Jun": "June", "Jul": "July",
    "Aug": "August", "Sep": "September", "Oct": "October", "Nov": "November", "Dec": "December",
}
# Timing when there is no voice track: a calm reading pace, plus a breath at the end of each scene.
WORDS_PER_SEC = 2.3
SCENE_PAD_SEC = 0.5
MIN_SCENE_SEC = 4.0
CAPTION_WORDS = 9


def month_label(key: str) -> str:
    return datetime.strptime(key + "-01", "%Y-%m-%d").strftime("%B %Y")


def site_url() -> str:
    m = re.search(r"SITE_URL\s*=\s*'([^']+)'", (ROOT / "lib" / "site.ts").read_text(encoding="utf-8"))
    if not m:
        sys.exit("lib/site.ts: SITE_URL not found")
    return m.group(1)


def theme() -> dict[str, str]:
    """The dark colour tokens from lib/tokens.ts, so the video uses the site's own palette."""
    text = (ROOT / "lib" / "tokens.ts").read_text(encoding="utf-8")
    m = re.search(r"export const dark[^=]*=\s*\{(.*?)\n\}", text, re.S)
    if not m:
        sys.exit("lib/tokens.ts: the dark palette was not found")
    colours = {k: v for k, v in re.findall(r"^\s*'?([\w-]+)'?:\s*'(#[0-9a-fA-F]{3,8})'", m.group(1), re.M)}
    for needed in ("canvas", "surface", "line", "ink", "muted", "subtle", "accent", "good", "warning-text", "tier-existential"):
        if needed not in colours:
            sys.exit(f"lib/tokens.ts: dark palette has no '{needed}'")
    return colours


def load_brief(key: str) -> dict:
    path = BRIEFS / f"{key}.json"
    if not path.exists():
        sys.exit(f"No saved Brief for {key}: {path.relative_to(ROOT)} is missing. Run scripts/snapshot-brief.ts first.")
    brief = json.loads(path.read_text(encoding="utf-8"))
    if brief.get("key") != key or not brief.get("tiers"):
        sys.exit(f"{path.relative_to(ROOT)}: not a Brief for {key}")
    return brief


def issue_keys() -> list[str]:
    return sorted(p.stem for p in BRIEFS.glob("*.json") if re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", p.stem))


def signed(n: int) -> str:
    return f"+{n}" if n > 0 else f"−{abs(n)}" if n < 0 else "0"


def say(text: str) -> str:
    """The same words, written so a voice reads them correctly. Numbers are left exactly as they are."""
    t = text
    t = t.replace("&", "and").replace("–", " to ").replace("−", "minus ")
    t = t.replace("°C", " degrees Celsius").replace("US$", "US dollars ")
    t = re.sub(r"(\d)%", r"\1 percent", t).replace("%", "percent")
    t = re.sub(r"\bppm\b", "parts per million", t)
    t = re.sub(r"\bppb\b", "parts per billion", t)
    t = re.sub(r"(\d)B\b", r"\1 billion", t)
    t = re.sub(r"(\d)M\b", r"\1 million", t)
    for short, full in MONTHS.items():
        t = re.sub(rf"\b{short}\b(?=\s+\d{{4}})", full, t)
    t = re.sub(r"\s*\(([^)]*)\)", r", \1", t)
    return re.sub(r"\s+", " ", t).strip()


# What is shown under a headline figure when it could be misread. Keyed by indicator id.
VALUE_NOTES = {
    "temp_anomaly_c_global": "vs 1951\u20131980 average \u00b7 single month",
}
THE = ("UN ", "United Nations", "World Bank", "Convention", "Federation", "Bulletin", "Center", "Uppsala", "International", "National", "Global ")


def short_source(name: str) -> str:
    """A source's name short enough to say aloud: the publisher, not the dataset title. The full name stays on screen."""
    n = re.split(r" via |,|:| \(", name)[0].strip()
    n = re.sub(r"\s+(statement|press release|briefing)$", "", n)
    for org in ("NASA", "NOAA"):
        if n.startswith(org + " "):
            n = org
    return f"the {n}" if n.startswith(THE) else n


def spoken_credit(kind: str, source: str, indicator: bool) -> str:
    """One short spoken line that keeps the evidence label and names the publisher."""
    who = say(short_source(source))
    if kind == "Measured":
        return f"Measured by {who}." if indicator else f"Reported by {who}."
    if kind == "Modelled":
        return f"A modelled estimate, from {who}."
    return f"Expert judgement, from {who}."


def say_unit(unit: str) -> str:
    u = unit.split(" (")[0]
    if u.startswith("index"):
        return "on its index"
    return say(u)


def say_change(change: str) -> str:
    c = change.strip()
    if c.startswith("+"):
        return f"up {c[1:]}"
    if c[:1] in "-−":
        return f"down {c[1:]}"
    return f"unchanged at {c}"


def captions(narration: str) -> list[str]:
    """Narration cut into short lines for the burned-in subtitles: whole sentences where they fit."""
    pieces: list[str] = []
    for sentence in re.split(r"(?<=[.!?])\s+", narration):
        words = sentence.split()
        while words:
            take = CAPTION_WORDS if len(words) > CAPTION_WORDS + 3 else len(words)
            pieces.append(" ".join(words[:take]))
            words = words[take:]
    out: list[str] = []
    for p in pieces:
        if out and len(out[-1].split()) + len(p.split()) <= CAPTION_WORDS and len(out[-1].split()) <= 3:
            out[-1] = f"{out[-1]} {p}"
        else:
            out.append(p)
    return out


def estimate(narration: str) -> float:
    return round(max(MIN_SCENE_SEC, len(narration.split()) / WORDS_PER_SEC + SCENE_PAD_SEC), 2)


def lay_out(scenes: list[dict]) -> float:
    """Sets each scene's length and start. A scene with a voice track is as long as its audio plus a pause."""
    t = 0.0
    for s in scenes:
        s["durationSec"] = round(s["audioSec"] + SCENE_PAD_SEC, 2) if s.get("audioSec") else s["estimateSec"]
        s["startSec"] = round(t, 2)
        t += s["durationSec"]
    return round(t, 2)


def stories(key: str) -> dict | None:
    """The month's written stories (data/brief_stories/YYYY-MM.json), if the editor has written them.

    The site's loader checks this file in full when the site builds; here only what the video uses is read."""
    path = ROOT / "data" / "brief_stories" / f"{key}.json"
    if not path.exists():
        return None
    d = json.loads(path.read_text(encoding="utf-8"))
    top = (d.get("top_stories") or [None])[0]
    if not top:
        return None
    for field in ("headline", "what_happened", "how_it_hits_home", "confidence", "source_name", "home_confidence", "home_source_name"):
        if not top.get(field):
            sys.exit(f"{path.relative_to(ROOT)}: the first story has no {field}")
    sources = [{"kind": KIND[top["confidence"]], "name": top["source_name"]}] + [{"kind": KIND[a["confidence"]], "name": a["source_name"]} for a in top.get("also", [])]
    return {
        "hook": d.get("video_hook") or None,
        "story": {
            "areas": top.get("areas", []),
            "headline": top["headline"],
            "whatHappened": top["what_happened"],
            "sources": sources,
            "hitsHome": top["how_it_hits_home"],
            "homeSource": {"kind": KIND[top["home_confidence"]], "name": top["home_source_name"]},
        },
    }


def milestone(key: str, today: str) -> dict | None:
    """The most recent dated milestone of the month that has already happened, as on /report."""
    rows = []
    with open(ROOT / "data" / "policy_impact.csv", newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            d = r.get("date_iso", "")
            if r.get("block") == "timeline" and d.startswith(key) and d <= today:
                rows.append(r)
    if not rows:
        return None
    r = sorted(rows, key=lambda x: (x["date_iso"], x["topic"], x["order"]))[-1]
    if r["confidence"] not in KIND or not r["source_name"]:
        sys.exit(f"data/policy_impact.csv: milestone '{r['label']}' needs a confidence label and a source")
    return {"type": "milestone", "dateLabel": r["label"], "text": r["text"], "kind": KIND[r["confidence"]], "sourceName": r["source_name"], "sourceUrl": r["source_url"]}


def build(key: str, today: str) -> dict:
    brief = load_brief(key)
    earlier = [k for k in issue_keys() if k < key]
    prev = load_brief(earlier[-1]) if earlier else None
    label = brief.get("issueLabel") or month_label(key)
    url = site_url()

    # Scoreboard, in the site's fixed area order.
    before = {t["id"]: t["score"] for t in prev["tiers"]} if prev else {}
    prev_month = month_label(prev["key"]).split()[0] if prev else ""
    tiers = sorted(brief["tiers"], key=lambda t: TIER_ORDER.index(t["id"]) if t["id"] in TIER_ORDER else 99)
    board = []
    for t in tiers:
        delta = None
        if t["id"] in before:
            delta = {"value": t["score"] - before[t["id"]], "text": signed(t["score"] - before[t["id"]]), "since": prev_month, "span": "1M"}
        elif t.get("yearAgo"):
            delta = {"value": t["score"] - t["yearAgo"]["score"], "text": signed(t["score"] - t["yearAgo"]["score"]), "since": str(t["yearAgo"]["year"]), "span": "1Y"}
        board.append({"id": t["id"], "name": t["name"], "score": t["score"], "status": t["status"], "delta": delta})

    scores_line = " ".join(f"{say(t['name'])}, {t['score']}." for t in tiers)
    shift = ""  # a first issue has no earlier month to compare with; the cards show the change on a year instead
    if prev:
        moved = [t for t in tiers if t["id"] in before and t["score"] != before[t["id"]]]
        if moved:
            parts = [f"{say(t['name'])} {'up' if t['score'] > before[t['id']] else 'down'} {abs(t['score'] - before[t['id']])}" for t in moved]
            shift = f" Since {prev_month}: {', '.join(parts)}." + (" The rest unchanged." if len(moved) < len(tiers) else "")
        else:
            shift = f" No change since {prev_month}."

    scenes = [
        {"id": "intro", "narration": f"EarthOS Brief, {label}. Humanity's vital signs."},
        {"id": "scoreboard", "narration": f"Four area scores, out of 100. Higher is better. {scores_line}{shift}"},
    ]

    # Story mode: when the editor has written the month's stories, the video leads with them. It opens on the
    # editor's own line (marked as an Editor's Note on screen), shows the scores, then tells the top story and why it
    # matters at home. Without stories it keeps the numbers format: scores, biggest mover, one milestone.
    told = stories(key)
    mover = None if told else (brief.get("movers") or [None])[0]
    context = None
    if told:
        if told["hook"]:
            scenes.insert(1, {"id": "hook", "narration": told["hook"]})
        st = told["story"]
        scenes.append({
            "id": "story",
            "narration": (
                f"Top story. {say(st['headline'])}. {spoken_credit(st['sources'][0]['kind'], st['sources'][0]['name'], False)} "
                f"Why it matters at home: {say(st['hitsHome'])}"
            ),
        })
        scenes.append({"id": "close", "narration": "Every number sourced. Read the full Brief at EarthOS."})
    else:
        mover = (brief.get("movers") or [None])[0]
        if mover:
            change = f", {say_change(mover['change1yText'])} on a year earlier" if mover.get("change1yText") else ""
            scenes.append({
                "id": "mover",
                "narration": (
                    f"Biggest shift in a year: {say(mover['name'])}. "
                    f"{say(mover['valueText'])} {say_unit(mover['unit'])} in {say(mover['period'])}{change}. "
                    f"{spoken_credit('Measured', mover['sourceName'], True)}"
                ),
            })

        context = milestone(key, today)
        if context:
            scenes.append({"id": "context", "narration": f"Also this month. {say(context['text'])} {spoken_credit(context['kind'], context['sourceName'], False)}"})
        elif brief.get("gains"):
            g = brief["gains"][0]
            context = {"type": "gain", "dateLabel": "Over 10 years", "text": f"{g['name']}: {g['latestText']}, {g['changeText']}.", "kind": "Measured", "sourceName": g["sourceName"], "sourceUrl": g["sourceUrl"]}
            scenes.append({"id": "context", "narration": f"One long-run gain. {say(context['text'])} {spoken_credit('Measured', g['sourceName'], True)}"})

        scenes.append({"id": "close", "narration": "Every number sourced. Full brief at EarthOS."})

    for s in scenes:
        s["captions"] = captions(s["narration"])
        s["estimateSec"] = estimate(s["narration"])
        s["audioSec"] = None
    total = lay_out(scenes)

    return {
        "version": MANIFEST_VERSION,
        "month": key,
        "label": label,
        "title": f"EarthOS Brief, {label}",
        "asOf": f"Figures as of {label}",
        "issued": brief.get("issued", ""),
        "indicatorCount": brief.get("indicatorCount", 0),
        "theme": theme(),
        "siteUrl": url,
        "reportUrl": f"{url.replace('https://', '')}/report",
        "audio": None,
        "totalSec": total,
        "scenes": scenes,
        "scoreboard": board,
        "mover": {k: mover[k] for k in ("name", "tierId", "valueText", "unit", "period", "change1yText", "scoreChange", "spark", "sourceName")} | {"kind": "Measured", "note": VALUE_NOTES.get(mover.get("id", ""))} if mover else None,
        "context": context,
        "hook": {"label": "Editor's Note", "text": told["hook"]} if told and told["hook"] else None,
        "story": told["story"] if told else None,
        "transcript": " ".join(s["narration"] for s in scenes),
    }


def main() -> None:
    args = sys.argv[1:]
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    if "--today" in args:
        i = args.index("--today")
        today = args[i + 1]
        del args[i : i + 2]
    keys = issue_keys()
    key = args[0] if args else (keys[-1] if keys else "")
    if not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", key):
        sys.exit(f"Month must be YYYY-MM, got '{key}'")
    data = build(key, today)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {OUT.relative_to(ROOT)}: {len(data['scenes'])} scenes, about {data['totalSec']} seconds without a voice track.")
    for s in data["scenes"]:
        print(f"  [{s['id']}] {s['narration']}")


if __name__ == "__main__":
    main()
