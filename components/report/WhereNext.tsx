import Link from 'next/link';
import { GITHUB_URL } from '@/lib/site';

const STEPS = [
  { href: '/solved', title: 'See what has been solved', text: 'Problems humanity has already pushed back, and how.' },
  { href: '/data#embed', title: 'Share one number', text: 'Put a live, sourced card on your own page or post.' },
  { href: `${GITHUB_URL}/blob/main/docs/use-this-for-your-city.md`, title: 'Use this where you live', text: 'The format and the data are free to copy for a city or country.' },
];

/** The end of the Brief: three ways to carry it on, so a reader is not left at a dead end. */
export function WhereNext() {
  return (
    <section aria-labelledby="where-next" className="flex flex-col gap-3 print:hidden">
      <h2 id="where-next" className="text-lg">Where to next</h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {STEPS.map((s) => {
          const body = (
            <>
              <span className="font-semibold text-ink">{s.title} &rarr;</span>
              <span className="text-sm text-muted">{s.text}</span>
            </>
          );
          const cls = 'card flex h-full flex-col gap-1 p-4 transition-colors hover:border-line-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-accent';
          return (
            <li key={s.href}>
              {s.href.startsWith('/') ? (
                <Link href={s.href} className={cls}>{body}</Link>
              ) : (
                <a href={s.href} target="_blank" rel="noopener noreferrer" className={cls}>{body}</a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
