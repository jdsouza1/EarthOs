import type { Metadata } from 'next';
import { buildBrief, getBriefTimeline } from '@/lib/brief';
import { listIssues, previousIssue } from '@/lib/briefArchive';
import { SITE_URL } from '@/lib/site';
import { getBriefVideos } from '@/lib/briefVideos';
import { getBriefStories } from '@/lib/briefStories';
import { getFilms } from '@/lib/films';
import { FilmPlayer } from '@/components/site/FilmPlayer';
import { BriefView } from '@/components/report/BriefView';
import { BriefVideo } from '@/components/report/BriefVideo';
import { BriefPicker } from '@/components/report/BriefPicker';

// Built at deploy time from the same data files as the rest of the site, so the latest Brief is always as current as the dashboard.
export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'The Brief — EarthOS',
  description: "A short read on humanity's vital signs, written from the latest EarthOS data.",
  openGraph: {
    title: 'The Brief — EarthOS',
    description: "Humanity's vital signs this month: four area scores, the biggest movers and what changed.",
    url: `${SITE_URL}/report`,
    type: 'article',
    images: [{ url: `${SITE_URL}/report/image`, width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image', images: [`${SITE_URL}/report/image`] },
};

export default async function BriefPage() {
  const [b, saved] = await Promise.all([buildBrief(), listIssues()]);
  // The live issue counts as this month's even before the monthly run has saved it.
  const issues = [...new Set([b.key, ...saved])].sort().reverse();
  const [prev, timeline, videos] = await Promise.all([previousIssue(b.key), getBriefTimeline(b.key), getBriefVideos()]);
  const stories = await getBriefStories(b.key);
  const why = (await getFilms()).get('why');
  const film = why ? <FilmPlayer film={why} heading="Why EarthOS" intro="The story behind the scoreboard: why one shared view of where we stand matters to everyone." /> : undefined;
  const v = videos.get(b.key);
  const video = v ? <BriefVideo video={v} poster="/report/image" /> : undefined;
  return <BriefView b={b} archived={false} prev={prev} timeline={timeline} video={video} stories={stories} film={film} picker={<BriefPicker issues={issues} current={b.key} latest={b.key} />} />;
}
