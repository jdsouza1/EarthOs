import { Download } from 'lucide-react';
import type { BriefVideo as Video } from '@/lib/briefVideos';

const link = 'inline-flex items-center gap-1.5 text-sm text-subtle underline decoration-line-strong underline-offset-2 hover:text-accent';

/** The month's video, above the scores. Nothing is rendered for a month that has no video. */
export function BriefVideo({ video, poster }: { video: Video; poster: string }) {
  const seconds = Math.round(video.durationSec);
  return (
    <section aria-labelledby="brief-video" className="flex flex-col gap-3 print:hidden">
      <h2 id="brief-video" className="text-sm font-normal text-subtle">
        Watch: {video.title} · {seconds} seconds
      </h2>
      <video controls preload="metadata" playsInline poster={poster} className="aspect-video w-full rounded-xl border border-line bg-inset" aria-describedby="brief-video-words">
        <source src={video.landscapeUrl} type="video/mp4" />
        Your browser cannot play this video. Use the download link below.
      </video>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <a href={video.landscapeUrl} className={link}>
          <Download size={14} aria-hidden="true" />
          Download video (MP4)
        </a>
        {video.verticalUrl && (
          <a href={video.verticalUrl} className={link}>
            <Download size={14} aria-hidden="true" />
            Vertical version (MP4)
          </a>
        )}
      </div>
      <details id="brief-video-words" className="rounded-lg border border-line px-4 py-3 text-sm">
        <summary className="cursor-pointer text-ink">Transcript</summary>
        <p className="mt-2 text-body">{video.transcript}</p>
        <p className="mt-2 text-subtle">
          The words are built from the same checked figures as this page; no AI writes them. The voice is computer-generated. Made on {video.generatedAt}.
        </p>
      </details>
    </section>
  );
}
