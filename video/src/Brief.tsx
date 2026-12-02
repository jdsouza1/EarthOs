import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadGrotesk } from '@remotion/google-fonts/SpaceGrotesk';
import { loadFont as loadMono } from '@remotion/google-fonts/JetBrainsMono';
import type { Area, BriefProps, Context, Hook, Mover, Scene, Story } from './types';

// The same three typefaces as the website.
export const sans = loadInter('normal', { weights: ['400', '600'], subsets: ['latin'] }).fontFamily;
export const heading = loadGrotesk('normal', { weights: ['600', '700'], subsets: ['latin'] }).fontFamily;
export const mono = loadMono('normal', { weights: ['500', '700'], subsets: ['latin'] }).fontFamily;

/** Silence left at the end of each scene (SCENE_PAD_SEC in scripts/generate_brief_script.py). */
export const PAD_SEC = 0.5;
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = Easing.out(Easing.cubic);

export type Theme = Record<string, string>;
type Shot = { theme: Theme; vertical: boolean; frames: number };

/** 0 to 1 as the frame moves from `start` over `length` frames. */
export const rise = (frame: number, start: number, length = 18) => interpolate(frame, [start, start + length], [0, 1], { ...clamp, easing: ease });
export const enter = (p: number, shift = 28): CSSProperties => ({ opacity: p, transform: `translateY(${(1 - p) * shift}px)` });

const kindColour = (kind: string, t: Theme) => (kind === 'Measured' ? t.good : kind === 'Modelled' ? t.accent : t['warning-text']);

export function Badge({ kind, theme }: { kind: string; theme: Theme }) {
  const c = kindColour(kind, theme);
  return (
    <span style={{ border: `2px solid ${c}`, color: c, borderRadius: 10, padding: '4px 14px', fontSize: 26, fontWeight: 600, fontFamily: sans, whiteSpace: 'nowrap' }}>
      {kind}
    </span>
  );
}

function SourceLine({ kind, source, theme, p }: { kind: string; source: string; theme: Theme; p: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap', ...enter(p, 16) }}>
      <Badge kind={kind} theme={theme} />
      <span style={{ fontSize: 28, color: theme.subtle, fontFamily: sans }}>Source: {source}</span>
    </div>
  );
}

function Eyebrow({ children, theme, p }: { children: ReactNode; theme: Theme; p: number }) {
  return <div style={{ fontSize: 30, letterSpacing: 4, textTransform: 'uppercase', color: theme.accent, fontFamily: sans, fontWeight: 600, ...enter(p, 16) }}>{children}</div>;
}

function Intro({ data, shot }: { data: BriefProps; shot: Shot }) {
  const f = useCurrentFrame();
  const t = shot.theme;
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 26 }}>
      <div style={{ fontFamily: heading, fontWeight: 700, fontSize: shot.vertical ? 150 : 190, color: t.ink, letterSpacing: -4, ...enter(rise(f, 4, 24), 40) }}>EarthOS</div>
      <div style={{ fontFamily: sans, fontSize: 52, color: t['ink-2'], ...enter(rise(f, 16)) }}>The Brief · {data.label}</div>
      <div style={{ fontFamily: sans, fontSize: 40, color: t.subtle, ...enter(rise(f, 28)) }}>Humanity&apos;s vital signs</div>
    </AbsoluteFill>
  );
}

function AreaCard({ a, shot, start }: { a: Area; shot: Shot; start: number }) {
  const f = useCurrentFrame();
  const t = shot.theme;
  const p = rise(f, start);
  const shown = Math.round(a.score * rise(f, start, 26));
  const tier = t[`tier-${a.id}`] ?? t.ink;
  const d = a.delta;
  const deltaColour = !d || d.value === 0 ? t.muted : d.value > 0 ? t.good : t.critical;
  return (
    <div style={{ flex: 1, minWidth: 0, background: t.surface, border: `2px solid ${t.line}`, borderTop: `6px solid ${tier}`, borderRadius: 24, padding: '30px 30px 28px', display: 'flex', flexDirection: 'column', ...enter(p) }}>
      <div style={{ fontFamily: sans, fontWeight: 600, fontSize: shot.vertical ? 36 : 32, color: tier, minHeight: shot.vertical ? 92 : 88, lineHeight: 1.25 }}>{a.name}</div>
      <div style={{ fontFamily: mono, fontWeight: 700, fontSize: shot.vertical ? 176 : 136, color: t.ink, lineHeight: 1, marginTop: 6 }}>{shown}</div>
      {d && (
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 18 }}>
          <span style={{ fontFamily: mono, fontWeight: 700, fontSize: 34, color: deltaColour }}>{d.value > 0 ? '▲ ' : d.value < 0 ? '▼ ' : ''}{d.text}</span>
          <span style={{ fontFamily: sans, fontSize: 26, color: t.subtle }}>{d.span} · vs {d.since}</span>
        </div>
      )}
      <div style={{ fontFamily: sans, fontSize: 26, color: t.muted, marginTop: 8 }}>{a.status} (5 years)</div>
    </div>
  );
}

function Scoreboard({ data, shot }: { data: BriefProps; shot: Shot }) {
  const f = useCurrentFrame();
  const t = shot.theme;
  const areas = data.scoreboard;
  // Each card arrives as the voice reaches it: the scores are read out across the middle of the scene.
  const startOf = (i: number) => Math.round(shot.frames * (0.16 + i * 0.13));
  const rows = shot.vertical ? [areas.slice(0, 2), areas.slice(2)] : [areas];
  return (
    <AbsoluteFill style={{ justifyContent: 'center', gap: 34 }}>
      <Eyebrow theme={t} p={rise(f, 2)}>Four area scores · 0 to 100</Eyebrow>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
        {rows.map((row, r) => (
          <div key={r} style={{ display: 'flex', gap: 26 }}>
            {row.map((a) => (
              <AreaCard key={a.id} a={a} shot={shot} start={startOf(areas.indexOf(a))} />
            ))}
          </div>
        ))}
      </div>
      <div style={{ fontFamily: sans, fontSize: 26, color: t.subtle, ...enter(rise(f, 14), 12) }}>
        Scores are an EarthOS calculation from {data.indicatorCount} measured indicators, not a forecast. Method: {data.siteUrl.replace('https://', '')}/methodology
      </div>
    </AbsoluteFill>
  );
}

function Sparkline({ values, colour, width, height, p }: { values: number[]; colour: string; width: number; height: number; p: number }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const pad = 8;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * width, pad + (1 - (v - lo) / span) * (height - 2 * pad)] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        <clipPath id="reveal">
          <rect x={0} y={0} width={width * p} height={height} />
        </clipPath>
      </defs>
      <g clipPath="url(#reveal)">
        <path d={`${line} L${width} ${height} L0 ${height} Z`} fill={colour} fillOpacity={0.14} />
        <path d={line} fill="none" stroke={colour} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function MoverScene({ m, shot, width }: { m: Mover; shot: Shot; width: number }) {
  const f = useCurrentFrame();
  const t = shot.theme;
  const tier = t[`tier-${m.tierId}`] ?? t.accent;
  const at = (share: number) => Math.round(shot.frames * share);
  const scoreColour = m.scoreChange > 0 ? t.good : m.scoreChange < 0 ? t.critical : t.muted;
  const sign = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
  return (
    <AbsoluteFill style={{ justifyContent: 'center', gap: 22 }}>
      <Eyebrow theme={t} p={rise(f, 2)}>Biggest shift in a year</Eyebrow>
      <div style={{ fontFamily: heading, fontWeight: 700, fontSize: shot.vertical ? 76 : 80, color: t.ink, lineHeight: 1.1, ...enter(rise(f, at(0.1))) }}>{m.name}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 24, flexWrap: 'wrap', ...enter(rise(f, at(0.26))) }}>
        <span style={{ fontFamily: mono, fontWeight: 700, fontSize: shot.vertical ? 170 : 168, color: tier, lineHeight: 1 }}>{m.valueText}</span>
        <span style={{ fontFamily: sans, fontSize: 52, color: t.muted }}>{m.unit}</span>
        <span style={{ fontFamily: sans, fontSize: 40, color: t.subtle }}>{m.period}</span>
      </div>
      {m.note && <div style={{ fontFamily: sans, fontSize: 30, color: t.muted, marginTop: -10, ...enter(rise(f, at(0.26)), 12) }}>{m.note}</div>}
      <div style={{ display: 'flex', gap: 44, flexWrap: 'wrap', fontFamily: sans, fontSize: 38 }}>
        {m.change1yText && (
          <span style={{ color: t['ink-2'], ...enter(rise(f, at(0.46)), 14) }}>
            1 year <span style={{ fontFamily: mono, fontWeight: 700 }}>{m.change1yText}</span>
          </span>
        )}
        <span style={{ color: t['ink-2'], ...enter(rise(f, at(0.62)), 14) }}>
          Score <span style={{ fontFamily: mono, fontWeight: 700, color: scoreColour }}>{sign(m.scoreChange)}</span> points
        </span>
      </div>
      <div style={{ marginTop: 6 }}>
        <Sparkline values={m.spark} colour={tier} width={width} height={shot.vertical ? 320 : 150} p={rise(f, at(0.2), at(0.45))} />
        <div style={{ fontFamily: sans, fontSize: 24, color: t.subtle, marginTop: 6 }}>Last 10 years</div>
      </div>
      <SourceLine kind={m.kind} source={m.sourceName} theme={t} p={rise(f, 14)} />
    </AbsoluteFill>
  );
}

function ContextScene({ c, shot }: { c: Context; shot: Shot }) {
  const f = useCurrentFrame();
  const t = shot.theme;
  const long = c.text.length > 150;
  return (
    <AbsoluteFill style={{ justifyContent: 'center', gap: 34 }}>
      <Eyebrow theme={t} p={rise(f, 2)}>{c.type === 'milestone' ? `This month · ${c.dateLabel}` : c.dateLabel}</Eyebrow>
      <div style={{ fontFamily: heading, fontWeight: 600, fontSize: shot.vertical ? (long ? 60 : 70) : long ? 62 : 74, color: t.ink, lineHeight: 1.22, ...enter(rise(f, 12, 22)) }}>{c.text}</div>
      <SourceLine kind={c.kind} source={c.sourceName} theme={t} p={rise(f, 20)} />
    </AbsoluteFill>
  );
}

function HookScene({ h, shot }: { h: Hook; shot: Shot }) {
  const f = useCurrentFrame();
  const t = shot.theme;
  // One sentence at a time, each arriving as it is spoken.
  const lines = h.text.split(/(?<=[.!?])\s+/).filter(Boolean);
  const total = lines.reduce((n, l) => n + l.length, 0);
  let seen = 0;
  return (
    <AbsoluteFill style={{ justifyContent: 'center', gap: 30 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, ...enter(rise(f, 2), 14) }}>
        <span style={{ border: `2px solid ${t['line-strong'] ?? t.line}`, color: t.ink, borderRadius: 10, padding: '4px 14px', fontSize: 26, fontWeight: 600, fontFamily: sans }}>{h.label}</span>
        <span style={{ fontSize: 26, color: t.subtle, fontFamily: sans }}>Storytelling, not measured data</span>
      </div>
      {lines.map((l, i) => {
        const start = Math.round((seen / total) * shot.frames * 0.9) + 6;
        seen += l.length;
        return (
          <div key={i} style={{ fontFamily: heading, fontWeight: i === 0 ? 600 : 700, fontSize: shot.vertical ? (i === 0 ? 62 : 72) : i === 0 ? 68 : 84, color: i === 0 ? t['ink-2'] : t.ink, lineHeight: 1.2, ...enter(rise(f, start, 20)) }}>
            {l}
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

function StoryScene({ st, shot }: { st: Story; shot: Shot }) {
  const f = useCurrentFrame();
  const t = shot.theme;
  const v = shot.vertical;
  const label: CSSProperties = { fontSize: 24, letterSpacing: 3, textTransform: 'uppercase', color: t.subtle, fontFamily: sans, fontWeight: 600 };
  const body: CSSProperties = { fontFamily: sans, fontSize: v ? 36 : 40, color: t.body ?? t['ink-2'], lineHeight: 1.35, marginTop: 8 };
  const credit = (list: { kind: string; name: string }[]) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 22px', marginTop: 12 }}>
      {list.map((s) => (
        <span key={s.name} style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
          <Badge kind={s.kind} theme={t} />
          <span style={{ fontSize: 24, color: t.subtle, fontFamily: sans }}>{s.name}</span>
        </span>
      ))}
    </div>
  );
  const home = Math.round(shot.frames * 0.5);
  return (
    <AbsoluteFill style={{ justifyContent: 'center', gap: v ? 30 : 26 }}>
      <Eyebrow theme={t} p={rise(f, 2)}>Top story · {st.areas.join(' · ')}</Eyebrow>
      <div style={{ fontFamily: heading, fontWeight: 700, fontSize: v ? 66 : 76, color: t.ink, lineHeight: 1.12, ...enter(rise(f, 10, 22)) }}>{st.headline}</div>
      <div style={enter(rise(f, 26))}>
        <div style={label}>What happened</div>
        <div style={body}>{st.whatHappened}</div>
        {credit(st.sources)}
      </div>
      <div style={enter(rise(f, home))}>
        <div style={label}>How it hits home</div>
        <div style={{ ...body, color: t.ink }}>{st.hitsHome}</div>
        {credit([st.homeSource])}
      </div>
    </AbsoluteFill>
  );
}

function Close({ data, shot }: { data: BriefProps; shot: Shot }) {
  const f = useCurrentFrame();
  const t = shot.theme;
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 30 }}>
      <div style={{ fontFamily: heading, fontWeight: 700, fontSize: shot.vertical ? 96 : 120, color: t.ink, ...enter(rise(f, 4, 22), 36) }}>Every number sourced.</div>
      <div style={{ fontFamily: mono, fontWeight: 500, fontSize: shot.vertical ? 44 : 52, color: t.accent, ...enter(rise(f, 20)) }}>{data.reportUrl}</div>
      <div style={{ fontFamily: sans, fontSize: 34, color: t.subtle, ...enter(rise(f, 30)) }}>EarthOS · Humanity&apos;s vital signs</div>
    </AbsoluteFill>
  );
}

/** The subtitle on screen at `sec`: each line of a scene gets a share of the spoken time in proportion to its length. */
/**
 * Seconds into a scene at which the character at `index` of its narration is spoken.
 * With a voice track this follows the recorded pieces; without one it assumes an even pace.
 */
export function secAt(s: Scene, index: number): number {
  const spoken = Math.max(1, s.durationSec - PAD_SEC);
  const m = s.marks;
  if (!m || m.length < 2) return (index / Math.max(1, s.narration.length)) * spoken;
  // The last mark at or before this character. Where two marks share a character (a pause between two recorded
  // pieces), that is the later one, so a cue on the first word after a pause fires when the voice resumes.
  let i = 0;
  for (let k = 0; k < m.length; k++) if (m[k][0] <= index) i = k;
  if (i >= m.length - 1) return m[m.length - 1][1];
  const [c0, t0] = m[i];
  const [c1, t1] = m[i + 1];
  return c1 === c0 ? t0 : t0 + ((index - c0) / (c1 - c0)) * (t1 - t0);
}

export function captionAt(scenes: Scene[], sec: number): string {
  const s = scenes.find((x) => sec >= x.startSec && sec < x.startSec + x.durationSec);
  if (!s || s.captions.length === 0) return '';
  const t = sec - s.startSec;
  let from = 0;
  let current = s.captions[0];
  for (const c of s.captions) {
    const at = s.narration.indexOf(c, from);
    const start = at < 0 ? from : at;
    if (secAt(s, start) > t) break;
    current = c;
    from = start + c.length;
  }
  return current;
}

/** One issue of the monthly Brief. The same component draws the landscape and the vertical cut. */
export function Brief(data: BriefProps) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = data.theme;
  const vertical = height > width;
  // Landscape: even margins. Vertical: keep everything out of the right 15% and bottom 25%, where Reels and Shorts
  // put their own buttons and captions.
  const left = vertical ? 70 : 120;
  const right = vertical ? Math.round(width * 0.15) + 8 : 120;
  const captionBottom = vertical ? Math.round(height * 0.25) + 16 : 64;
  const contentBottom = vertical ? captionBottom + 150 : 170;
  const caption = captionAt(data.scenes, frame / fps);
  const isData = (id: string) => id === 'scoreboard' || id === 'mover' || id === 'context' || id === 'story';
  const current = data.scenes.find((s) => frame / fps >= s.startSec && frame / fps < s.startSec + s.durationSec);

  return (
    <AbsoluteFill style={{ background: t.canvas, color: t.ink, fontFamily: sans }}>
      {data.audio && <Audio src={staticFile(data.audio.file)} />}

      {data.scenes.map((s) => {
        const from = Math.round(s.startSec * fps);
        const frames = Math.max(1, Math.round((s.startSec + s.durationSec) * fps) - from);
        const shot: Shot = { theme: t, vertical, frames };
        return (
          <Sequence key={s.id} from={from} durationInFrames={frames} name={s.id}>
            <SceneFrame frames={frames} left={left} right={right} top={vertical ? 150 : 120} bottom={contentBottom}>
              {s.id === 'intro' && <Intro data={data} shot={shot} />}
              {s.id === 'scoreboard' && <Scoreboard data={data} shot={shot} />}
              {s.id === 'mover' && data.mover && <MoverScene m={data.mover} shot={shot} width={width - left - right} />}
              {s.id === 'context' && data.context && <ContextScene c={data.context} shot={shot} />}
              {s.id === 'hook' && data.hook && <HookScene h={data.hook} shot={shot} />}
              {s.id === 'story' && data.story && <StoryScene st={data.story} shot={shot} />}
              {s.id === 'close' && <Close data={data} shot={shot} />}
            </SceneFrame>
          </Sequence>
        );
      })}

      {/* Top line: where this is from, and how fresh the figures are. */}
      <div style={{ position: 'absolute', top: vertical ? 70 : 54, left, right, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: 28, color: t.subtle, opacity: current && isData(current.id) ? 1 : 0 }}>
        <span style={{ fontFamily: heading, fontWeight: 700, color: t['ink-2'], fontSize: 34 }}>EarthOS</span>
        <span>{data.asOf}</span>
      </div>

      {/* Burned-in subtitles, for feeds that play without sound. */}
      {caption && (
        <div style={{ position: 'absolute', left, right, bottom: captionBottom, display: 'flex', justifyContent: 'center' }}>
          <span style={{ background: 'rgba(7, 11, 20, 0.82)', border: `2px solid ${t.line}`, borderRadius: 16, padding: '12px 26px', fontSize: vertical ? 40 : 38, lineHeight: 1.3, color: t.ink, textAlign: 'center', maxWidth: '100%' }}>
            {caption}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
}

/** Fades a scene in and out, and keeps its content clear of the top line, the subtitles and any safe zones. */
export function SceneFrame({ children, frames, left, right, top, bottom }: { children: ReactNode; frames: number; left: number; right: number; top: number; bottom: number }) {
  const f = useCurrentFrame();
  const opacity = interpolate(f, [0, 10, Math.max(11, frames - 10), Math.max(12, frames)], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity }}>
      <AbsoluteFill style={{ top, bottom, left, right, width: 'auto', height: 'auto' }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
}
