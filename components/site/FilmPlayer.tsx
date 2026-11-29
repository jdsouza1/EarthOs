import { Download } from 'lucide-react';
import type { Film } from '@/lib/films';

const link = 'inline-flex items-center gap-1.5 text-sm text-subtle underline decoration-line-strong underline-offset-2 hover:text-accent';

function length(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m ? `${m} min${s ? ` ${s} s` : ''}` : `${s} seconds`;
}

/** A standing film, such as "Why EarthOS", with its words and download links. Rendered only when the film exists. */
export function FilmPlayer({ film, heading, intro }: { film: Film; heading: string; intro: string }) {
  const id = `film-${film.id}`;
  return (
    <section aria-labelledby={id} className="panel flex flex-col gap-3 print:hidden">
      <div>
        <h2 id={id} className="text-2xl">
          {heading}
        </h2>
        <p className="mt-1 text-muted">
          {intro} {length(film.durationSec)}.
        </p>
      </div>
      <video controls preload="metadata" playsInline className="aspect-video w-full rounded-xl border border-line bg-inset" aria-describedby={`${id}-words`}>
        <source src={film.landscapeUrl} type="video/mp4" />
        Your browser cannot play this video. Use the download link below.
      </video>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <a href={film.landscapeUrl} className={link}>
          <Download size={14} aria-hidden="true" />
          Download video (MP4)
        </a>
        {film.verticalUrl && (
          <a href={film.verticalUrl} className={link}>
            <Download size={14} aria-hidden="true" />
            Vertical version (MP4)
          </a>
        )}
      </div>
      <details id={`${id}-words`} className="rounded-lg border border-line px-4 py-3 text-sm">
        <summary className="cursor-pointer text-ink">Transcript</summary>
        <p className="mt-2 text-body">{film.transcript}</p>
        <p className="mt-2 text-subtle">
          This film is storytelling by the editor, not measured data. The figures shown in it carry their label and source on screen. The voice is computer-generated. Made on {film.generatedAt}.
        </p>
      </details>
    </section>
  );
}
