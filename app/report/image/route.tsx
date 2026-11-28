import { buildBrief } from '@/lib/brief';
import { previousIssue } from '@/lib/briefArchive';
import { briefImage } from '@/lib/briefImage';

export const dynamic = 'force-static';

/** Summary card for the latest Brief, built with the site. */
export async function GET() {
  const b = await buildBrief();
  return briefImage(b, await previousIssue(b.key));
}
