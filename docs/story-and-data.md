# Story and data: how EarthOS is meant to be read

This note is for contributors and for future work sessions. It records one product principle, the path a visitor should be able to follow, and what success looks like at each stage.

## The principle

Stories give meaning. Numbers give orientation. EarthOS needs both, and keeps them apart:

- **The story asks a grounded question. The data answers it.** For example, the film and the score cards ask "Are we safe from the biggest risks?" and the score, its range and its indicators answer.
- **Storytelling is labelled.** An Editor's Note is marked "Storytelling, not measured data". It may frame, but it gives no verdict and takes no side.
- **Every factual line is sourced.** Each number, and each "how it hits home" line, names its source and carries a label: Measured, Modelled or Expert judgement. A line about daily life (food prices, health, weather) is a factual claim like any other. If it has no source, it does not go on a data page. These lines live in `data/daily_life.csv`, one per indicator or policy topic, and the build rejects any line without a label and a source.
- **No claim that is only true for some readers.** "Your bread is grown in another country" is false for many people. Write what holds for everyone, or name who it holds for.

## The path a visitor follows

1. **The hook (off the site).** A film, post or short video starts from something every person shares and ends with a question, not hype.
2. **The handoff (top of the Dashboard and the Brief).** One sentence on why EarthOS exists, then two clear paths: the one-minute Brief, or every number on the Dashboard.
3. **Story to data, inside the site.** What happened (sourced) → why it reaches daily life (sourced) → where leverage or proof exists (Levers, Funding, Policies, Solved).
4. **The return loop.** The Brief ends with next steps: see what has been solved, share one number, or copy the format for a city or country.

## What success looks like

These are stages, not promises. Each has a sign that can be counted, so progress is not a matter of opinion.

| Stage | What it means | A sign we can count |
| --- | --- | --- |
| Months 1 to 3: resonance and clarity | People understand it and trust that every number is sourced | Newsletter subscribers; replies and shares that quote a number or a story |
| Months 3 to 9: reference and reuse | Teachers, writers and builders cite or embed EarthOS, or adapt it | Pages using an embed card; public citations; copies of the repository adapted for a place |
| 1 year and beyond: a civic habit | A calm place to check where humanity stands when headlines are noisy | Returning readers of the monthly Brief; newsletter open rate holding over time |

The site sets no tracking cookies and collects no email addresses itself, so these counts come from Substack, GitHub and public mentions, not from watching visitors.

## Rules that do not change

- Local `npm run build` needs no keys and does not depend on the `video/` folder.
- Bad or missing data fails the build.
- Wording stays politically neutral.
