#!/usr/bin/env python3
"""
Monthly spot check: a second AI reads the sources.

Picks ten of the live indicators at random, downloads each one's source file, and asks Google Gemini
whether the figure EarthOS shows for the latest period is the figure in that file. The result is
appended to data/spot_checks.csv (one row per figure) and shown on the Methodology page.

This checks that the site shows what the source file says. It does not check the source itself, and
it covers the live indicators only, not the hand-researched tables.

Environment:
  GEMINI_API_KEY      required
  GEMINI_CHECK_MODEL  optional; by default the script asks the API which models exist and takes
                      the newest general "flash" text model
  SPOT_CHECK_COUNT    optional, default 10
  SPOT_CHECK_SEED     optional, to repeat a run

Exit status is 0 when the run completed, whatever the verdicts; a mismatch is a finding to review,
not a crash. It is non-zero only when the check itself could not run.
"""
from __future__ import annotations

import csv
import datetime as dt
import json
import os
import random
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDICATORS = ROOT / "data" / "indicators.csv"
OUT = ROOT / "data" / "spot_checks.csv"
FIELDS = ["checked_at", "indicator_id", "name", "period", "site_value", "unit", "verdict", "source_value", "note", "source_url", "model"]
VERDICTS = {"match", "mismatch", "unclear"}
API = "https://generativelanguage.googleapis.com/v1beta"
KEEP_RUNS = 36
EXCERPT_CHARS = 9000


def http(url: str, key: str | None = None, body: dict | None = None, timeout: int = 90) -> str:
    headers = {"User-Agent": "EarthOS-spot-check/0.1 (data check)"}
    data = None
    if key:
        headers["x-goog-api-key"] = key
    if body is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return res.read().decode("utf-8-sig", errors="replace")


def pick_model(key: str) -> str:
    wanted = os.environ.get("GEMINI_CHECK_MODEL", "").strip()
    if wanted:
        return wanted
    listing = json.loads(http(f"{API}/models?pageSize=200", key))
    names = []
    for m in listing.get("models", []):
        name = m.get("name", "").removeprefix("models/")
        if "generateContent" not in m.get("supportedGenerationMethods", []):
            continue
        # A plain text model: no speech, image, live, embedding or preview-only variants.
        if not re.fullmatch(r"gemini-\d+(\.\d+)?-flash", name):
            continue
        names.append(name)
    if not names:
        sys.exit("No general Gemini flash model is available to this key. Set GEMINI_CHECK_MODEL.")
    version = lambda n: tuple(int(x) for x in re.findall(r"\d+", n))  # noqa: E731
    return max(names, key=version)


def latest_readings() -> list[dict]:
    last: dict[str, dict] = {}
    with INDICATORS.open(newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            if r.get("is_illustrative", "").lower() in ("1", "true", "yes"):
                continue
            if not r["source_url"].startswith("https://"):
                continue
            cur = last.get(r["indicator_id"])
            if cur is None or r["observed_at"] > cur["observed_at"]:
                last[r["indicator_id"]] = r
    return list(last.values())


def excerpt(text: str, observed_at: str) -> str:
    """The top of the file (its column names and notes) plus every line that mentions the year."""
    year = observed_at[:4]
    lines = text.splitlines()
    data_start = next((i for i, ln in enumerate(lines) if ln and not ln.startswith("#")), 0)
    head = lines[max(0, data_start - 12) : data_start + 3]
    hits = [ln for ln in lines[data_start + 3 :] if year in ln]
    world = [ln for ln in hits if "World" in ln or "OWID_WRL" in ln]
    if world:
        hits = world
    body = "\n".join(head + ["..."] + hits)
    return body[:EXCERPT_CHARS]


PROMPT = """You are checking one figure on a public data dashboard against the publisher's own data file.

Dashboard shows:
  Indicator: {name}
  Period: {period}
  Value: {value} {unit}
  Stated source: {source}
  Source file: {url}

Below is an excerpt of that source file: its opening lines, then every line that mentions {year}.
Find the reading for this period and compare it with the dashboard value.

Rules:
- "match": the source shows the same figure for the same period. Rounding to the precision shown is a match.
  An exact unit conversion of the same quantity is also a match (for example per 1,000 shown as a percentage,
  or an index on a 0 to 100 scale shown on a 0 to 1 scale); say which conversion in the note.
- "mismatch": the source shows a different figure for this period.
- "unclear": the excerpt does not let you tell (period missing, several candidate columns, file not readable).
- Do not use outside knowledge. Judge only from the excerpt.

Reply with JSON only: {{"verdict": "match|mismatch|unclear", "source_value": "<the figure you found, as written, or empty>", "note": "<one short sentence>"}}

SOURCE EXCERPT
{excerpt}
"""


def ask(model: str, key: str, prompt: str) -> dict:
    body = {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0, "responseMimeType": "application/json"}}
    last = ""
    for attempt in range(3):
        try:
            res = json.loads(http(f"{API}/models/{model}:generateContent", key, body, timeout=120))
            text = res["candidates"][0]["content"]["parts"][0]["text"]
            out = json.loads(text)
            if out.get("verdict") in VERDICTS:
                return out
            last = f"unexpected reply: {text[:200]}"
        except urllib.error.HTTPError as e:
            last = f"HTTP {e.code}: {e.read().decode(errors='replace')[:200]}"
            if e.code == 429:
                time.sleep(40)
        except (urllib.error.URLError, KeyError, IndexError, ValueError, TimeoutError) as e:
            last = str(e)
        time.sleep(8)
    return {"verdict": "unclear", "source_value": "", "note": f"The checking model gave no usable answer ({last[:120]})"}


def clean(s: object) -> str:
    return re.sub(r"\s+", " ", str(s or "")).strip()[:240]


def main() -> None:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        sys.exit("GEMINI_API_KEY is not set.")
    count = int(os.environ.get("SPOT_CHECK_COUNT", "10"))
    seed = os.environ.get("SPOT_CHECK_SEED", "").strip()
    rng = random.Random(seed) if seed else random.Random()
    readings = latest_readings()
    if len(readings) < count:
        sys.exit(f"Only {len(readings)} indicators with a source link; need {count}.")
    sample = rng.sample(readings, count)
    model = pick_model(key)
    today = dt.date.today().isoformat()
    print(f"Spot check {today}: {count} figures, read by {model}")

    rows = []
    for r in sample:
        period = r["observed_at"][:4] if r["observed_at"].endswith("-01-01") else r["observed_at"][:7]
        try:
            text = http(r["source_url"])
            out = ask(
                model,
                key,
                PROMPT.format(name=r["name"], period=r["observed_at"], value=r["value"], unit=r["unit"], source=r["source"], url=r["source_url"], year=r["observed_at"][:4], excerpt=excerpt(text, r["observed_at"])),
            )
        except Exception as e:  # noqa: BLE001 - a source that cannot be reached is reported, not fatal
            out = {"verdict": "unclear", "source_value": "", "note": f"Source file could not be downloaded ({clean(e)[:100]})"}
        rows.append(
            {
                "checked_at": today,
                "indicator_id": r["indicator_id"],
                "name": r["name"],
                "period": period,
                "site_value": r["value"],
                "unit": r["unit"],
                "verdict": out["verdict"],
                "source_value": clean(out.get("source_value")),
                "note": clean(out.get("note")),
                "source_url": r["source_url"],
                "model": model,
            }
        )
        print(f"  {out['verdict']:8} {r['name']}: site {r['value']} / source {clean(out.get('source_value')) or '?'} :: {clean(out.get('note'))}")
        time.sleep(6)  # stay well inside the free tier's per-minute limit

    old = []
    if OUT.exists():
        with OUT.open(newline="", encoding="utf-8") as f:
            old = [r for r in csv.DictReader(f) if r["checked_at"] != today]
    keep_dates = sorted({r["checked_at"] for r in old})[-(KEEP_RUNS - 1) :]
    old = [r for r in old if r["checked_at"] in keep_dates]
    with OUT.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS, lineterminator="\n")
        w.writeheader()
        w.writerows(old + rows)

    tally = {v: sum(1 for r in rows if r["verdict"] == v) for v in sorted(VERDICTS)}
    print(f"Result: {tally['match']} of {count} matched, {tally['mismatch']} did not, {tally['unclear']} could not be checked.")
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as f:
            f.write(f"### Spot check {today}\n\n{tally['match']} of {count} matched, {tally['mismatch']} did not, {tally['unclear']} could not be checked. Read by `{model}`.\n\n")
            f.write("| Verdict | Indicator | Site | Source | Note |\n|---|---|---|---|---|\n")
            for r in rows:
                f.write(f"| {r['verdict']} | {r['name']} | {r['site_value']} | {r['source_value']} | {r['note']} |\n")


if __name__ == "__main__":
    main()
