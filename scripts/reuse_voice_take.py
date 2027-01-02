#!/usr/bin/env python3
"""Puts an earlier run's voice timing back into a freshly written video manifest.

  python scripts/reuse_voice_take.py FRESH_MANIFEST EARLIER_MANIFEST

The earlier manifest supplies each scene's recorded length, its timing marks and the audio details. Everything else
(pictures, numbers, theme) stays as freshly written. Refuses if any scene's words differ, because the old voice
would then say something the film no longer shows.
"""
import json
import sys
from pathlib import Path

fresh_path, old_path = Path(sys.argv[1]), Path(sys.argv[2])
fresh, old = json.loads(fresh_path.read_text(encoding="utf-8")), json.loads(old_path.read_text(encoding="utf-8"))
if not old.get("audio"):
    sys.exit("The earlier run has no voice track to reuse.")
if [s["id"] for s in fresh["scenes"]] != [s["id"] for s in old["scenes"]]:
    sys.exit("The scenes have changed since the earlier run; record the voice again.")
for f, o in zip(fresh["scenes"], old["scenes"]):
    if f["narration"] != o["narration"]:
        sys.exit(f"The words of scene {f['id']} have changed since the earlier run; record the voice again.")
    for key in ("audioSec", "marks", "startSec", "durationSec"):
        if key in o:
            f[key] = o[key]
fresh["audio"] = old["audio"]
for key in ("durationSec", "totalSec"):
    if key in old:
        fresh[key] = old[key]
fresh_path.write_text(json.dumps(fresh, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"Reused voice timing for {len(fresh['scenes'])} scenes from {old_path}.")
