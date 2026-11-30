import { KindBadge } from '@/components/ui/KindBadge';

/** A sourced, labelled sentence on how this number reaches ordinary life. Shown beside the data, never in place of it. */
export function DailyLifeLine({ item, className = '' }: { item: { line: string; kind: string; source: string; sourceUrl: string }; className?: string }) {
  return (
    <p className={`border-l-2 border-accent pl-3 text-sm text-body ${className}`}>
      <span className="font-semibold text-ink">Why it reaches daily life: </span>
      {item.line}{' '}
      <span className="whitespace-nowrap"><KindBadge kind={item.kind} /></span>{' '}
      <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline">
        {item.source}
      </a>
    </p>
  );
}
