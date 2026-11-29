import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseCsv } from './csv';

const DIR = path.join(process.cwd(), 'data', 'brief_stories');
const KINDS = ['measured', 'modelled', 'expert'] as const;
/** Pages a story's "how you can contribute" line may link to. */
const LINKS = ['/levers', '/policies', '/funding'];
const NOTE_LABEL = "Editor's Note";

export type Kind = (typeof KINDS)[number];
export interface StorySource {
  confidence: Kind;
  sourceName: string;
  sourceUrl: string;
}
export interface EditorNote {
  label: string;
  title: string;
  body: string[];
}
export interface TopStory {
  /** One or two of the four area names. */
  areas: string[];
  headline: string;
  whatHappened: string;
  /** Sources for "what happened": the first is the main one. */
  sources: StorySource[];
  howItHitsHome: string;
  homeSource: StorySource;
  howToContribute: string;
  contributeHref: string | null;
  contributeLabel: string | null;
}
export interface BriefStories {
  key: string;
  /** One or two sentences in the editor's words that open the month's video. Optional. */
  videoHook: string | null;
  /** sources: for any checkable fact the note leans on. A note with no such fact has none. */
  opening: EditorNote & { bridgeLine: string; sources: StorySource[] };
  topStories: TopStory[];
  closing: EditorNote & { sources: StorySource[]; solvedHref: string };
}

type Raw = Record<string, unknown>;
const words = (ps: string[]) => ps.join(' ').split(/\s+/).filter(Boolean).length;

/**
 * The written part of one month's Brief (data/brief_stories/YYYY-MM.json): an opening and a closing Editor's Note and
 * three to five sourced stories. It is kept apart from data/briefs/, which the monthly job rewrites from the data.
 * Returns null for a month with no stories. A file that breaks a rule stops the build: every factual line must name
 * a source and carry a label, and the notes must be marked as Editor's Notes.
 */
export async function getBriefStories(key: string): Promise<BriefStories | null> {
  const file = `data/brief_stories/${key}.json`;
  let text: string;
  try {
    text = await readFile(path.join(DIR, `${key}.json`), 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw e;
  }
  const fail = (msg: string): never => {
    throw new Error(`${file}: ${msg}`);
  };
  let d: Raw;
  try {
    d = JSON.parse(text) as Raw;
  } catch (e) {
    return fail(`not valid JSON (${(e as Error).message})`);
  }
  const str = (o: Raw, k: string, where: string): string => {
    const v = o[k];
    if (typeof v !== 'string' || !v.trim()) fail(`${where}: "${k}" is missing or empty`);
    return (v as string).trim();
  };
  const paras = (o: Raw, where: string): string[] => {
    const v = o.body;
    if (!Array.isArray(v) || v.length === 0 || v.some((p) => typeof p !== 'string' || !p.trim())) fail(`${where}: "body" must be a list of paragraphs`);
    return (v as string[]).map((p) => p.trim());
  };
  const source = (o: Raw, prefix: string, where: string): StorySource => {
    const confidence = str(o, `${prefix}confidence`, where) as Kind;
    if (!KINDS.includes(confidence)) fail(`${where}: "${prefix}confidence" must be measured, modelled or expert, got "${confidence}"`);
    const sourceUrl = str(o, `${prefix}source_url`, where);
    if (!/^https:\/\/\S+$/.test(sourceUrl)) fail(`${where}: "${prefix}source_url" must be an https link`);
    return { confidence, sourceName: str(o, `${prefix}source_name`, where), sourceUrl };
  };
  const note = (k: string, min: number, max: number): EditorNote & { raw: Raw } => {
    const o = d[k] as Raw | undefined;
    if (!o || typeof o !== 'object') fail(`"${k}" is missing`);
    const label = str(o!, 'label', k);
    if (label !== NOTE_LABEL) fail(`${k}: "label" must be "${NOTE_LABEL}", so readers can tell storytelling from measured data`);
    const body = paras(o!, k);
    const n = words(body);
    if (n < min || n > max) fail(`${k}: the body is ${n} words; it should be ${min} to ${max}`);
    return { label, title: str(o!, 'title', k), body, raw: o! };
  };

  if (d.key !== key) fail(`its key says ${String(d.key)}`);
  const areaNames = new Set(parseCsv(await readFile(path.join(process.cwd(), 'data', 'tiers.csv'), 'utf8')).map((t) => t.name));

  const open = note('opening_story', 150, 200);
  const openSources = open.raw.sources === undefined ? [] : (open.raw.sources as Raw[]);
  if (!Array.isArray(openSources)) fail('opening_story: "sources" must be a list');
  const close = note('closing_story', 100, 150);
  const closeSources = close.raw.sources;
  if (!Array.isArray(closeSources) || closeSources.length === 0) fail('closing_story: "sources" needs at least one source for its facts');
  const solvedHref = str(close.raw, 'solved_href', 'closing_story');
  if (solvedHref !== '/solved') fail('closing_story: "solved_href" must be /solved');

  const list = d.top_stories;
  if (!Array.isArray(list) || list.length < 3 || list.length > 5) fail('"top_stories" must hold 3 to 5 stories');
  const topStories = (list as Raw[]).map((s, i): TopStory => {
    const where = `top_stories[${i + 1}]`;
    const areas = s.areas;
    if (!Array.isArray(areas) || areas.length < 1 || areas.length > 2) fail(`${where}: "areas" must name one or two areas`);
    for (const a of areas as unknown[]) if (typeof a !== 'string' || !areaNames.has(a)) fail(`${where}: unknown area "${String(a)}". Use one of: ${[...areaNames].join(', ')}`);
    const also = s.also === undefined ? [] : s.also;
    if (!Array.isArray(also)) fail(`${where}: "also" must be a list of extra sources`);
    const href = s.contribute_href === undefined ? null : str(s, 'contribute_href', where);
    if (href !== null && !LINKS.some((l) => href === l || href.startsWith(`${l}/`))) fail(`${where}: "contribute_href" must point to ${LINKS.join(', ')}, got "${href}"`);
    return {
      areas: areas as string[],
      headline: str(s, 'headline', where),
      whatHappened: str(s, 'what_happened', where),
      sources: [source(s, '', where), ...(also as Raw[]).map((x, j) => source(x, '', `${where} also[${j + 1}]`))],
      howItHitsHome: str(s, 'how_it_hits_home', where),
      homeSource: source(s, 'home_', where),
      howToContribute: str(s, 'how_to_contribute', where),
      contributeHref: href,
      contributeLabel: href === null ? null : str(s, 'contribute_label', where),
    };
  });

  const videoHook = d.video_hook === undefined ? null : str(d, 'video_hook', 'video_hook');
  if (videoHook && videoHook.split(/\s+/).length > 30) fail('"video_hook" should be 30 words or fewer: it is read aloud at the start of the video');

  return {
    key,
    videoHook,
    opening: {
      label: open.label,
      title: open.title,
      body: open.body,
      bridgeLine: str(open.raw, 'bridge_line', 'opening_story'),
      sources: openSources.map((x, j) => source(x, '', `opening_story sources[${j + 1}]`)),
    },
    topStories,
    closing: { label: close.label, title: close.title, body: close.body, sources: (closeSources as Raw[]).map((x, j) => source(x, '', `closing_story sources[${j + 1}]`)), solvedHref },
  };
}
