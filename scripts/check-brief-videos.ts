// Checks data/brief_videos.csv with the site's own loader, so the video job never saves a row the site build would reject.
//   node --experimental-strip-types --no-warnings --import ./scripts/ts-register.mjs scripts/check-brief-videos.ts
import { getBriefVideos } from '../lib/briefVideos';

const videos = await getBriefVideos();
console.log(`data/brief_videos.csv is valid: ${videos.size} video(s)${videos.size ? `, months ${[...videos.keys()].join(', ')}` : ''}.`);
