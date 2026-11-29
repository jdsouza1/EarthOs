import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Badge, PAD_SEC, SceneFrame, captionAt, clamp, enter, heading, mono, rise, sans, type Theme } from './Brief';
import type { Scene, WhyProps } from './types';

/** "Why EarthOS": the longer film. The words are the editor's approved script; figures carry their label and source. */

type Shot = { t: Theme; v: boolean; frames: number; fps: number; scene: Scene; width: number };

/** The frame at which `phrase` is spoken, assuming the voice moves through the scene's words at an even pace. */
function cue(shot: Shot, phrase: string): number {
  const i = shot.scene.narration.indexOf(phrase);
  const spoken = Math.max(1, shot.frames - PAD_SEC * shot.fps);
  return i <= 0 ? 0 : Math.round((i / shot.scene.narration.length) * spoken);
}

const big = (shot: Shot, size: number): CSSProperties => ({ fontFamily: heading, fontWeight: 700, fontSize: shot.v ? size * 0.82 : size, color: shot.t.ink, lineHeight: 1.15 });
const soft = (shot: Shot, size = 44): CSSProperties => ({ fontFamily: sans, fontSize: shot.v ? size * 0.9 : size, color: shot.t['ink-2'] ?? shot.t.ink, lineHeight: 1.35 });

function Line({ shot, at, children, style }: { shot: Shot; at: number; children: ReactNode; style: CSSProperties }) {
  const f = useCurrentFrame();
  return <div style={{ ...style, ...enter(rise(f, at, 20)) }}>{children}</div>;
}

function Credit({ kind, source, shot, at }: { kind: string; source: string; shot: Shot; at: number }) {
  const f = useCurrentFrame();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', ...enter(rise(f, at), 14) }}>
      <Badge kind={kind} theme={shot.t} />
      <span style={{ fontSize: 26, color: shot.t.subtle, fontFamily: sans }}>Source: {source}</span>
    </div>
  );
}

/**
 * A quiet room at first light: a window with light falling across the floor, a doorway, and at the end of the hall a
 * door left ajar with a warm strip of light, where someone is still asleep. `glow` 0 to 1 is how far the morning has come.
 */
function Room({ shot, size, glow }: { shot: Shot; size: number; glow: number }) {
  const t = shot.t;
  const line = t['line-strong'] ?? t.line;
  const warm = t['warning-text'];
  return (
    <svg width={size} height={size * 0.72} viewBox="0 0 500 360">
      <defs>
        <linearGradient id="spill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={warm} stopOpacity={0.3 * glow} />
          <stop offset="1" stopColor={warm} stopOpacity={0} />
        </linearGradient>
        <radialGradient id="ajar" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={warm} stopOpacity={0.5} />
          <stop offset="1" stopColor={warm} stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* walls and floor */}
      <line x1="10" y1="300" x2="490" y2="300" stroke={line} strokeWidth="3" />
      <line x1="10" y1="40" x2="10" y2="300" stroke={line} strokeWidth="2" strokeOpacity="0.5" />
      {/* light from the window, lying across the floor */}
      <polygon points="50,236 200,236 290,356 90,356" fill="url(#spill)" />
      {/* window, with a curtain drawn back */}
      <rect x="50" y="62" width="150" height="174" rx="6" fill={warm} fillOpacity={0.05 + glow * 0.32} stroke={warm} strokeOpacity={0.35 + glow * 0.65} strokeWidth="3" />
      <line x1="125" y1="62" x2="125" y2="236" stroke={warm} strokeOpacity={0.3 + glow * 0.5} strokeWidth="2" />
      <line x1="50" y1="149" x2="200" y2="149" stroke={warm} strokeOpacity={0.3 + glow * 0.5} strokeWidth="2" />
      <path d="M40 54 C 62 110, 34 170, 52 244" fill="none" stroke={line} strokeWidth="2.5" />
      <path d="M210 54 C 190 110, 216 170, 198 244" fill="none" stroke={line} strokeWidth="2.5" />
      <line x1="32" y1="54" x2="218" y2="54" stroke={line} strokeWidth="3" strokeLinecap="round" />
      {/* doorway, and the hallway running away from it */}
      <rect x="300" y="70" width="140" height="230" fill="none" stroke={line} strokeWidth="3" />
      <polyline points="300,70 346,116 346,300" fill="none" stroke={line} strokeWidth="2" />
      <polyline points="440,70 394,116 394,300" fill="none" stroke={line} strokeWidth="2" />
      <line x1="346" y1="116" x2="394" y2="116" stroke={line} strokeWidth="2" />
      {/* the door at the end of the hall, left ajar */}
      <circle cx="370" cy="215" r={34 + glow * 10} fill="url(#ajar)" opacity={0.35 + glow * 0.5} />
      <rect x="360" y="160" width="20" height="110" fill="none" stroke={line} strokeWidth="2" />
      <rect x="374" y="162" width="5" height="106" fill={warm} fillOpacity={0.45 + glow * 0.5} />
    </svg>
  );
}

/** The Earth at night, drawn as a dark disc with lights coming on. `p` 0 to 1 is how many lights are lit. */
function Planet({ shot, size, p }: { shot: Shot; size: number; p: number }) {
  const t = shot.t;
  const warm = t['warning-text'];
  const n = 190;
  // A fixed scatter inside the disc, so every render is identical. Lights gather in loose clusters, like towns.
  const lights = Array.from({ length: n }, (_, i) => {
    const a = ((i * 137.508) % 360) * (Math.PI / 180);
    const cluster = (i * 53) % 7;
    const r = Math.sqrt(((i * 61 + 17) % n) / n) * 0.9;
    const cx = 0.5 + Math.cos(a) * r * 0.5 + Math.sin(cluster * 1.7) * 0.03;
    const cy = 0.5 + Math.sin(a) * r * 0.5 + Math.cos(cluster * 2.3) * 0.03;
    return { cx: cx * 400, cy: cy * 400, size: 1.6 + ((i * 29) % 5) * 0.55, order: ((i * 37 + 11) % n) / n };
  });
  return (
    <svg width={size} height={size} viewBox="0 0 400 400">
      <defs>
        <radialGradient id="night" cx="0.38" cy="0.34" r="0.75">
          <stop offset="0" stopColor={t.surface} />
          <stop offset="1" stopColor={t.canvas} />
        </radialGradient>
        <clipPath id="disc">
          <circle cx="200" cy="200" r="182" />
        </clipPath>
      </defs>
      <circle cx="200" cy="200" r="192" fill="none" stroke={t.accent} strokeOpacity="0.18" strokeWidth="10" />
      <circle cx="200" cy="200" r="182" fill="url(#night)" stroke={t.accent} strokeOpacity="0.7" strokeWidth="2.5" />
      <g clipPath="url(#disc)">
        {lights.map((l, i) => (
          <circle key={i} cx={l.cx} cy={l.cy} r={l.size} fill={warm} fillOpacity={interpolate(p, [l.order * 0.85, l.order * 0.85 + 0.15], [0, 0.9], clamp)} />
        ))}
      </g>
    </svg>
  );
}

function Home({ shot }: { shot: Shot }) {
  const f = useCurrentFrame();
  const glow = interpolate(f, [0, shot.frames * 0.6], [0.1, 1], clamp);
  const qs = ['Are they safe?', 'Are they well?', 'What does today hold?'];
  return (
    <AbsoluteFill style={{ flexDirection: shot.v ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: shot.v ? 50 : 90 }}>
      <div style={{ opacity: rise(f, 0, 40) }}>
        <Room shot={shot} size={shot.v ? 760 : 820} glow={glow} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, flex: shot.v ? undefined : 1 }}>
        <Line shot={shot} at={4} style={soft(shot)}>You wake up. The house is quiet.</Line>
        {qs.map((q) => (
          <Line key={q} shot={shot} at={cue(shot, q)} style={big(shot, 68)}>
            {q}
          </Line>
        ))}
        <Line shot={shot} at={cue(shot, 'This film is about')} style={{ ...soft(shot, 40), color: shot.t.accent, marginTop: 14 }}>
          What it takes to keep answering yes.
        </Line>
      </div>
    </AbsoluteFill>
  );
}

/** Many windows lighting up one after another. `p` 0 to 1 is how many are lit. */
function Windows({ shot, p, width }: { shot: Shot; p: number; width: number }) {
  const cols = shot.v ? 9 : 16;
  const rows = shot.v ? 7 : 5;
  const n = cols * rows;
  const cell = width / cols;
  const warm = shot.t['warning-text'];
  // A fixed scatter, so the same windows light in the same order on every render.
  const order = (i: number) => ((i * 37 + 11) % n) / n;
  return (
    <svg width={width} height={cell * rows} viewBox={`0 0 ${width} ${cell * rows}`}>
      {Array.from({ length: n }, (_, i) => {
        const lit = interpolate(p, [order(i) * 0.9, order(i) * 0.9 + 0.1], [0, 1], clamp);
        return <rect key={i} x={(i % cols) * cell + cell * 0.25} y={Math.floor(i / cols) * cell + cell * 0.2} width={cell * 0.5} height={cell * 0.6} rx={4} fill={warm} fillOpacity={0.06 + lit * 0.6} />;
      })}
    </svg>
  );
}

function Everyone({ shot, data }: { shot: Shot; data: WhyProps }) {
  const f = useCurrentFrame();
  const t = shot.t;
  const ask = cue(shot, 'Underneath them');
  const fact = cue(shot, 'More than ninety-nine');
  const stay = cue(shot, 'Staying is not');
  const side = cue(shot, 'And on that one goal');
  // Three beats: the windows of every home, then the whole planet and its question, then the fact that answers it.
  const windows = interpolate(f, [0, ask - 10], [0.02, 1], clamp);
  const beat1 = interpolate(f, [ask - 14, ask + 2], [1, 0], clamp);
  const beat2 = interpolate(f, [ask - 4, ask + 14, fact - 14, fact], [0, 1, 1, 0], clamp);
  const beat3 = interpolate(f, [fact - 4, fact + 10], [0, 1], clamp);
  const lights = interpolate(f, [ask, fact - 20], [0.25, 1], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: 'center', gap: 36, opacity: beat1, transform: `scale(${interpolate(f, [ask - 14, ask + 2], [1, 0.82], clamp)})` }}>
        <Line shot={shot} at={4} style={soft(shot, 46)}>
          In every home, in every country
        </Line>
        <Windows shot={shot} p={windows} width={shot.width} />
      </AbsoluteFill>
      <AbsoluteFill style={{ flexDirection: shot.v ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: shot.v ? 50 : 90, opacity: beat2 }}>
        <div style={{ transform: `scale(${interpolate(f, [ask - 4, ask + 30], [0.86, 1], clamp)})` }}>
          <Planet shot={shot} size={shot.v ? 620 : 600} p={lights} />
        </div>
        <div style={{ flex: shot.v ? undefined : 1, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Line shot={shot} at={ask + 6} style={soft(shot, 44)}>
            The oldest question there is
          </Line>
          <Line shot={shot} at={cue(shot, 'will we still be here')} style={big(shot, 92)}>
            Will we still be here tomorrow?
          </Line>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: 'center', gap: 26, opacity: beat3 }}>
        <div style={{ fontFamily: mono, fontWeight: 700, fontSize: shot.v ? 150 : 190, color: t.ink, lineHeight: 1, ...enter(rise(f, fact, 24)) }}>More than 99%</div>
        <Line shot={shot} at={fact + 10} style={soft(shot, 52)}>
          of all species that ever lived are extinct
        </Line>
        <Credit kind={data.species.kind} source={data.species.sourceName} shot={shot} at={fact + 16} />
        <Line shot={shot} at={stay} style={{ ...big(shot, 60), marginTop: 26 }}>
          Staying is not the default.
        </Line>
        <Line shot={shot} at={side} style={{ ...soft(shot, 44), color: t.accent }}>
          On that one goal, everyone is on the same side.
        </Line>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function Pieces({ shot }: { shot: Shot }) {
  const f = useCurrentFrame();
  const t = shot.t;
  const words = ['a headline', 'a price', 'a storm'];
  const start = cue(shot, 'We each see');
  const join = cue(shot, 'No team can plan');
  const together = rise(f, join, 30);
  const tilt = [-7, 5, -4];
  const drift = [-1, 0, 1];
  return (
    <AbsoluteFill style={{ justifyContent: 'center', gap: 50 }}>
      <Line shot={shot} at={4} style={big(shot, 72)}>
        Why doesn&apos;t it feel that way?
      </Line>
      <Line shot={shot} at={cue(shot, 'Because none of us')} style={soft(shot, 48)}>
        None of us can see the whole picture.
      </Line>
      <div style={{ display: 'flex', flexDirection: shot.v ? 'column' : 'row', gap: 30, alignItems: 'center' }}>
        {words.map((w, i) => {
          const p = rise(f, start + i * 14, 20);
          const apart = (1 - together) * interpolate(f, [start, join], [0, 1], clamp);
          return (
            <div
              key={w}
              style={{
                flex: shot.v ? undefined : 1,
                width: shot.v ? '80%' : undefined,
                background: t.surface,
                border: `2px solid ${t.line}`,
                borderRadius: 22,
                padding: shot.v ? '34px 30px' : '54px 30px',
                textAlign: 'center',
                fontFamily: heading,
                fontWeight: 600,
                fontSize: 54,
                color: t.ink,
                opacity: p,
                transform: `translate(${drift[i] * apart * (shot.v ? 40 : 26)}px, ${(1 - p) * 30 + (i - 1) * apart * 14}px) rotate(${tilt[i] * (1 - together)}deg)`,
              }}
            >
              {w}
            </div>
          );
        })}
      </div>
      <Line shot={shot} at={join + 10} style={{ ...soft(shot, 46), color: t.accent }}>
        No team can plan without a shared view of the score.
      </Line>
    </AbsoluteFill>
  );
}

function Answer({ shot, data }: { shot: Shot; data: WhyProps }) {
  const f = useCurrentFrame();
  const t = shot.t;
  const labels = cue(shot, 'Every number is sourced');
  const noSide = cue(shot, 'It takes no side');
  const rows = shot.v ? [data.areas.slice(0, 2), data.areas.slice(2)] : [data.areas];
  return (
    <AbsoluteFill style={{ justifyContent: 'center', gap: 28 }}>
      <Line shot={shot} at={2} style={big(shot, 64)}>
        EarthOS: the shared view
      </Line>
      {!shot.v && (
        <Line shot={shot} at={cue(shot, 'It asks four questions')} style={soft(shot, 44)}>
          Four questions, asked for all of us the way you ask them for your family.
        </Line>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        {rows.map((row, r) => (
          <div key={r} style={{ display: 'flex', gap: 22 }}>
            {row.map((a) => {
              const at = cue(shot, a.question);
              const p = rise(f, at, 20);
              const tier = t[`tier-${a.id}`] ?? t.accent;
              // The scores stay hidden until the voice reaches them, so a card never shows a false "0".
              const scoreAt = cue(shot, 'Each one gets a score');
              const shown = Math.round(a.score * rise(f, scoreAt, 30));
              return (
                <div key={a.id} style={{ flex: 1, minWidth: 0, background: t.surface, border: `2px solid ${t.line}`, borderTop: `6px solid ${tier}`, borderRadius: 22, padding: shot.v ? '20px 22px 18px' : '26px 26px 22px', display: 'flex', flexDirection: 'column', ...enter(p) }}>
                  <div style={{ fontFamily: heading, fontWeight: 600, fontSize: shot.v ? 36 : 38, color: t.ink, lineHeight: 1.2, minHeight: shot.v ? 132 : 140 }}>{a.question}</div>
                  <div style={{ fontFamily: mono, fontWeight: 700, fontSize: shot.v ? 104 : 150, color: tier, lineHeight: 1, opacity: rise(f, scoreAt, 8) }}>{shown}</div>
                  <div style={{ fontFamily: sans, fontSize: shot.v ? 24 : 26, color: t.subtle, marginTop: 8, opacity: rise(f, scoreAt, 8) }}>{a.name} · out of 100</div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', ...enter(rise(f, labels), 14) }}>
        <Badge kind="Measured" theme={t} />
        <Badge kind="Modelled" theme={t} />
        <Badge kind="Expert judgement" theme={t} />
        <span style={{ fontFamily: sans, fontSize: 30, color: t['ink-2'] ?? t.ink }}>Every number links to its source.</span>
      </div>
      <Line shot={shot} at={noSide} style={{ ...soft(shot, 34), color: t.subtle }}>
        {shot.v ? 'Takes no side. Scores are an EarthOS calculation from measured indicators.' : 'Takes no side. Shows where we stand, what is moving, and who can act. Scores are an EarthOS calculation from measured indicators.'}
      </Line>
    </AbsoluteFill>
  );
}

function Proof({ shot, data }: { shot: Shot; data: WhyProps }) {
  const f = useCurrentFrame();
  const t = shot.t;
  const cues = ['Smallpox killed', 'Nearly ninety-nine', 'Leaded petrol'];
  const how = cue(shot, 'People agreed');
  return (
    <AbsoluteFill style={{ justifyContent: 'center', gap: 28 }}>
      <Line shot={shot} at={4} style={soft(shot, 48)}>
        Can the world really pull together like that?
      </Line>
      <Line shot={shot} at={cue(shot, 'We have done this before')} style={big(shot, 76)}>
        We have done this before.
      </Line>
      <div style={{ display: 'flex', flexDirection: shot.v ? 'column' : 'row', gap: 22 }}>
        {data.proof.map((p, i) => (
          <div key={p.id} style={{ flex: 1, minWidth: 0, background: t.surface, border: `2px solid ${t.line}`, borderTop: `6px solid ${t.good}`, borderRadius: 22, padding: shot.v ? '18px 24px' : '26px 26px 24px', display: 'flex', flexDirection: 'column', gap: shot.v ? 8 : 12, ...enter(rise(f, cue(shot, cues[i]), 20)) }}>
            <div style={{ fontFamily: sans, fontWeight: 600, fontSize: shot.v ? 30 : 34, color: t.good }}>{p.title}</div>
            <div style={{ fontFamily: heading, fontWeight: 700, fontSize: shot.v ? 40 : 54, color: t.ink, lineHeight: 1.15, minHeight: shot.v ? undefined : 190 }}>{p.headline}</div>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginTop: 4 }}>
              <Badge kind={p.kind} theme={t} />
              <span style={{ fontSize: shot.v ? 22 : 26, color: t.subtle, fontFamily: sans, lineHeight: 1.3 }}>{p.sourceName}</span>
            </div>
          </div>
        ))}
      </div>
      <Line shot={shot} at={how} style={{ ...soft(shot, 44), color: t.accent }}>
        A measurement. A target. And people who kept going.
      </Line>
    </AbsoluteFill>
  );
}

function Team({ shot, data }: { shot: Shot; data: WhyProps }) {
  const f = useCurrentFrame();
  const t = shot.t;
  const ask = cue(shot, 'So here is the ask');
  const home = cue(shot, 'Tomorrow morning');
  const fade = (from: number, to: number) => interpolate(f, [from, from + 12, to - 12, to], [0, 1, 1, 0], clamp);
  // Two steps, in the order they are spoken: see it, then share it with one person.
  const asks = [
    ['Go and see the score', 'See the score.', `${data.address} · it takes a minute`],
    ['Then send this', 'Send this to one person you love.', ''],
  ];
  return (
    <AbsoluteFill>
      {/* His words: one team, beside the whole planet. */}
      <AbsoluteFill style={{ flexDirection: shot.v ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: shot.v ? 40 : 80, opacity: fade(0, ask) }}>
        <div style={{ opacity: rise(f, 2, 30) }}>
          <Planet shot={shot} size={shot.v ? 380 : 560} p={1} />
        </div>
        <div style={{ flex: shot.v ? undefined : 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {['One planet.', 'One team.', 'Team Human.'].map((l, i) => (
            <Line key={l} shot={shot} at={cue(shot, l)} style={{ ...big(shot, i === 2 ? (shot.v ? 124 : 140) : shot.v ? 92 : 100), color: i === 2 ? t.accent : t.ink }}>
              {l}
            </Line>
          ))}
          <Line shot={shot} at={cue(shot, 'To protect our families')} style={{ ...soft(shot, 44), marginTop: 26 }}>
            To protect our families, we have to protect our home.
          </Line>
          <Line shot={shot} at={cue(shot, 'That means learning')} style={soft(shot, 44)}>
            Learn to get along. Make progress on the problems we share.
          </Line>
          <Line shot={shot} at={cue(shot, 'None of us can sit')} style={{ ...soft(shot, 44), color: t.accent }}>
            They reach us all.
          </Line>
        </div>
      </AbsoluteFill>

      {/* The ask. */}
      <AbsoluteFill style={{ justifyContent: 'center', gap: 22, opacity: fade(ask, home) }}>
        <div style={{ fontSize: 30, letterSpacing: 4, textTransform: 'uppercase', color: t.accent, fontFamily: sans, fontWeight: 600 }}>The ask</div>
        {asks.map(([at, text, note], i) => (
          <Line key={text} shot={shot} at={cue(shot, at)} style={{ ...big(shot, 84), marginTop: i ? 26 : 0 }}>
            <span style={{ fontFamily: mono, color: t.accent, marginRight: 28 }}>{i + 1}</span>
            {text}
            {note && <span style={{ display: 'block', fontFamily: mono, fontWeight: 500, fontSize: shot.v ? 34 : 40, color: t.subtle, marginTop: 10, marginLeft: shot.v ? 0 : 78 }}>{note}</span>}
          </Line>
        ))}
      </AbsoluteFill>

      {/* The way home, the opening in reverse: every window, then the one quiet house. */}
      <AbsoluteFill style={{ justifyContent: 'center', opacity: interpolate(f, [home - 6, home + 8, home + 34, home + 48], [0, 1, 1, 0], clamp), transform: `scale(${interpolate(f, [home, home + 48], [1, 1.25], clamp)})` }}>
        <Windows shot={shot} p={1} width={shot.width} />
      </AbsoluteFill>
      <AbsoluteFill style={{ flexDirection: shot.v ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: shot.v ? 50 : 90, opacity: interpolate(f, [home + 38, home + 56], [0, 1], clamp) }}>
        <Room shot={shot} size={shot.v ? 760 : 820} glow={interpolate(f, [home, shot.frames], [0.35, 1], clamp)} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, flex: shot.v ? undefined : 1 }}>
          <Line shot={shot} at={Math.max(cue(shot, 'Are they safe?'), home + 50)} style={soft(shot, 52)}>
            Are they safe? Are they well?
          </Line>
          <Line shot={shot} at={cue(shot, "Let's keep answering yes")} style={big(shot, 92)}>
            Let&apos;s keep answering yes.
          </Line>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function End({ shot, data }: { shot: Shot; data: WhyProps }) {
  const f = useCurrentFrame();
  const t = shot.t;
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 28 }}>
      <div style={{ ...big(shot, 150), color: t.accent, ...enter(rise(f, 2, 24), 36) }}>Team Human</div>
      <div style={{ fontFamily: mono, fontWeight: 500, fontSize: shot.v ? 44 : 52, color: t.ink, ...enter(rise(f, 14)) }}>{data.address}</div>
      <div style={{ fontFamily: sans, fontSize: 34, color: t.subtle, ...enter(rise(f, 24)) }}>EarthOS · Humanity&apos;s vital signs</div>
    </AbsoluteFill>
  );
}

export function Why(data: WhyProps) {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = data.theme;
  const v = height > width;
  // Same margins and safe zones as the monthly Brief video.
  const left = v ? 70 : 120;
  const right = v ? Math.round(width * 0.15) + 8 : 120;
  const captionBottom = v ? Math.round(height * 0.25) + 16 : 64;
  const contentBottom = v ? captionBottom + 150 : 170;
  const sec = frame / fps;
  const caption = captionAt(data.scenes, sec);
  const current = data.scenes.find((s) => sec >= s.startSec && sec < s.startSec + s.durationSec);
  // Storytelling scenes carry the editor's tag; the scenes with figures carry the date of the scores.
  const tag = !current || current.id === 'end' ? '' : current.id === 'answer' ? data.asOf : current.id === 'proof' ? '' : data.voiceTag;

  return (
    <AbsoluteFill style={{ background: t.canvas, color: t.ink, fontFamily: sans }}>
      {data.audio && <Audio src={staticFile(data.audio.file)} />}

      {data.scenes.map((s) => {
        const from = Math.round(s.startSec * fps);
        const frames = Math.max(1, Math.round((s.startSec + s.durationSec) * fps) - from);
        const shot: Shot = { t, v, frames, fps, scene: s, width: width - left - right };
        return (
          <Sequence key={s.id} from={from} durationInFrames={frames} name={s.id}>
            <SceneFrame frames={frames} left={left} right={right} top={v ? 150 : 120} bottom={contentBottom}>
              {s.id === 'home' && <Home shot={shot} />}
              {s.id === 'everyone' && <Everyone shot={shot} data={data} />}
              {s.id === 'pieces' && <Pieces shot={shot} />}
              {s.id === 'answer' && <Answer shot={shot} data={data} />}
              {s.id === 'proof' && <Proof shot={shot} data={data} />}
              {s.id === 'team' && <Team shot={shot} data={data} />}
              {s.id === 'end' && <End shot={shot} data={data} />}
            </SceneFrame>
          </Sequence>
        );
      })}

      <div style={{ position: 'absolute', top: v ? 70 : 54, left, right, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: 26, color: t.subtle, opacity: current && current.id !== 'end' ? 1 : 0 }}>
        <span style={{ fontFamily: heading, fontWeight: 700, color: t['ink-2'] ?? t.ink, fontSize: 34 }}>EarthOS</span>
        <span>{tag}</span>
      </div>

      {caption && (
        <div style={{ position: 'absolute', left, right, bottom: captionBottom, display: 'flex', justifyContent: 'center' }}>
          <span style={{ background: 'rgba(7, 11, 20, 0.82)', border: `2px solid ${t.line}`, borderRadius: 16, padding: '12px 26px', fontSize: v ? 40 : 38, lineHeight: 1.3, color: t.ink, textAlign: 'center', maxWidth: '100%' }}>{caption}</span>
        </div>
      )}
    </AbsoluteFill>
  );
}
