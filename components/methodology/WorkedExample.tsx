import { ChevronDown } from 'lucide-react';
import { getDashboardData } from '@/lib/data';
import { formatValue } from '@/lib/format';
import { explainTier, type WorkedIndicator } from '@/lib/scores';
import type { TierId } from '@/lib/types';

const whole = (x: number) => Math.round(x).toString();
const one = (x: number) => (Math.round(x * 10) / 10).toString().replace('-', '−');

/** The arithmetic for one indicator, in plain steps, from the same numbers the score is computed from. */
function Working({ i }: { i: WorkedIndicator }) {
  const d = i.detail;
  if (d.basis === 'target') {
    const span = Math.abs(d.from - d.target);
    const covered = (d.target < d.from ? d.from - d.now : d.now - d.from);
    return (
      <>
        <li>
          Start: {formatValue(d.from)} in {d.fromYear}. Target: {formatValue(d.target)}. Now: {formatValue(d.now)} ({d.nowYear}).
        </li>
        <li>
          Distance from start to target: {formatValue(span)}. Covered so far: {formatValue(covered)}.
        </li>
        <li>
          {formatValue(covered)} ÷ {formatValue(span)} = {one(i.score)}%{covered < 0 ? ', which is below zero, so the score is 0' : ''}.
        </li>
      </>
    );
  }
  if (d.basis === 'limit') {
    return (
      <>
        <li>
          Limit: {formatValue(d.limit)}. Level now: {formatValue(d.level)}.
        </li>
        <li>
          Room left: 1 − ({formatValue(d.level)} ÷ {formatValue(d.limit)}) = {one(i.score)}%.
        </li>
      </>
    );
  }
  const up = d.pctChange >= 0;
  const good = d.better === 'higher' ? up : !up;
  const raw = 50 + (good ? 1 : -1) * Math.abs(d.pctChange) * d.pointsPerPct;
  return (
    <>
      <li>
        {formatValue(d.then)} in {d.thenYear}. {formatValue(d.now)} in {d.nowYear}. That is {one(Math.abs(d.pctChange))}% {up ? 'higher' : 'lower'}, and {d.better} is better.
      </li>
      <li>
        50 {good ? '+' : '−'} ({one(Math.abs(d.pctChange))} × {d.pointsPerPct}) = {one(raw)}
        {raw < 0 ? ', which is below zero, so the score is 0' : raw > 100 ? ', which is above 100, so the score is 100' : ''}.
      </li>
    </>
  );
}

const BASIS: Record<WorkedIndicator['detail']['basis'], string> = { target: 'official target', limit: 'limit', trend: '10-year trend' };

/**
 * A worked example on the Methodology page: one area's score taken apart, indicator by indicator.
 * It is computed at build time from the live data, so it always matches the Dashboard.
 */
export async function WorkedExample({ tierId }: { tierId: TierId }) {
  const [ex, data] = await Promise.all([explainTier(tierId), getDashboardData()]);
  const tier = data.tiers.find((t) => t.id === tierId);
  if (!ex || ex.mean === null || !tier) return null;
  return (
    <details id="worked-example" className="group scroll-mt-24 border-t border-line">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 py-3.5 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-col">
          <h3 className="text-[15px] font-semibold text-ink">
            Worked example: {tier.name} = {whole(ex.mean)}
          </h3>
          <span className="text-sm text-muted">One score taken apart, step by step, from the live data.</span>
        </span>
        <ChevronDown size={16} className="mt-1 shrink-0 text-subtle transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      {/* A link straight to this example (…/methodology#worked-example) opens it on arrival. */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            "(function(){function o(){if(location.hash==='#worked-example'){var d=document.getElementById('worked-example');if(d){d.open=true;d.scrollIntoView()}}}o();addEventListener('hashchange',o)})()",
        }}
      />
      <p className="max-w-3xl text-sm text-muted">
        This is the live calculation behind the {tier.name} score on the Dashboard. Score each indicator, then take the plain average. The raw figures come from the sources named; the score is
        EarthOS&apos;s own calculation.
      </p>
      <ol className="mt-3 grid gap-3 md:grid-cols-2">
        {ex.indicators.map((i, n) => (
          <li key={i.id} className="card p-4">
            <p className="text-sm font-semibold text-ink">
              {n + 1}. {i.name}: {whole(i.score)} <span className="font-normal text-subtle">({BASIS[i.detail.basis]})</span>
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
              <Working i={i} />
            </ul>
            <p className="mt-2 text-xs text-subtle">
              In {i.unit}. Source:{' '}
              <a href={i.sourceUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                {i.source}
              </a>
            </p>
          </li>
        ))}
      </ol>
      <p className="mb-4 mt-3 text-sm text-body">
        <span className="font-semibold text-ink">Average:</span> ({ex.indicators.map((i) => one(i.score)).join(' + ')}) ÷ {ex.indicators.length} = {one(ex.mean)}, shown as{' '}
        <span className="font-semibold text-ink">{whole(ex.mean)}</span>.
        {tier.range && (
          <>
            {' '}
            Under other reasonable scoring choices it would fall between {whole(tier.range[0])} and {whole(tier.range[1])}.
          </>
        )}
      </p>
    </details>
  );
}
