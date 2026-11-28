import { getIssue, listIssues, previousIssue } from '@/lib/briefArchive';
import { briefImage } from '@/lib/briefImage';

export const dynamic = 'force-static';
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await listIssues()).map((issue) => ({ issue }));
}

/** Summary card for a saved issue, with the numbers as they stood that month. */
export async function GET(_req: Request, { params }: { params: Promise<{ issue: string }> }) {
  const { issue } = await params;
  return briefImage(await getIssue(issue), await previousIssue(issue));
}
