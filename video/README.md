# The monthly Brief video

A 45 to 60 second video of the monthly EarthOS Brief, made by code. This folder is separate from the website:
the site builds and runs without it, without any API key, and without Node packages from here.

## How it is made

1. `scripts/generate_brief_script.py` writes `video/brief-data.json` from the saved Brief
   (`data/briefs/YYYY-MM.json`) and the dated milestones (`data/policy_impact.csv`). The narration is fixed
   templates filled with those checked values. No AI writes any word or number.
2. `scripts/generate_brief_audio.py` sends each scene's words to Gemini text-to-speech and saves
   `video/public/brief-audio.wav`. It writes each scene's exact length back into `brief-data.json`, so the
   pictures stay in step with the voice. Without `GEMINI_API_KEY` it stops cleanly and the video renders silent,
   with subtitles.
3. Remotion (this folder) draws two cuts from the same data: `BriefLandscape` (1920 × 1080) and
   `BriefVertical` (1080 × 1920), both 30 frames a second, in the site's own colours and typefaces.
4. On GitHub, the "Monthly Brief video" workflow uploads the two MP4 files to a GitHub Release tagged
   `brief-YYYY-MM` and adds one row to `data/brief_videos.csv`. The Brief page then shows the video for that
   month. Video files are never committed to the repository.

## Preview on your computer

From the project folder (needs Python 3 and Node 22):

```
python scripts/generate_brief_script.py 2026-11
cd video
npm install
npm run dev
```

`npm run dev` opens Remotion Studio in the browser. To add the voice first, set the key and run the audio
script before `npm run dev`:

```
set GEMINI_API_KEY=your-key        (Windows)
export GEMINI_API_KEY=your-key     (Mac or Linux)
python scripts/generate_brief_audio.py
```

Render one month to a file:

```
npm run render             ->  video/out/brief-landscape.mp4
npm run render:vertical    ->  video/out/brief-vertical.mp4
```

## Test on GitHub without publishing

Actions tab → "Monthly Brief video" → Run workflow. Leave "Publish" off. The finished videos are attached to the
run as a download ("brief-video-YYYY-MM") and nothing on the site changes.

## Turn on the voice and publishing

1. Create a Gemini API key at https://aistudio.google.com/apikey
2. In the repository: Settings → Secrets and variables → Actions → New repository secret, named `GEMINI_API_KEY`.
3. Optional, under the Variables tab: `GEMINI_TTS_VOICE` (default `Algieba`, the voice of the launch video), `GEMINI_TTS_MODEL`
   (default `gemini-2.5-flash-preview-tts`) and `GEMINI_TTS_STYLE` (how to read: pace and tone).

After that the monthly data refresh makes and publishes the video on its own. A video is published only when it
has a voice track. If the video job fails, the data refresh and the website are not affected.

## Licence note

Remotion is free for individuals and for organisations of up to three people; larger organisations need a paid
licence. See https://www.remotion.dev/docs/license
