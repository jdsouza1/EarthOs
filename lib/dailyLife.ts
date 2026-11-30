import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseCsv } from './csv';
import { loadIndicatorSeries } from './indicators';
import { POLICY_TOPICS } from './policyTopics';

const FILE = 'daily_life.csv';
const KINDS = ['measured', 'modelled', 'expert'] as const;
const MAX_CHARS = 220;

/** One sourced sentence on how a global number reaches ordinary life. A factual claim like any other: labelled and linked. */
export interface DailyLife {
  id: string;
  line: string;
  kind: (typeof KINDS)[number];
  source: string;
  sourceUrl: string;
}

/**
 * "Why it reaches daily life" lines from data/daily_life.csv, by indicator and by policy topic.
 * Every line needs a label and a named https source; an unknown indicator or topic, or two lines for one of them, fails the build.
 */
export async function getDailyLife(): Promise<{ byIndicator: Map<string, DailyLife>; byTopic: Map<string, DailyLife> }> {
  const [text, series] = await Promise.all([readFile(path.join(process.cwd(), 'data', FILE), 'utf8'), loadIndicatorSeries()]);
  const topics = new Set(POLICY_TOPICS.map((t) => t.id));
  const byIndicator = new Map<string, DailyLife>();
  const byTopic = new Map<string, DailyLife>();
  const ids = new Set<string>();

  parseCsv(text).forEach((r, i) => {
    const fail = (msg: string): never => {
      throw new Error(`data/${FILE} line ${i + 2}: ${msg}`);
    };
    if (!r.id || ids.has(r.id)) fail('id is missing or repeated');
    ids.add(r.id);
    const line = (r.line ?? '').trim();
    if (!line || !/[.!?]$/.test(line)) fail('line must be a full sentence');
    if (line.length > MAX_CHARS) fail(`line is ${line.length} characters; keep it to ${MAX_CHARS}`);
    if (!KINDS.includes(r.kind as DailyLife['kind'])) fail(`kind must be one of ${KINDS.join(', ')}`);
    if (!r.source || !/^https:\/\//.test(r.source_url ?? '')) fail('needs a named source with an https link');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.checked ?? '')) fail('checked must be a date, YYYY-MM-DD');

    const item: DailyLife = { id: r.id, line, kind: r.kind as DailyLife['kind'], source: r.source, sourceUrl: r.source_url };
    const indicators = (r.indicators ?? '').split('|').map((s) => s.trim()).filter(Boolean);
    if (indicators.length === 0 && !r.topic) fail('needs at least one indicator or a topic');
    for (const ind of indicators) {
      if (!series.has(ind)) fail(`indicator "${ind}" is not in data/indicators.csv`);
      if (byIndicator.has(ind)) fail(`indicator "${ind}" already has a line`);
      byIndicator.set(ind, item);
    }
    if (r.topic) {
      if (!topics.has(r.topic)) fail(`topic "${r.topic}" is not a policy topic`);
      if (byTopic.has(r.topic)) fail(`topic "${r.topic}" already has a line`);
      byTopic.set(r.topic, item);
    }
  });
  return { byIndicator, byTopic };
}
