import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { buildBrief, getBriefTimeline, issueLabel } from '@/lib/brief';
import { getIssue, listIssues, previousIssue } from '@/lib/briefArchive';
import { SITE_URL } from '@/lib/site';
import { getBriefVideos } from '@/lib/briefVideos';
import { getBriefStories } from '@/lib/briefStories';
import { getFilms } from '@/lib/films';
import { FilmPlayer } from '@/components/site/FilmPlayer';
import { BriefView } from '@/components/report/BriefView';
import { BriefVideo } from '@/components/report/BriefVideo';
import { BriefPicker } from '@/components/report/BriefPicker';

export const dynamic = 'force-static';
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await listIssues()).map((issue) => ({ issue }));
}

export async function generateMetadata({ params }: { params: Promise<{ issue: string }> }): Promise<Metadata> {
  const { issue } = await params;
  const image = `${SITE_URL}/report/${issue}/image`;
  return {
    title: `The Brief, ${issueLabel(issue)} — EarthOS`,
    openGraph: { title: `The Brief, ${issueLabel(issue)} — EarthOS`, url: `${SITE_URL}/report/${issue}`, type: 'article', images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', images: [image] },
  };
}

/** A saved past issue, shown exactly as it was generated that month. */
export default async function ArchivedBrief({ params }: { params: Promise<{ issue: string }> }) {
  const { issue } = await params;
  const [live, saved] = await Promise.all([buildBrief(), listIssues()]);
  if (!saved.includes(issue)) notFound();
  if (issue === live.key) redirect('/report');
  const [b, prev, timeline, videos] = await Promise.all([getIssue(issue), previousIssue(issue), getBriefTimeline(issue), getBriefVideos()]);
  const stories = await getBriefStories(issue);
  const why = (await getFilms()).get('why');
  const film = why ? <FilmPlayer film={why} heading="Why EarthOS" intro="The story behind the scoreboard: why one shared view of where we stand matters to everyone." /> : undefined;
  const v = videos.get(issue);
  const video = v ? <BriefVideo video={v} poster={`/report/${issue}/image`} /> : undefined;
  const issues = [...new Set([live.key, ...saved])].sort().reverse();
  return <BriefView b={b} archived prev={prev} timeline={timeline} video={video} stories={stories} film={film} picker={<BriefPicker issues={issues} current={issue} latest={live.key} />} />;
}
