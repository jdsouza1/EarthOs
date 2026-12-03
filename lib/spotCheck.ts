import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseCsv } from './csv';

const FILE = 'spot_checks.csv';
export const SPOT_VERDICTS = ['match', 'mismatch', 'unclear'] as const;
export type SpotVerdict = (typeof SPOT_VERDICTS)[number];

export interface SpotCheckItem {
  name: string;
  period: string;
  siteValue: string;
  unit: string;
  verdict: SpotVerdict;
  sourceValue: string;
  note: string;
  sourceUrl: string;
}

export interface SpotCheckRun {
  checkedAt: string; // YYYY-MM-DD
  model: string;
  items: SpotCheckItem[];
  matched: number;
  mismatched: number;
  unclear: number;
}

/**
 * The latest monthly spot check written by scripts/spot_check.py: a second AI (Google Gemini) reads
 * each sampled figure's source file and says whether the site shows the same number.
 * Null before the first run; bad rows fail the build, like every data file.
 */
export async function getLatestSpotCheck(): Promise<SpotCheckRun | null> {
  let text: string;
  try {
    text = await readFile(path.join(process.cwd(), 'data', FILE), 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw e;
  }
  const runs = new Map<string, SpotCheckRun>();
  parseCsv(text).forEach((r, i) => {
    const fail = (msg: string): never => {
      throw new Error(`data/${FILE} line ${i + 2}: ${msg}`);
    };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.checked_at) || Number.isNaN(Date.parse(r.checked_at))) fail(`checked_at must be YYYY-MM-DD, got "${r.checked_at}"`);
    const verdict = r.verdict as SpotVerdict;
    if (!SPOT_VERDICTS.includes(verdict)) fail(`verdict must be one of ${SPOT_VERDICTS.join(', ')}`);
    if (!r.name) fail('name is required');
    if (!r.site_value) fail('site_value is required');
    if (!r.model) fail('model is required');
    if (!/^https:\/\//.test(r.source_url ?? '')) fail('source_url must start with https://');
    const run = runs.get(r.checked_at) ?? { checkedAt: r.checked_at, model: r.model, items: [], matched: 0, mismatched: 0, unclear: 0 };
    if (!run.model.split(', ').includes(r.model)) run.model += `, ${r.model}`;
    run.items.push({ name: r.name, period: r.period, siteValue: r.site_value, unit: r.unit, verdict, sourceValue: r.source_value ?? '', note: r.note ?? '', sourceUrl: r.source_url });
    if (verdict === 'match') run.matched += 1;
    else if (verdict === 'mismatch') run.mismatched += 1;
    else run.unclear += 1;
    runs.set(r.checked_at, run);
  });
  const dates = [...runs.keys()].sort();
  return dates.length ? runs.get(dates[dates.length - 1])! : null;
}
