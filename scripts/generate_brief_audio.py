#!/usr/bin/env python3
"""Adds the voice to the monthly Brief video: reads video/brief-data.json, writes video/public/brief-audio.wav.

Standard library only. Each scene is sent to Gemini text-to-speech on its own, so every scene's exact
length is known and the pictures stay in step with the voice. The lengths are written back into
video/brief-data.json.

  GEMINI_API_KEY     required. Without it the script says so and stops cleanly (the video renders silent).
  GEMINI_TTS_MODEL   optional, default gemini-2.5-flash-preview-tts
  GEMINI_TTS_VOICE   optional, default Algieba, the voice of the EarthOS launch video
  GEMINI_TTS_STYLE   optional, the reading direction put in front of each scene's words

  python scripts/generate_brief_audio.py [MANIFEST] [AUDIO_FILE_NAME]

With no arguments it voices the monthly Brief. For the Why EarthOS film:
  python scripts/generate_brief_audio.py video/why-data.json why-audio.wav
"""
from __future__ import annotations

import base64
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import wave
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate_brief_script import OUT as DEFAULT_MANIFEST, ROOT, SCENE_PAD_SEC, lay_out  # noqa: E402

DEFAULT_AUDIO = "brief-audio.wav"
# "Read slowly" took the script to 93 seconds in testing, so the default asks for a natural pace instead.
STYLE = "Read warmly, with quiet confidence, at a natural conversational pace without long pauses, like the narrator of a product film"
TARGET_SEC = 60
RATE = 24000  # Gemini TTS returns raw 16-bit mono PCM at 24 kHz
SAMPLE_BYTES = 2
ATTEMPTS = 4
# A reading faster than this has almost always dropped or crushed words (seen at 3.4 words a second; clean scenes ran 2.2 to 3.0).
MAX_WORDS_PER_SEC = 3.15
# Each re-recording is one more request against a small daily allowance, so only a few are allowed per run.
RETRY_BUDGET = 2


ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split()


def number_words(n: int) -> str:
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10 - 2] + ("-" + ONES[n % 10] if n % 10 else "")
    return str(n)


def pronounce(text: str) -> str:
    """Respells a few names so the voice says them correctly. Only the voice hears this: subtitles keep the normal spelling."""
    t = text.replace("EarthOS", "Earth O S").replace("T\u00fcrkiye", "Tur-key-yeh").replace("GISTEMP", "GISS-temp")
    return re.sub(r"\bCOP(\d{1,2})\b", lambda m: f"COP {number_words(int(m.group(1)))}", t)


def speak(text: str, key: str, model: str, voice: str, style: str) -> bytes:
    body = json.dumps({
        "contents": [{"parts": [{"text": f"{style}: {pronounce(text)}"}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}},
        },
    }).encode("utf-8")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    last = ""
    for attempt in range(ATTEMPTS):
        req = urllib.request.Request(url, data=body, headers={"x-goog-api-key": key, "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=120) as res:
                data = json.load(res)
            part = data["candidates"][0]["content"]["parts"][0]["inlineData"]
            pcm = base64.b64decode(part["data"])
            if len(pcm) < RATE * SAMPLE_BYTES // 2:
                raise ValueError("less than half a second of audio came back")
            return pcm
        except urllib.error.HTTPError as e:
            last = f"HTTP {e.code}: {' '.join(e.read().decode('utf-8', 'replace').split())[:700]}"
            if e.code not in (429, 500, 502, 503, 504):
                break
        except (urllib.error.URLError, KeyError, IndexError, ValueError, TimeoutError) as e:
            last = f"{type(e).__name__}: {e}"
        time.sleep(20 * (attempt + 1))  # a per-minute limit clears within these waits; a daily one does not
    hint = " The key's quota is used up: it resets daily, or turn on billing for the key's project." if "429" in last else ""
    sys.exit(f"Gemini text-to-speech failed ({model}, voice {voice}): {last}{hint}")


def main() -> None:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        print("GEMINI_API_KEY is not set: no voice track. The video will render silent, with subtitles.")
        return
    MANIFEST = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else DEFAULT_MANIFEST
    AUDIO = ROOT / "video" / "public" / (sys.argv[2] if len(sys.argv) > 2 else DEFAULT_AUDIO)
    if not MANIFEST.exists():
        sys.exit(f"{MANIFEST.name} is missing. Run the script generator first.")
    model = os.environ.get("GEMINI_TTS_MODEL", "").strip() or "gemini-2.5-flash-preview-tts"
    voice = os.environ.get("GEMINI_TTS_VOICE", "").strip() or "Algieba"
    style = os.environ.get("GEMINI_TTS_STYLE", "").strip().rstrip(":") or STYLE
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))

    pause = b"\x00" * (int(RATE * SCENE_PAD_SEC) * SAMPLE_BYTES)
    secs = lambda pcm: len(pcm) / (RATE * SAMPLE_BYTES)
    retries = RETRY_BUDGET
    too_fast: list[str] = []
    track = b""
    for s in data["scenes"]:
        text = s["narration"]
        if not text.strip():
            # A scene with no words (an end card): keep its length, as silence.
            track += b"\x00" * (int(RATE * s["estimateSec"]) * SAMPLE_BYTES)
            continue
        # The scene's words, cut at its voice breaks into pieces that are recorded one by one.
        breaks = s.get("breaks") or []
        edges = [0] + [b["at"] for b in breaks] + [len(text)]
        gaps = [b["gapSec"] for b in breaks] + [0.0]
        scene_pcm = b""
        marks: list[list[float]] = []
        for i, gap in enumerate(gaps):
            piece = text[edges[i]:edges[i + 1]].strip()
            words = len(piece.split())
            pcm = speak(piece, key, model, voice, style)
            if words >= 8 and words / secs(pcm) > MAX_WORDS_PER_SEC and retries > 0:
                retries -= 1
                print(f"  [{s['id']} part {i + 1}] {words / secs(pcm):.2f} words a second is too fast to be a clean reading; recording it again")
                again = speak(piece, key, model, voice, style)
                if secs(again) > secs(pcm):
                    pcm = again
            pcm = pcm[: len(pcm) - len(pcm) % SAMPLE_BYTES]
            rate = words / secs(pcm)
            if words >= 8 and rate > MAX_WORDS_PER_SEC:
                too_fast.append(f"{s['id']} part {i + 1} ({rate:.2f} words a second)")
            start = secs(scene_pcm)
            scene_pcm += pcm
            marks += [[edges[i], round(start, 2)], [edges[i + 1], round(secs(scene_pcm), 2)]]
            scene_pcm += b"\x00" * (int(RATE * gap) * SAMPLE_BYTES)
            print(f"  [{s['id']}{' part ' + str(i + 1) if breaks else ''}] {secs(pcm):.2f} s, {rate:.2f} words a second")
        s["audioSec"] = round(secs(scene_pcm), 2)
        # Where in the scene's sound each stretch of its words falls, so pictures and subtitles follow the real voice.
        s["marks"] = marks
        track += scene_pcm + pause

    if too_fast:
        sys.exit("The voice read these too fast to be trusted, even after another try: " + "; ".join(too_fast) + ". No voice track was written.")

    AUDIO.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(AUDIO), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(SAMPLE_BYTES)
        w.setframerate(RATE)
        w.writeframes(track)

    data["totalSec"] = lay_out(data["scenes"])
    data["audio"] = {"file": AUDIO.name, "model": model, "voice": voice, "durationSec": round(len(track) / (RATE * SAMPLE_BYTES), 2)}
    MANIFEST.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if data["totalSec"] > TARGET_SEC:
        print(f"Note: the video is {data['totalSec']} seconds, over the {TARGET_SEC}-second target. Try a brisker GEMINI_TTS_STYLE.")
    print(f"Wrote {AUDIO.relative_to(ROOT)}: {data['audio']['durationSec']} seconds, voice {voice}. Scene lengths updated in {MANIFEST.name}.")


if __name__ == "__main__":
    main()
