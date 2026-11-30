import Link from 'next/link';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import type { BriefData, BriefTimeline, Mover } from '@/lib/brief';
import { issueLabel } from '@/lib/brief';
import { getAreaQuestions } from '@/lib/data';
import { sparkPath } from '@/lib/embed';
import { KindBadge } from '@/components/ui/KindBadge';

/** Dashboard order, not best-first, so the strip reads the same every month. */
export const AREA_ORDER = ['existential', 'systemic', 'tech', 'flourishing'];
const AREA_TEXT: Record<string, string> = {
  existential: 'text-tier-existential',
  systemic: 'text-tier-systemic',
  tech: 'text-tier-tech',
  flourishing: 'text-tier-flourishing',
};
const AREA_STROKE: Record<string, string> = {
  existential: 'stroke-tier-existential fill-tier-existential',
  systemic: 'stroke-tier-systemic fill-tier-systemic',
  tech: 'stroke-tier-tech fill-tier-tech',
  flourishing: 'stroke-tier-flourishing fill-tier-flourishing',
};

export const signed = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${Math.abs(d)}` : '0');
export const inOrder = <T extends { id: string }>(tiers: T[]) => [...tiers].sort((a, b) => AREA_ORDER.indexOf(a.id) - AREA_ORDER.indexOf(b.id));

function Delta({ d, label }: { d: number; label: string }) {
  const Icon = d > 0 ? ArrowUp : d < 0 ? ArrowDown : Minus;
  const tone = d > 0 ? 'border-good-line bg-good-bg/40 text-good' : d < 0 ? 'border-critical-line bg-critical-bg/40 text-critical' : 'border-line text-muted';
  return (
    <span className={`inline-flex w-fit items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-xs ${tone}`}>
      <Icon size={12} aria-hidden="true" />
      {signed(d)} <span className="font-sans">{label}</span>
    </span>
  );
}

/** The four area scores with the change since the last saved issue and since a year earlier. */
export async function Scoreboard({ b, prev }: { b: BriefData; prev: BriefData | null }) {
  const questions = await getAreaQuestions();
  const before = new Map(prev?.tiers.map((t) => [t.id, t.score]));
  const prevMonth = prev ? issueLabel(prev.key).split(' ')[0] : '';
  return (
    <section aria-label={`Area scores, ${b.issueLabel}`} className="flex flex-col gap-2">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {inOrder(b.tiers).map((t) => (
          <li key={t.id} className="card flex flex-col gap-1.5 p-3">
            <span className={`text-xs font-semibold leading-snug ${AREA_TEXT[t.id] ?? 'text-ink-2'}`}>{t.name}</span>
            {questions[t.id] && <span className="text-sm font-semibold leading-snug text-ink">{questions[t.id]}</span>}
            <span className="font-mono text-4xl font-bold leading-none text-ink">{t.score}</span>
            {before.has(t.id) ? <Delta d={t.score - before.get(t.id)!} label={`vs ${prevMonth}`} /> : <span className="text-xs text-subtle" title="Month-on-month change starts with the next issue.">First issue</span>}
            {t.yearAgo && <Delta d={t.score - t.yearAgo.score} label={`vs ${t.yearAgo.year}`} />}
            <span className="text-xs text-muted">{t.status} over 5 years</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-subtle">
        Scores run 0 to 100 and are an EarthOS calculation from measured indicators, not a forecast.{' '}
        <Link href="/methodology#scoring" className="underline underline-offset-2 hover:text-accent">
          How they are worked out
        </Link>
        .
      </p>
    </section>
  );
}

function MoverCard({ m }: { m: Mover }) {
  const { line, area } = sparkPath(m.spark.map((value) => ({ value })), 240, 48);
  const Icon = m.scoreChange > 0 ? ArrowUp : ArrowDown;
  return (
    <li className="card flex flex-col gap-2 p-3">
      <h3 className="text-sm font-bold leading-snug text-ink-2">{m.name}</h3>
      <p className="leading-tight">
        <span className={`font-mono text-2xl font-bold ${AREA_TEXT[m.tierId] ?? 'text-ink'}`}>{m.valueText}</span> <span className="text-xs text-muted">{m.unit}</span>
        <span className="block text-xs text-subtle">
          {m.period}
          {m.change1yText ? ` · 1 year ${m.change1yText}` : ''}
        </span>
      </p>
      {line && (
        <svg viewBox="0 0 240 48" preserveAspectRatio="none" className={`h-12 w-full ${AREA_STROKE[m.tierId] ?? ''}`} role="img" aria-label={`${m.name}, last 10 years`}>
          <path d={area} stroke="none" fillOpacity="0.14" />
          <path d={line} fill="none" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      <span className="inline-flex w-fit items-center gap-1 rounded border border-line px-1.5 py-0.5 text-xs text-body">
        <Icon size={12} aria-hidden="true" />
        Score <span className="font-mono">{signed(m.scoreChange)}</span> in a year
      </span>
      <p className="text-xs leading-relaxed">
        <KindBadge kind="measured" />{' '}
        <a href={m.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
          {m.sourceName}
        </a>
      </p>
      <Link href={`/data?card=${m.id}#embed`} className="mt-auto text-xs text-subtle underline underline-offset-2 hover:text-accent print:hidden">
        Share this card
      </Link>
    </li>
  );
}

export function MoverCards({ movers }: { movers: Mover[] }) {
  return (
    <>
      <ul className="grid gap-2 sm:grid-cols-3">
        {movers.map((m) => (
          <MoverCard key={m.id} m={m} />
        ))}
      </ul>
      <p className="text-sm text-subtle">
        Ranked by how far each indicator&apos;s score moved in a year. The score tracks distance to an official target or the 10-year trend, so it can rise while the
        reading itself is still going the wrong way, only more slowly. Charts show the last 10 years.
      </p>
    </>
  );
}

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Real-world milestones and EarthOS's own updates for the month, in date order. */
export function MonthTimeline({ t }: { t: BriefTimeline }) {
  const rows = [
    ...t.milestones.map((m) => ({ key: `m-${m.dateIso}-${m.sourceUrl}`, sort: m.dateIso, m, u: null })),
    ...t.updates.map((u, i) => ({ key: `u-${i}`, sort: u.date, m: null, u })),
  ].sort((a, b) => a.sort.localeCompare(b.sort));
  return (
    <>
      <ol className="flex flex-col">
        {rows.map(({ key, m, u }) => (
          <li key={key} className="grid grid-cols-[4.5rem_1fr] gap-3 border-t border-line py-2.5 first:border-t-0">
            <span className="font-mono text-xs leading-6 text-subtle">{m ? m.label.replace(/ \d{4}$/, '') : DAY.format(new Date(u!.date))}</span>
            {m ? (
              <p className="text-sm text-body">
                <span className="text-xs uppercase tracking-widest text-subtle">{m.topicLabel} · </span>
                {m.text} <KindBadge kind={m.confidence} />{' '}
                <a href={m.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-accent hover:underline">
                  {m.sourceName}
                </a>
              </p>
            ) : (
              <p className="text-sm text-body">
                <span className="text-xs uppercase tracking-widest text-subtle">EarthOS {u!.type} · </span>
                {u!.title}
              </p>
            )}
          </li>
        ))}
      </ol>
      <p className="text-sm text-subtle">
        World events are from the timelines on the <Link href="/policies" className="underline underline-offset-2 hover:text-accent">Policies</Link> pages.
        {t.moreUpdates > 0 && (
          <>
            {' '}
            {t.moreUpdates} more site and data notes this month are in the{' '}
            <Link href="/changelog" className="underline underline-offset-2 hover:text-accent">change log</Link>.
          </>
        )}
      </p>
    </>
  );
}
