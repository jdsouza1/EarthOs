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


def pick_models(key: str) -> list[str]:
    """Models to try, best first. A busy or out-of-quota model is skipped for the next one."""
    wanted = os.environ.get("GEMINI_CHECK_MODEL", "").strip()
    if wanted:
        return [m.strip() for m in wanted.split(",") if m.strip()]
    listing = json.loads(http(f"{API}/models?pageSize=200", key))
    names = []
    for m in listing.get("models", []):
        name = m.get("name", "").removeprefix("models/")
        if "generateContent" not in m.get("supportedGenerationMethods", []):
            continue
        # Plain text models only: no speech, image, live, embedding or preview variants.
        if re.fullmatch(r"gemini-\d+(\.\d+)?-flash(-lite)?", name):
            names.append(name)
    if not names:
        sys.exit("No general Gemini flash model is available to this key. Set GEMINI_CHECK_MODEL.")
    version = lambda n: tuple(int(x) for x in re.findall(r"\d+", n))  # noqa: E731
    full = sorted((n for n in names if not n.endswith("-lite")), key=version, reverse=True)
    lite = sorted((n for n in names if n.endswith("-lite")), key=version, reverse=True)
    # Newest full model first, then the lighter ones (larger free allowance, rarely busy), then older full models.
    return (full[:1] + lite + full[1:])[:6]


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


# How EarthOS derives a figure, where it is not a single cell of the source file. The checker is told, so it can redo the sum.
DERIVED = {
    "near_earth_asteroids_140m_plus_world": "EarthOS counts asteroids of 140 metres and larger: the 'between 140 metres and 1 kilometre' class plus the 'larger than 1 kilometre' class. The 'smaller than 140 metres' class is not included.",
}

PROMPT = """You are checking one figure on a public data dashboard against the publisher's own data file.

Dashboard shows:
  Indicator: {name}
  Period: {period}
  Value: {value} {unit}
  Stated source: {source}
  Source file: {url}
{derived}
Below is an excerpt of that source file: its opening lines, then every line that mentions {year}.
Find the reading for this period and compare it with the dashboard value.

Rules:
- "match": the source shows the same figure for the same period. Rounding to the precision shown is a match.
  An exact unit conversion of the same quantity is also a match (for example per 1,000 shown as a percentage,
  or an index on a 0 to 100 scale shown on a 0 to 1 scale); say which conversion in the note.
  If the indicator is the total of several columns in the file (for example size classes that together make up
  the indicator), add them: an exact total is a match; say which columns in the note.
  If the dashboard figure is the file's figure measured from a different stated baseline (for example a temperature
  anomaly re-based to another reference period), you cannot confirm it from the excerpt: answer "unclear" and say so.
- "mismatch": the source shows a different figure for this period, and no conversion or total above explains it.
- "unclear": the excerpt does not let you tell (period missing, several candidate columns, file not readable).
- Do not use outside knowledge. Judge only from the excerpt.

Reply with JSON only: {{"verdict": "match|mismatch|unclear", "source_value": "<the figure you found, as written, or empty>", "note": "<one short sentence>"}}

SOURCE EXCERPT
{excerpt}
"""


def ask(models: list[str], key: str, prompt: str) -> tuple[dict, str]:
    """Returns the checker's answer and the model that gave it. `failed` marks a checker failure, not a finding."""
    body = {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0, "responseMimeType": "application/json"}}
    last = ""
    for model in models:
        for attempt in range(2):
            try:
                res = json.loads(http(f"{API}/models/{model}:generateContent", key, body, timeout=120))
                text = res["candidates"][0]["content"]["parts"][0]["text"]
                out = json.loads(text)
                if out.get("verdict") in VERDICTS:
                    return out, model
                last = f"{model}: unexpected reply: {text[:160]}"
            except urllib.error.HTTPError as e:
                last = f"{model}: HTTP {e.code}: {e.read().decode(errors='replace')[:160]}"
                if e.code in (404, 429, 503):
                    break  # not available, out of allowance or busy: try the next model
            except (urllib.error.URLError, KeyError, IndexError, ValueError, TimeoutError) as e:
                last = f"{model}: {e}"
            time.sleep(5)
    return {"verdict": "unclear", "source_value": "", "note": "The checking model was not available.", "failed": True, "why": last}, models[0]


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
    models = pick_models(key)
    today = dt.date.today().isoformat()
    print(f"Spot check {today}: {count} figures. Models to try, in order: {', '.join(models)}")
    failures = 0

    rows = []
    for r in sample:
        period = r["observed_at"][:4] if r["observed_at"].endswith("-01-01") else r["observed_at"][:7]
        try:
            text = http(r["source_url"])
            out, model = ask(
                models,
                key,
                PROMPT.format(derived=(f"  How the dashboard derives it: {DERIVED[r['indicator_id']]}\n" if r["indicator_id"] in DERIVED else ""), name=r["name"], period=r["observed_at"], value=r["value"], unit=r["unit"], source=r["source"], url=r["source_url"], year=r["observed_at"][:4], excerpt=excerpt(text, r["observed_at"])),
            )
        except Exception as e:  # noqa: BLE001 - a source that cannot be reached is reported, not fatal
            out, model = {"verdict": "unclear", "source_value": "", "note": f"Source file could not be downloaded ({clean(e)[:100]})"}, models[0]
        if out.get("failed"):
            failures += 1
            print(f"  checker failed for {r['name']}: {out.get('why')}")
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

    if failures > count // 2:
        sys.exit(f"The checking model failed on {failures} of {count} figures, so this run says nothing about the data. Nothing was saved.")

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
            f.write(f"### Spot check {today}\n\n{tally['match']} of {count} matched, {tally['mismatch']} did not, {tally['unclear']} could not be checked. Read by Gemini.\n\n")
            f.write("| Verdict | Indicator | Site | Source | Note |\n|---|---|---|---|---|\n")
            for r in rows:
                f.write(f"| {r['verdict']} | {r['name']} | {r['site_value']} | {r['source_value']} | {r['note']} |\n")


if __name__ == "__main__":
    main()
