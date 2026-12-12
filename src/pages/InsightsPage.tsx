import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlignLeft, BarChart3, CalendarDays, Download, Feather, Flame, Hash, LockKeyhole, Sparkles } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { db, todayIsoDate } from '../db/database';
import { useUniverse } from '../context/UniverseContext';
import { Badge, Card, EmptyState } from '../components/ui/Primitives';
import { useReducedMotion } from '../utils/useReducedMotion';
import { useSceneStore } from '../store/sceneStore';
import type { JournalEntry } from '../types/sovereignty';
import { triggerFileDownload } from '../utils/exportImport';

gsap.registerPlugin(ScrollTrigger);

const LazyInsightsCharts = React.lazy(() => import('../components/charts/InsightsCharts'));
const LazyInsightsSpatialView = React.lazy(() => import('../components/spatial/InsightsSpatialView'));

const MOOD_LABELS: Record<string, string> = {
  calm: 'Calm', bright: 'Bright', grateful: 'Grateful', tender: 'Tender',
  anxious: 'Anxious', heavy: 'Heavy', hopeful: 'Hopeful', mixed: 'Mixed',
};

function dateNumber(value: string): number {
  const [year, month, day] = value.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

function measureStreaks(entries: JournalEntry[]): { current: number; longest: number } {
  const days = [...new Set(entries.map((entry) => entry.entryDate))].sort();
  if (!days.length) return { current: 0, longest: 0 };
  let longest = 1;
  let run = 1;
  for (let index = 1; index < days.length; index += 1) {
    if (dateNumber(days[index]) - dateNumber(days[index - 1]) === 1) run += 1;
    else run = 1;
    longest = Math.max(longest, run);
  }
  const today = todayIsoDate();
  const gap = dateNumber(today) - dateNumber(days[days.length - 1]);
  let current = gap <= 1 ? 1 : 0;
  if (current) {
    for (let index = days.length - 1; index > 0; index -= 1) {
      if (dateNumber(days[index]) - dateNumber(days[index - 1]) !== 1) break;
      current += 1;
    }
  }
  return { current, longest };
}

function makeYearReviewSvg(year: number, entries: JournalEntry[], streak: number): string {
  const yearEntries = entries.filter((entry) => entry.entryDate.startsWith(`${year}-`));
  const words = yearEntries.reduce((sum, entry) => sum + entry.wordCount, 0);
  const moods = new Map<string, number>();
  yearEntries.forEach((entry) => { if (entry.mood) moods.set(entry.mood, (moods.get(entry.mood) ?? 0) + 1); });
  const leadingMood = [...moods.entries()].sort((a, b) => b[1] - a[1])[0];
  const monthCounts = Array.from({ length: 12 }, (_, index) => {
    const month = String(index + 1).padStart(2, '0');
    return yearEntries.filter((entry) => entry.entryDate.slice(5, 7) === month).length;
  });
  const maxCount = Math.max(1, ...monthCounts);
  const bars = monthCounts.map((count, index) => {
    const height = 12 + (count / maxCount) * 82;
    const x = 170 + index * 54;
    return `<rect x="${x}" y="465" width="30" height="${height}" rx="1" fill="#b93725" opacity="${count ? 0.88 : 0.2}"/><text x="${x + 15}" y="484" text-anchor="middle" class="month">${['J','F','M','A','M','J','J','A','S','O','N','D'][index]}</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="680" viewBox="0 0 1200 680">
    <defs>
      <linearGradient id="paper" x2="1" y2="1"><stop stop-color="#fbf5e9"/><stop offset="1" stop-color="#f1e5ce"/></linearGradient>
      <pattern id="grain" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="1" cy="2" r=".45" fill="#776d59" opacity=".1"/></pattern>
      <style>.serif{font-family:'Newsreader Variable',Georgia,serif}.sans{font-family:Arial,sans-serif}.muted{fill:#756652}.month{font:12px Arial,sans-serif;fill:#756652}</style>
    </defs>
    <rect width="1200" height="680" fill="url(#paper)"/><rect width="1200" height="680" fill="url(#grain)"/>
    <path d="M64 76H1136" stroke="#b93725" stroke-width="1"/>
    <text x="70" y="60" class="sans muted" font-size="13" letter-spacing="3">SOVEREIGNTY · A PRIVATE YEAR</text>
    <text x="70" y="166" class="serif" fill="#241d17" font-size="76">${year}, in pages.</text>
    <text x="74" y="220" class="sans muted" font-size="20">A quiet record of what you chose to keep.</text>
    <text x="76" y="330" class="serif" fill="#241d17" font-size="54">${yearEntries.length.toLocaleString()}</text>
    <text x="78" y="362" class="sans muted" font-size="15">${yearEntries.length === 1 ? 'PAGE WRITTEN' : 'PAGES WRITTEN'}</text>
    <text x="356" y="330" class="serif" fill="#241d17" font-size="54">${words.toLocaleString()}</text>
    <text x="359" y="362" class="sans muted" font-size="15">WORDS KEPT</text>
    <text x="690" y="330" class="serif" fill="#241d17" font-size="38">${leadingMood ? MOOD_LABELS[leadingMood[0]] : 'Unmarked'}</text>
    <text x="692" y="362" class="sans muted" font-size="15">MOST NOTED WEATHER</text>
    <text x="970" y="330" class="serif" fill="#241d17" font-size="54">${streak}</text>
    <text x="973" y="362" class="sans muted" font-size="15">LONGEST STRETCH · DAYS</text>
    <path d="M64 406H1136" stroke="#b93725" stroke-width="1" opacity=".55"/>
    <text x="76" y="448" class="sans muted" font-size="13" letter-spacing="2">PAGES BY MONTH</text>
    ${bars}
    <text x="70" y="610" class="serif" fill="#756652" font-size="24">Made for remembering, at your own pace.</text>
    <text x="1132" y="615" text-anchor="end" class="sans muted" font-size="12">SOVEREIGNTY · LOCAL JOURNAL</text>
  </svg>`;
}

function InsightsLandscapeFallback({ entries }: { entries: JournalEntry[] }) {
  const markedEntries = entries.filter((entry) => entry.mood).slice(-36);
  const monthCounts = Array.from({ length: 12 }, (_, index) => entries.filter((entry) => Number(entry.entryDate.slice(5, 7)) === index + 1).length);
  const maximum = Math.max(1, ...monthCounts);
  const points = monthCounts.map((count, index) => ({
    x: (index / 11) * 1200,
    y: 236 - (count / maximum) * 116,
  }));
  const ridge = points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const distance = point.x - previous.x;
    return `${path} C ${previous.x + distance / 3} ${previous.y}, ${point.x - distance / 3} ${point.y}, ${point.x} ${point.y}`;
  }, '');
  const area = `${ridge} L 1200 360 L 0 360 Z`;
  return (
    <svg className="insights-landscape-art" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="insight-ground" x1="0" y1="0" x2="0.9" y2="1">
          <stop stopColor="#9c7650" stopOpacity=".68" />
          <stop offset=".58" stopColor="#59624e" stopOpacity=".5" />
          <stop offset="1" stopColor="#252b25" stopOpacity=".2" />
        </linearGradient>
        <linearGradient id="insight-haze" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#d4a06b" stopOpacity="0" />
          <stop offset=".5" stopColor="#d4a06b" stopOpacity=".2" />
          <stop offset="1" stopColor="#d4a06b" stopOpacity="0" />
        </linearGradient>
        <filter id="insight-glow"><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      <path d="M0 292 C180 248 250 286 420 268 S760 222 920 254 S1090 286 1200 232 V360 H0Z" fill="#4f5949" opacity=".38" />
      <path d={area} fill="url(#insight-ground)" />
      <path d={ridge} fill="none" stroke="#d3a477" strokeOpacity=".65" strokeWidth="2" />
      <path d="M0 182 C220 142 340 211 530 180 S850 131 1200 168" fill="none" stroke="url(#insight-haze)" strokeWidth="56" />
      {Array.from({ length: 12 }, (_, index) => <path key={index} d={`M${index * 100} 90 V350`} stroke="#ddd0b6" strokeOpacity=".08" strokeDasharray="2 9" />)}
      {markedEntries.map((entry, index) => {
        const month = Number(entry.entryDate.slice(5, 7)) - 1;
        const x = (month / 11) * 1200 + ((index % 3) - 1) * 13;
        const y = Math.max(96, points[month].y - 22 - (index % 4) * 17);
        return <g key={entry.id}><circle cx={x} cy={y} r="13" fill="#dba873" opacity=".24" filter="url(#insight-glow)" /><circle cx={x} cy={y} r="4.5" fill="#e7bd8b" /><circle cx={x} cy={y} r="1.3" fill="#fff0d4" /></g>;
      })}
    </svg>
  );
}

export const InsightsPage: React.FC = () => {
  const { settings } = useUniverse();
  const reducedMotion = useReducedMotion(settings.reducedMotion);
  const webglAvailable = useSceneStore((state) => state.webglAvailable);
  const entries = useLiveQuery(() => db.entries.toArray(), []) ?? [];
  const reviewRef = useRef<HTMLElement>(null);
  const setInsightProgress = useSceneStore((state) => state.setInsightProgress);
  const visibleEntries = useMemo(() => entries.filter((entry) => !entry.vaulted), [entries]);
  const activeYear = new Date().getFullYear();
  const yearEntries = useMemo(() => visibleEntries.filter((entry) => entry.entryDate.startsWith(`${activeYear}-`)), [visibleEntries, activeYear]);
  const recentEntries = useMemo(() => {
    const firstMonth = new Date();
    firstMonth.setMonth(firstMonth.getMonth() - 11, 1);
    const startDate = `${firstMonth.getFullYear()}-${String(firstMonth.getMonth() + 1).padStart(2, '0')}-01`;
    return visibleEntries.filter((entry) => entry.entryDate >= startDate);
  }, [visibleEntries]);
  const totals = useMemo(() => ({
    words: visibleEntries.reduce((sum, entry) => sum + entry.wordCount, 0),
    marked: visibleEntries.filter((entry) => entry.mood).length,
    years: new Set(visibleEntries.map((entry) => entry.entryDate.slice(0, 4))).size,
    moods: visibleEntries.reduce<Record<string, number>>((acc, entry) => {
      if (entry.mood) acc[entry.mood] = (acc[entry.mood] ?? 0) + 1;
      return acc;
    }, {}),
    tags: visibleEntries.reduce<Record<string, number>>((acc, entry) => {
      entry.tags.forEach((tag) => { acc[tag] = (acc[tag] ?? 0) + 1; });
      return acc;
    }, {}),
  }), [visibleEntries]);
  const streaks = useMemo(() => measureStreaks(visibleEntries), [visibleEntries]);
  const yearStreaks = useMemo(() => measureStreaks(yearEntries), [yearEntries]);
  const topMood = Object.entries(totals.moods).sort((a, b) => b[1] - a[1])[0];
  const topTags = Object.entries(totals.tags).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const quarters = useMemo(() => Array.from({ length: 4 }, (_, quarter) => {
    const from = quarter * 3;
    const months = yearEntries.filter((entry) => {
      const month = Number(entry.entryDate.slice(5, 7)) - 1;
      return month >= from && month < from + 3;
    });
    const moods = months.reduce<Record<string, number>>((acc, entry) => {
      if (entry.mood) acc[entry.mood] = (acc[entry.mood] ?? 0) + 1;
      return acc;
    }, {});
    const leading = Object.entries(moods).sort((a, b) => b[1] - a[1])[0];
    return { label: `Part ${['I', 'II', 'III', 'IV'][quarter]}`, months: `${['January', 'April', 'July', 'October'][quarter]} – ${['March', 'June', 'September', 'December'][quarter]}`, entries: months.length, words: months.reduce((sum, entry) => sum + entry.wordCount, 0), mood: leading ? MOOD_LABELS[leading[0]] : 'No mood marked' };
  }), [yearEntries]);

  useEffect(() => {
    if (reducedMotion || !reviewRef.current) {
      setInsightProgress(0);
      return;
    }
    const trigger = ScrollTrigger.create({
      trigger: reviewRef.current,
      start: 'top 70%',
      end: 'bottom 35%',
      scrub: 0.75,
      onUpdate: (self) => setInsightProgress(self.progress),
    });
    return () => { trigger.kill(); setInsightProgress(0); };
  }, [reducedMotion, setInsightProgress, yearEntries.length]);

  const exportReview = () => {
    const svg = makeYearReviewSvg(activeYear, yearEntries, yearStreaks.longest);
    triggerFileDownload(`sovereignty-year-in-review-${activeYear}.svg`, svg, 'image/svg+xml;charset=utf-8');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
      <header className="insights-intro">
        <div className="home-eyebrow"><span className="home-eyebrow-dot" /> YOUR OWN PATTERNS, HELD GENTLY</div>
        <h1>Small traces<br /><em>of a life in pages.</em></h1>
        <p>Look back at the rhythm of your writing. These numbers belong only to this device, and there is no score to keep.</p>
      </header>

      <div className="insights-stat-grid" aria-label="Journal summary">
        <Card className="insights-stat"><span><Feather /></span><strong>{visibleEntries.length.toLocaleString()}</strong><small>pages kept</small></Card>
        <Card className="insights-stat"><span><AlignLeft /></span><strong>{totals.words.toLocaleString()}</strong><small>words written</small></Card>
        <Card className="insights-stat"><span><Flame /></span><strong>{streaks.current}</strong><small>{streaks.current === 1 ? 'day in this stretch' : 'days in this stretch'}</small></Card>
        <Card className="insights-stat"><span><CalendarDays /></span><strong>{totals.years}</strong><small>{totals.years === 1 ? 'year represented' : 'years represented'}</small></Card>
      </div>

      {visibleEntries.length === 0 ? (
        <EmptyState icon={<BarChart3 className="w-5 h-5" />} title="The shape of your days will appear here" description="As pages gather, this room will gently show your writing rhythm and the moods you choose to mark." />
      ) : (
        <>
          <Card className="insights-landscape-card">
            <div className="insights-landscape-copy"><div><span className="home-kicker">THE LAST TWELVE MONTHS</span><h2>A landscape of feeling</h2></div><p>Each small light marks a page where you named the day’s weather. The ground takes its shape from the moods you chose.</p></div>
            <div className="insights-landscape-viewport" role="img" aria-label="Three-dimensional mood landscape formed from your marked journal pages">
              <InsightsLandscapeFallback entries={recentEntries} />
              {settings.enable3D && webglAvailable && <Suspense fallback={null}><LazyInsightsSpatialView entries={recentEntries} /></Suspense>}
            </div>
            <div className="insights-landscape-legend"><span><i className="mood-mark-calm" /> steady</span><span><i className="mood-mark-bright" /> lifted</span><span><i className="mood-mark-heavy" /> weighty</span><span>Each mark is one page</span></div>
          </Card>

          <Suspense fallback={<div className="insights-charts-grid"><div className="insights-chart-skeleton" /><div className="insights-chart-skeleton" /></div>}>
            <LazyInsightsCharts entries={visibleEntries} theme={settings.theme} reducedMotion={reducedMotion} />
          </Suspense>

          <div className="insights-lower-grid">
            <Card className="insights-streak-card">
              <div className="insights-section-mark"><Flame /></div>
              <span className="home-kicker">A RHYTHM THAT WAS YOURS</span>
              <h2>There is no missed day to make up.</h2>
              <p>You have written on {new Set(visibleEntries.map((entry) => entry.entryDate)).size.toLocaleString()} different days. Your longest stretch was {streaks.longest} {streaks.longest === 1 ? 'day' : 'days'}.</p>
              <div className="insights-streak-footnote"><LockKeyhole /> Calculated here. Never sent anywhere.</div>
            </Card>
            <Card className="insights-tags-card">
              <div className="insights-chart-heading"><div><span className="home-kicker">WORDS THAT RETURN</span><h2>Familiar threads</h2></div><Hash /></div>
              {topTags.length ? <div className="insights-tag-list">{topTags.map(([tag, count]) => <Badge key={tag} tone="accent">#{tag}<span>{count}</span></Badge>)}</div> : <p className="text-sm text-[var(--text-muted)]">Tags will gather here when you add them to a page.</p>}
              {topMood && <p className="insights-leading-mood"><Sparkles /> Most marked: <strong>{MOOD_LABELS[topMood[0]]}</strong> · {topMood[1]} {topMood[1] === 1 ? 'page' : 'pages'}</p>}
            </Card>
          </div>

          <section ref={reviewRef} className="insights-year-review" aria-labelledby="year-review-heading">
            <div className="insights-year-heading"><div><span className="home-kicker">A SMALL LOOK BACK</span><h2 id="year-review-heading">{activeYear}, in pages.</h2><p>A year at your own pace. Only entries you kept outside the vault are counted.</p></div><button className="year-review-download" type="button" onClick={exportReview} disabled={!yearEntries.length}><Download /> Save a keepsake</button></div>
            <div className="insights-year-grid">
              <div className="insights-year-scene">
                <div className="insights-year-scene-label"><span>THE YEAR IN MOTION</span><span>SCROLL TO WANDER</span></div>
                <div className="insights-year-scene-view"><InsightsLandscapeFallback entries={yearEntries} />{settings.enable3D && webglAvailable && <Suspense fallback={null}><LazyInsightsSpatialView entries={yearEntries} /></Suspense>}</div>
              </div>
              <div className="insights-quarter-list">
                {quarters.map((quarter) => <Card key={quarter.label} className="insights-quarter"><div><span>{quarter.label} <i /> {quarter.months}</span><Badge>{quarter.mood}</Badge></div><strong>{quarter.entries} <small>{quarter.entries === 1 ? 'page' : 'pages'}</small></strong><p>{quarter.words.toLocaleString()} words, given room to stay.</p></Card>)}
              </div>
            </div>
            <div className="insights-year-note">{yearEntries.length ? `${yearEntries.length} pages from ${activeYear}, gathered into a keepsake image. Your longest stretch this year was ${yearStreaks.longest} ${yearStreaks.longest === 1 ? 'day' : 'days'}. Entry titles and words are never included.` : `Your ${activeYear} pages will gather here when they are ready.`}</div>
          </section>
        </>
      )}
    </div>
  );
};

export default InsightsPage;
