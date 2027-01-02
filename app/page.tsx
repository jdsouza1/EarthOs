import { getDashboardData } from '@/lib/data';
import { BottlenecksPanel } from '@/components/dashboard/BottlenecksPanel';
import { TierTrendChart } from '@/components/dashboard/TierTrendChart';
import { AlertsPanel } from '@/components/dashboard/AlertsPanel';
import { MeasuredIndicators } from '@/components/dashboard/MeasuredIndicators';
import { TierTiles } from '@/components/dashboard/TierTiles';
import { ForecastTeaser } from '@/components/dashboard/ForecastTeaser';
import { getIndicators } from '@/lib/indicators';
import { getRefreshStatus } from '@/lib/refresh';
import Link from 'next/link';
import { NextStep } from '@/components/site/NextStep';
import { SubscribeBox } from '@/components/report/SubscribeBox';
import { SUBSTACK_URL } from '@/lib/site';
import { getFilms } from '@/lib/films';
import { FilmPlayer } from '@/components/site/FilmPlayer';

// Built once per deploy: CSVs are read at build time. Updating data = commit new CSVs -> Vercel redeploys.
export const dynamic = 'force-static';

const list = (names: string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

export default async function DashboardPage() {
  const [data, indicators, refresh, films] = await Promise.all([getDashboardData(), getIndicators(), getRefreshStatus(), getFilms()]);
  const why = films.get('why');
  const by = (status: string) => data.tiers.filter((t) => t.status === status).map((t) => t.name);
  const improving = by('Improving');
  const degrading = by('Degrading');

  return (
    <>
      {why && (
        <FilmPlayer
          film={why}
          lead
          heading="Why EarthOS exists"
          intro="One shared, sourced scoreboard for the only planet we have, so everyone can see where humanity stands. Watch the story behind it."
        >
          <div className="flex flex-wrap gap-3 print:hidden">
            <Link href="/report" className="inline-flex items-center rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-canvas hover:bg-accent-strong">
              Start with the one&#8209;minute Brief &rarr;
            </Link>
            <a href="#indicators" className="inline-flex items-center rounded-lg border border-line-strong px-4 py-2 text-sm font-semibold text-ink-2 hover:border-accent hover:text-accent">
              Or explore every number &darr;
            </a>
          </div>
        </FilmPlayer>
      )}

      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
        <div className="flex flex-col justify-center gap-4">
          {!why && (
            <>
              <p className="border-l-2 border-accent pl-4 text-body">
                <span className="font-semibold text-ink">Why this exists:</span> one shared, sourced scoreboard for the only planet we have, so everyone can see
                where humanity stands.
              </p>
              <div className="flex flex-wrap gap-3 print:hidden">
                <Link href="/report" className="inline-flex items-center rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-canvas hover:bg-accent-strong">
                  Start with the one&#8209;minute Brief &rarr;
                </Link>
                <a href="#indicators" className="inline-flex items-center rounded-lg border border-line-strong px-4 py-2 text-sm font-semibold text-ink-2 hover:border-accent hover:text-accent">
                  Or explore every number &darr;
                </a>
              </div>
            </>
          )}
          <h1>Four areas, one check&#8209;up.</h1>
          <p className="max-w-xl text-lg text-muted">
            Scores from 0 to 100, built from {indicators.length} measured indicators.
            {improving.length > 0 && <> Improving over 5 years: {list(improving)}.</>}
            {degrading.length > 0 && <> Getting worse: {list(degrading)}.</>}
          </p>
          <TierTiles tiers={data.tiers} />
          {SUBSTACK_URL && (
            <a href={SUBSTACK_URL} target="_blank" rel="noopener noreferrer" className="w-fit text-sm text-muted hover:text-accent hover:underline print:hidden">
              Get the monthly Brief by email &rarr;
            </a>
          )}
        </div>
        <TierTrendChart data={data.tierTrend} tiers={data.tiers} />
      </section>

      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <BottlenecksPanel bottlenecks={data.bottlenecks} tiers={data.tiers} />
        <div className="flex flex-col gap-6">
          <AlertsPanel alerts={data.alerts} checked={data.alertsChecked} tiers={data.tiers} />
          <ForecastTeaser />
        </div>
      </section>

      <div id="indicators" className="scroll-mt-24">
        <MeasuredIndicators indicators={indicators} tiers={data.tiers} refresh={refresh} />
      </div>

      <SubscribeBox title="Get the monthly EarthOS Brief by email" />

      <NextStep from="/" />
    </>
  );
}
