#!/usr/bin/env python3
"""Writes the data for the "Why EarthOS" film: video/why-data.json.

Standard library only. The words come from data/why_film.json, the script the editor approved, and are read
exactly as written. The figures on screen come from checked files: the four area scores from the newest saved
Brief (data/briefs/), and the three "we have done this before" cards from data/solved.csv.

  python scripts/generate_why_script.py

Run scripts/generate_brief_audio.py video/why-data.json why-audio.wav afterwards to add the voice.
"""
from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate_brief_script import KIND, ROOT, TIER_ORDER, captions, estimate, issue_keys, lay_out, load_brief, site_url, theme  # noqa: E402

SRC = ROOT / "data" / "why_film.json"
OUT = ROOT / "video" / "why-data.json"
END_SEC = 6.0


def main() -> None:
    film = json.loads(SRC.read_text(encoding="utf-8"))
    keys = issue_keys()
    if not keys:
        sys.exit("No saved Brief in data/briefs: the film shows the current scores from it.")
    brief = load_brief(keys[-1])

    scores = {t["id"]: t for t in brief["tiers"]}
    areas = []
    for tid in TIER_ORDER:
        if tid not in scores or tid not in film["questions"]:
            sys.exit(f"data/why_film.json: no question or no score for area '{tid}'")
        areas.append({"id": tid, "name": scores[tid]["name"], "question": film["questions"][tid], "score": scores[tid]["score"]})

    solved = {r["id"]: r for r in csv.DictReader(open(ROOT / "data" / "solved.csv", newline="", encoding="utf-8"))}
    proof = []
    for pid in film["proof"]:
        r = solved.get(pid)
        if not r or r["confidence"] not in KIND or not r["source_name"]:
            sys.exit(f"data/solved.csv: '{pid}' is missing, or has no label or source")
        proof.append({"id": pid, "title": r["problem"], "headline": r["headline"], "kind": KIND[r["confidence"]], "sourceName": r["source_name"]})

    sp = film["species"]
    if sp["kind"] not in KIND or not sp["source_name"]:
        sys.exit("data/why_film.json: the species fact needs a label and a source")

    scenes = []
    for s in film["scenes"]:
        text = s["narration"].strip()
        breaks = []
        for b in s.get("voice_breaks", []):
            at = text.find(b["before"])
            if at <= 0:
                sys.exit(f"data/why_film.json scene {s['id']}: voice break \"{b['before']}\" is not in the narration")
            breaks.append({"at": at, "gapSec": float(b.get("gap_sec", 0))})
        scenes.append({
            "id": s["id"],
            "narration": text,
            "captions": captions(text) if text else [],
            "estimateSec": round((estimate(text) if text else END_SEC) + sum(b["gapSec"] for b in breaks), 2),
            "audioSec": None,
            # Where the voice is recorded in separate pieces (shorter pieces are read more reliably), with any silence to leave between them.
            "breaks": sorted(breaks, key=lambda b: b["at"]),
            "marks": None,
        })
    total = lay_out(scenes)
    url = site_url()

    data = {
        "version": 1,
        "film": "why",
        "title": film["title"],
        "voiceTag": film["voice_tag"],
        "asOf": f"Scores as of {brief.get('issueLabel', keys[-1])}",
        "theme": theme(),
        "siteUrl": url,
        "address": url.replace("https://", ""),
        "audio": None,
        "totalSec": total,
        "scenes": scenes,
        "species": {"text": sp["text"], "kind": KIND[sp["kind"]], "sourceName": sp["source_name"]},
        "areas": areas,
        "proof": proof,
        "transcript": " ".join(s["narration"] for s in scenes if s["narration"]),
    }
    OUT.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    words = len(data["transcript"].split())
    print(f"Wrote {OUT.relative_to(ROOT)}: {len(scenes)} scenes, {words} words, about {total} seconds without a voice track.")


if __name__ == "__main__":
    main()
