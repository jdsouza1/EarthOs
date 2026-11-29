#!/usr/bin/env python3
"""Records a finished standing film in data/films.csv (one row per film; a re-run replaces the film's row).

Standard library only. Reads the id, title, length and words from the film's data file.

  python scripts/record_film.py MANIFEST LANDSCAPE_URL [VERTICAL_URL]
  e.g. python scripts/record_film.py video/why-data.json https://.../why-earthos-landscape.mp4
"""
from __future__ import annotations

import csv
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV = ROOT / "data" / "films.csv"
COLUMNS = ["id", "title", "landscape_url", "vertical_url", "duration_sec", "generated_at", "transcript"]


def main() -> None:
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    data = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    landscape = sys.argv[2]
    vertical = sys.argv[3] if len(sys.argv) > 3 else ""
    for url in (landscape, vertical):
        if url and not (url.startswith("https://") and url.endswith(".mp4")):
            sys.exit(f"Not an https link to an .mp4 file: {url}")
    if not data.get("film") or not data.get("transcript"):
        sys.exit(f"{sys.argv[1]}: not a film data file")

    with open(CSV, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames != COLUMNS:
            sys.exit(f"data/films.csv: columns must be {','.join(COLUMNS)}")
        rows = [r for r in reader if r["id"] != data["film"]]
    rows.append({
        "id": data["film"],
        "title": data["title"],
        "landscape_url": landscape,
        "vertical_url": vertical,
        "duration_sec": str(round(float(data["totalSec"]))),
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        "transcript": data["transcript"],
    })
    rows.sort(key=lambda r: r["id"])
    with open(CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    print(f"data/films.csv: recorded the film '{data['film']}' ({len(rows)} row(s)).")


if __name__ == "__main__":
    main()
