#!/usr/bin/env python3
"""Records a finished Brief video in data/brief_videos.csv (one row per month; a re-run replaces the month's row).

Standard library only. Reads the title, length and words from video/brief-data.json.

  python scripts/record_brief_video.py LANDSCAPE_URL [VERTICAL_URL]
"""
from __future__ import annotations

import csv
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV = ROOT / "data" / "brief_videos.csv"
MANIFEST = ROOT / "video" / "brief-data.json"
COLUMNS = ["month", "title", "landscape_url", "vertical_url", "duration_sec", "generated_at", "transcript"]


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    landscape = sys.argv[1]
    vertical = sys.argv[2] if len(sys.argv) > 2 else ""
    for url in (landscape, vertical):
        if url and not (url.startswith("https://") and url.endswith(".mp4")):
            sys.exit(f"Not an https link to an .mp4 file: {url}")
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))

    with open(CSV, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames != COLUMNS:
            sys.exit(f"data/brief_videos.csv: columns must be {','.join(COLUMNS)}")
        rows = [r for r in reader if r["month"] != data["month"]]
    rows.append({
        "month": data["month"],
        "title": data["title"],
        "landscape_url": landscape,
        "vertical_url": vertical,
        "duration_sec": str(round(float(data["totalSec"]))),
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "transcript": data["transcript"],
    })
    rows.sort(key=lambda r: r["month"])
    with open(CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    print(f"data/brief_videos.csv: recorded the video for {data['month']} ({len(rows)} row(s)).")


if __name__ == "__main__":
    main()
