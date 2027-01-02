import { LAB_FROZEN } from '@/lib/nav';
import { formatDay } from '@/lib/refresh';

/** Shown at the top of experimental pages: they are dated and no longer part of the monthly source check. */
export function LabNotice() {
  return (
    <p role="note" className="rounded-lg border border-warning-line bg-warning-bg/40 px-4 py-3 text-sm text-body">
      <span className="font-semibold text-ink">Experimental page.</span> Not checked by hand since <time dateTime={LAB_FROZEN}>{formatDay(LAB_FROZEN)}</time>. It is no longer part of the monthly source
      check, so some figures may be out of date. Each one still links to its source.
    </p>
  );
}
