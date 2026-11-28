import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseCsv } from './csv';

const FILE = 'brief_videos.csv';
const COLUMNS = ['month', 'title', 'landscape_url', 'vertical_url', 'duration_sec', 'generated_at', 'transcript'];

export interface BriefVideo {
  /** YYYY-MM: the issue of the Brief it belongs to. */
  month: string;
  title: string;
  /** 1920 × 1080 MP4. */
  landscapeUrl: string;
  /** 1080 × 1920 MP4, if one was made. */
  verticalUrl: string | null;
  durationSec: number;
  /** YYYY-MM-DD. */
  generatedAt: string;
  /** The narration, word for word. */
  transcript: string;
}

const isVideoUrl = (u: string) => /^https:\/\/[^\s]+\.mp4$/.test(u);

/**
 * The monthly Brief videos (data/brief_videos.csv), keyed by month. The file is written by the video job after
 * a video has been rendered and uploaded; it may hold no rows. A bad row fails the build, like every data file.
 */
export async function getBriefVideos(): Promise<Map<string, BriefVideo>> {
  const text = await readFile(path.join(process.cwd(), 'data', FILE), 'utf8');
  const header = text.split(/\r?\n/, 1)[0].replace(/^﻿/, '').split(',').map((h) => h.trim());
  const missing = COLUMNS.filter((c) => !header.includes(c));
  if (missing.length) throw new Error(`data/${FILE} line 1: missing column(s): ${missing.join(', ')}`);

  const out = new Map<string, BriefVideo>();
  parseCsv(text).forEach((r, i) => {
    const line = i + 2;
    const fail = (msg: string): never => {
      throw new Error(`data/${FILE} line ${line}: ${msg}`);
    };
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(r.month)) fail(`month must be YYYY-MM, got "${r.month}"`);
    if (out.has(r.month)) fail(`a second row for ${r.month}`);
    if (!r.title) fail('title is empty');
    if (!isVideoUrl(r.landscape_url)) fail(`landscape_url must be an https link to an .mp4 file, got "${r.landscape_url}"`);
    if (r.vertical_url && !isVideoUrl(r.vertical_url)) fail(`vertical_url must be an https link to an .mp4 file, got "${r.vertical_url}"`);
    const durationSec = Number(r.duration_sec);
    if (r.duration_sec === '' || !Number.isFinite(durationSec) || durationSec <= 0 || durationSec > 600) fail(`duration_sec must be a number of seconds up to 600, got "${r.duration_sec}"`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.generated_at) || Number.isNaN(new Date(r.generated_at).getTime())) fail(`generated_at must be YYYY-MM-DD, got "${r.generated_at}"`);
    if (!r.transcript) fail('transcript is empty: every video needs its words in text');
    out.set(r.month, {
      month: r.month,
      title: r.title,
      landscapeUrl: r.landscape_url,
      verticalUrl: r.vertical_url || null,
      durationSec,
      generatedAt: r.generated_at,
      transcript: r.transcript,
    });
  });
  return out;
}
