import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import type { BriefStories, EditorNote, StorySource, TopStory } from '@/lib/briefStories';
import { KindBadge } from '@/components/ui/KindBadge';

const src = 'text-subtle underline decoration-line-strong underline-offset-2 hover:text-accent';

function Sources({ list }: { list: StorySource[] }) {
  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      {list.map((s) => (
        <span key={s.sourceUrl + s.sourceName} className="inline-flex flex-wrap items-center gap-1.5">
          <KindBadge kind={s.confidence} />
          <a href={s.sourceUrl} target="_blank" rel="noopener noreferrer" className={src}>
            {s.sourceName}
          </a>
        </span>
      ))}
    </span>
  );
}

/** The frame shared by the opening and closing notes: plainly marked as the editor's words, not measured data. */
function NoteCard({ id, note, children }: { id: string; note: EditorNote; children?: ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-2xl border border-line-strong bg-surface px-5 py-5 sm:px-7 sm:py-6">
      <p className="flex flex-wrap items-center gap-2 text-xs text-subtle">
        <span className="tag rounded border border-line-strong px-1.5 py-0.5 text-[10px] text-ink">{note.label}</span>
        <span>Storytelling, not measured data</span>
      </p>
      <h2 id={id} className="mt-3 font-heading text-2xl leading-tight">
        {note.title}
      </h2>
      <div className="mt-3 flex flex-col gap-3 text-[1.05rem] leading-relaxed text-body">
        {note.body.map((p) => (
          <p key={p.slice(0, 40)}>{p}</p>
        ))}
      </div>
      {children}
    </section>
  );
}

export function OpeningNote({ s }: { s: BriefStories }) {
  return (
    <NoteCard id="brief-opening" note={s.opening}>
      {s.opening.sources.length > 0 && (
        <div className="mt-3">
          <Sources list={s.opening.sources} />
        </div>
      )}
      <p className="mt-4 border-l-2 border-accent pl-4 font-semibold text-ink">{s.opening.bridgeLine}</p>
    </NoteCard>
  );
}

export function ClosingNote({ s }: { s: BriefStories }) {
  return (
    <NoteCard id="brief-closing" note={s.closing}>
      <div className="mt-3">
        <Sources list={s.closing.sources} />
      </div>
      <Link href={s.closing.solvedHref} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
        More problems humanity has pushed back <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </NoteCard>
  );
}

const sub = 'text-[11px] font-semibold uppercase tracking-widest text-subtle';

function StoryCard({ t }: { t: TopStory }) {
  return (
    <li className="card flex flex-col gap-3 p-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">{t.areas.join(' · ')}</p>
      <h3 className="text-xl leading-snug">{t.headline}</h3>
      <div>
        <p className={sub}>What happened</p>
        <p className="mt-1 text-body">{t.whatHappened}</p>
        <Sources list={t.sources} />
      </div>
      <div>
        <p className={sub}>How it hits home</p>
        <p className="mt-1 text-body">{t.howItHitsHome}</p>
        <Sources list={[t.homeSource]} />
      </div>
      <div>
        <p className={sub}>How you can contribute</p>
        <p className="mt-1 text-body">{t.howToContribute}</p>
        {t.contributeHref && (
          <Link href={t.contributeHref} className="mt-1 inline-flex items-center gap-1.5 text-sm text-accent hover:underline">
            {t.contributeLabel} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
    </li>
  );
}

export function TopStories({ s }: { s: BriefStories }) {
  return (
    <>
      <ul className="flex flex-col gap-4">
        {s.topStories.map((t) => (
          <StoryCard key={t.headline} t={t} />
        ))}
      </ul>
      <p className="text-sm text-subtle">
        &ldquo;What happened&rdquo; and &ldquo;How it hits home&rdquo; are sourced and labelled. &ldquo;How you can contribute&rdquo; is a suggestion from EarthOS, not a finding, and it
        takes no side.
      </p>
    </>
  );
}
