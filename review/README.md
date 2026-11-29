# EarthOS monthly Brief video: review pack

**Site:** https://earth-os-blond.vercel.app/report · **Repo:** https://github.com/jdsouza1/EarthOs (folder `video/`, scripts in `scripts/`)
**Date:** 28 November 2026

## What you are reviewing

A short video of the monthly EarthOS Brief, made entirely by code. Video files are not kept in this repository, so this folder holds one still frame per scene from the current version (below). Joel can also upload the two video files directly:

1. `EarthOS-brief-video-latest-silent.mp4`: the **current** version (final script, about 43 seconds, no voice, burned-in subtitles). Judge visuals, layout, pacing and wording from this one.
2. `EarthOS-brief-video-voiced-first-take.mp4`: an **earlier** take with the Gemini voice (93 seconds, slower reading, longer script). Judge only the voice quality and tone from this one.

A voiced render of the current script has not been made yet (the voice API's daily quota ran out during testing).

## Frames from the current version

One frame per scene, taken near the end of each scene, from the story-led test render of 28 November 2026 (third round).

### Landscape (1920 × 1080)

**1. intro**

![Landscape, intro](frames/landscape-1-intro.jpg)

**2. hook**

![Landscape, hook](frames/landscape-2-hook.jpg)

**3. scoreboard**

![Landscape, scoreboard](frames/landscape-3-scoreboard.jpg)

**4. story**

![Landscape, story](frames/landscape-4-story.jpg)

**5. close**

![Landscape, close](frames/landscape-5-close.jpg)

### Vertical (1080 × 1920)

| 1. intro | 2. hook | 3. scoreboard | 4. story | 5. close |
|---|---|---|---|---|
| ![Vertical, intro](frames/vertical-1-intro.jpg) | ![Vertical, hook](frames/vertical-2-hook.jpg) | ![Vertical, scoreboard](frames/vertical-3-scoreboard.jpg) | ![Vertical, story](frames/vertical-4-story.jpg) | ![Vertical, close](frames/vertical-5-close.jpg) |

## How it is made

1. `scripts/generate_brief_script.py` builds the narration from fixed templates filled with values from the saved Brief (`data/briefs/YYYY-MM.json`) and dated milestones (`data/policy_impact.csv`). No AI writes any word or number.
2. `scripts/generate_brief_audio.py` sends each scene to Gemini text-to-speech (voice "Algieba", the same as the launch video) and records each scene's exact length, so pictures follow the voice.
3. Remotion (`video/src/Brief.tsx`) draws a 1920 × 1080 cut and a 1080 × 1920 cut at 30 fps, using the site's dark colour tokens and typefaces (Space Grotesk, Inter, JetBrains Mono).
4. A GitHub workflow runs this after the monthly data refresh, uploads the files to a GitHub Release and lists them in `data/brief_videos.csv`; the Brief page then shows a player with a transcript.

## Rules the video must keep (please do not suggest breaking these)

- Every number is labelled Measured, Modelled or Expert judgement, and its source is named on screen.
- No verdicts, no predictions of its own, politically neutral wording.
- No AI-written narration: wording changes must be expressible as fixed templates.
- Target length 45 to 60 seconds. Subtitles from the first second, for muted feeds.

## Current script and timing (November 2026, without voice)

| # | Scene | Starts | Length | Narration |
|---|---|---|---|---|
| 1 | intro | 0.0s | 4.0s | EarthOS Brief, November 2026. Humanity's vital signs. |
| 2 | hook | 4.0s | 10.5s | This morning your forecast, your bread, your medicine and your electricity all depended on more than one country. One planet. One shared scoreboard. |
| 3 | scoreboard | 14.5s | 10.5s | Four area scores, out of 100. Higher is better. Existential Survival, 39. Systemic Health, 21. Clean Tech and Access, 77. Human Flourishing, 50. |
| 4 | story | 25.0s | 14.0s | Top story. COP31 ends without its main agreement. Reported by Carbon Brief. Why it matters at home: Droughts, floods and marine heatwaves cut food availability and raise prices, the IPCC finds. |
| 5 | close | 39.0s | 4.4s | Every number sourced. Read the full Brief at EarthOS. |

Total: 43.4 seconds, 93 words. With the voice, each scene lasts as long as its audio plus a 0.5 second pause. The voice hears a few names respelled for pronunciation (EarthOS, COP31, Türkiye); subtitles keep the normal spelling.

## What each scene shows

The video now leads with the story when the editor has written the month's stories (`data/brief_stories/YYYY-MM.json`). Without stories it falls back to the numbers format: scores, biggest mover, one milestone.

- **Intro:** "EarthOS", "The Brief · November 2026", "Humanity's vital signs".
- **Hook:** the editor's own opening line, marked on screen as an Editor's Note ("Storytelling, not measured data"). It is read exactly as written in the stories file.
- **Scoreboard:** four area cards (score 0 to 100, change with its period, 5-year status), and a method line.
- **Story:** the month's top story: headline, what happened and how it hits home, each with its label and source on screen.
- **Close:** "Every number sourced." and the address.
- **Throughout the data scenes:** "EarthOS" and "Figures as of November 2026" at the top; subtitles at the bottom.

## Known weak spots

- The vertical cut was reworked on 28 November after a first review (2×2 score grid, larger type, content kept out of the bottom 25% and right 15%); it has not been checked inside the Reels or Shorts apps.
- The voiced version of the current script is untested; the first voiced take ran long.
- With no earlier issue saved, the scoreboard compares with last year, not last month. Month-on-month starts with the December issue.
- "Biggest score move" is a score change, which can differ in direction from the reading itself.
- Playback of GitHub Release files inside the Brief page is untested, especially on iPhone Safari.

## What feedback would help most

1. Visual design per scene: hierarchy, type sizes, use of space, motion. Be specific about which scene and what to change.
2. Wording of the narration templates: clearer or shorter, while staying neutral and template-based.
3. Pacing: which scenes feel too long or too short.
4. Voice: is the tone right for the subject? Any mispronunciations?
5. The vertical cut: what to change for Reels and Shorts.
6. Anything that could mislead a viewer about what a number means.

Please rank suggestions: fix now, worth doing, optional.

## Where the code and data are

- Scene drawing: [`video/src/Brief.tsx`](../video/src/Brief.tsx)
- This month's data for the video: [`video/brief-data.json`](../video/brief-data.json)
- Script builder: [`scripts/generate_brief_script.py`](../scripts/generate_brief_script.py)
- Voice: [`scripts/generate_brief_audio.py`](../scripts/generate_brief_audio.py)
- Workflow: [`.github/workflows/brief-video.yml`](../.github/workflows/brief-video.yml)
- How to run it: [`video/README.md`](../video/README.md)
- The saved Brief the script reads: [`data/briefs/2026-11.json`](../data/briefs/2026-11.json)

This folder is for outside review only. Nothing on the website reads it.
