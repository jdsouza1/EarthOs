import { ChevronDown } from 'lucide-react';
import { formatDay } from '@/lib/refresh';
import { getLatestSpotCheck, type SpotVerdict } from '@/lib/spotCheck';

const LABEL: Record<SpotVerdict, { text: string; cls: string }> = {
  match: { text: 'Matched', cls: 'border-good-line bg-good-bg/40 text-good' },
  mismatch: { text: 'Under review', cls: 'border-critical-line bg-critical-bg/40 text-critical' },
  unclear: { text: 'Could not be checked', cls: 'border-line-strong text-subtle' },
};

/**
 * The latest monthly spot check, on the Methodology page. Rendered only once a check has run.
 * A figure that did not match is shown as "under review": the check reports, a person decides.
 */
export async function SpotCheck() {
  const run = await getLatestSpotCheck();
  if (!run) return null;
  const n = run.items.length;
  return (
    <details id="spot-check" className="group scroll-mt-24 border-t border-line">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 py-3.5 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-col">
          <h3 className="text-[15px] font-semibold text-ink">
            Monthly spot check: {run.matched} of {n} matched
          </h3>
          <span className="text-sm text-muted">
            {formatDay(run.checkedAt)}. A second AI reads the source files.
            {run.mismatched > 0 && ` ${run.mismatched} under review.`}
            {run.unclear > 0 && ` ${run.unclear} could not be checked.`}
          </span>
        </span>
        <ChevronDown size={16} className="mt-1 shrink-0 text-subtle transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <p className="max-w-3xl text-sm text-muted">
        Each month {n} of the live indicators are picked at random. For each one, Google Gemini ({run.model}) is given the figure shown on EarthOS and the publisher&apos;s own data file, and asked
        whether they agree. The site is built with a different AI, so this is a second reader. It checks that EarthOS shows what the source file says; it does not check the source itself, and it
        does not cover the hand-researched tables.
      </p>
      <ul className="mb-4 mt-3 flex flex-col gap-2">
        {run.items.map((i) => (
          <li key={`${i.name}-${i.period}`} className="card flex flex-col gap-1 p-3 text-sm">
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-ink">
                {i.name} <span className="font-normal text-subtle">({i.period})</span>
              </span>
              <span className={`rounded border px-2 py-0.5 text-xs ${LABEL[i.verdict].cls}`}>{LABEL[i.verdict].text}</span>
            </span>
            <span className="text-muted">
              EarthOS: {i.siteValue} {i.unit}
              {i.sourceValue && <> · Source file: {i.sourceValue}</>}
            </span>
            {i.note && <span className="text-xs text-subtle">{i.note}</span>}
            <a href={i.sourceUrl} target="_blank" rel="noreferrer" className="w-fit text-xs text-accent hover:underline">
              Open the source file
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
