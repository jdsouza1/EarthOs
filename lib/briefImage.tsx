import { ImageResponse } from 'next/og';
import type { BriefData } from './brief';
import { issueLabel } from './brief';
import { dark } from './tokens';
import { SITE_URL } from './site';

const ORDER = ['existential', 'systemic', 'tech', 'flourishing'];
const signed = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${Math.abs(d)}` : '0');

/** 1200 × 630 summary card for one issue of the Brief: the link preview and the "Download summary card" button. */
export function briefImage(b: BriefData, prev: BriefData | null) {
  const before = new Map(prev?.tiers.map((t) => [t.id, t.score]));
  const prevMonth = prev ? issueLabel(prev.key).split(' ')[0] : '';
  const tiers = [...b.tiers].sort((x, y) => ORDER.indexOf(x.id) - ORDER.indexOf(y.id));
  const top = b.movers?.[0];
  const tierColor = (id: string) => dark[`tier-${id}` as keyof typeof dark] ?? dark.ink;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: dark.canvas, padding: '52px 72px', color: dark.ink }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ display: 'flex', fontSize: 44, fontWeight: 700, color: dark.ink }}>{`The Brief · ${b.issueLabel}`}</span>
          <span style={{ display: 'flex', fontSize: 30, color: dark.subtle }}>EarthOS</span>
        </div>
        <div style={{ display: 'flex', fontSize: 26, color: dark.muted, marginTop: 8 }}>Humanity&apos;s vital signs. Four area scores, 0 to 100.</div>

        <div style={{ display: 'flex', gap: 20, marginTop: 36 }}>
          {tiers.map((t) => {
            const change = before.has(t.id) ? `${signed(t.score - before.get(t.id)!)} vs ${prevMonth}` : t.yearAgo ? `${signed(t.score - t.yearAgo.score)} vs ${t.yearAgo.year}` : '';
            return (
              <div key={t.id} style={{ display: 'flex', flexDirection: 'column', flex: 1, border: `2px solid ${dark.line}`, borderRadius: 16, background: dark.surface, padding: '20px 22px' }}>
                <span style={{ display: 'flex', fontSize: 22, fontWeight: 700, color: tierColor(t.id), height: 58 }}>{t.name}</span>
                <span style={{ display: 'flex', fontSize: 96, fontWeight: 700, lineHeight: 1, marginTop: 6 }}>{String(t.score)}</span>
                <span style={{ display: 'flex', fontSize: 22, color: dark['ink-2'], marginTop: 12 }}>{change}</span>
                <span style={{ display: 'flex', fontSize: 20, color: dark.subtle, marginTop: 4 }}>{`${t.status} over 5 years`}</span>
              </div>
            );
          })}
        </div>

        {top && (
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 30 }}>
            <span style={{ display: 'flex', fontSize: 28, color: dark['ink-2'] }}>
              {`Biggest mover in a year: ${top.name}, ${top.valueText} ${top.unit} (${top.period})${top.change1yText ? `, 1 year ${top.change1yText}` : ''}`}
            </span>
            <span style={{ display: 'flex', fontSize: 20, color: dark.subtle, marginTop: 4 }}>{`Measured. Source: ${top.sourceName}`}</span>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, color: dark.subtle, marginTop: 'auto' }}>
          <span style={{ display: 'flex' }}>{`${SITE_URL.replace('https://', '')}/report`}</span>
          <span style={{ display: 'flex' }}>{`Data downloaded ${b.issued} · every number sourced`}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=3600' } },
  );
}
