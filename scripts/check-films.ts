// Checks data/films.csv with the site's own loader, so the video job never saves a row the site build would reject.
//   node --experimental-strip-types --no-warnings --import ./scripts/ts-register.mjs scripts/check-films.ts
import { getFilms } from '../lib/films';

const films = await getFilms();
console.log(`data/films.csv is valid: ${films.size} film(s)${films.size ? `: ${[...films.keys()].join(', ')}` : ''}.`);
