import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Archive,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
  Sparkles,
} from 'lucide-react';
import { db, todayIsoDate } from '../db/database';
import { useUniverse } from '../context/UniverseContext';
import { Badge, Card, EmptyState } from '../components/ui/Primitives';
import { useReducedMotion } from '../utils/useReducedMotion';
import { useSceneStore } from '../store/sceneStore';

gsap.registerPlugin(ScrollTrigger);

const LazyArchiveCadenceChart = React.lazy(
  () => import('../components/charts/ArchiveCadenceChart'),
);
const LazyArchiveMemoryView = React.lazy(
  () => import('../components/spatial/ArchiveMemoryView'),
);

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const ArchivePage: React.FC = () => {
  const navigate = useNavigate();
  const { settings } = useUniverse();
  const reducedMotion = useReducedMotion(settings.reducedMotion);
  const webglAvailable = useSceneStore((state) => state.webglAvailable);
  const memoryJourneyRef = useRef<HTMLDivElement>(null);
  const setMemoryProgress = useSceneStore((state) => state.setMemoryProgress);
  const entries = useLiveQuery(() => db.entries.toArray(), []) ?? [];
  const journals = useLiveQuery(() => db.journals.toArray(), []) ?? [];

  const journalMap = useMemo(() => new Map(journals.map((j) => [j.id, j])), [journals]);

  const now = new Date();
  const [viewMode, setViewMode] = useState<'timeline' | 'calendar' | 'on_this_day'>('timeline');
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayIsoDate());
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyMilestones, setOnlyMilestones] = useState(false);
  const [includeArchived, setIncludeArchived] = useState(true);

  const today = todayIsoDate();
  const todayMonthDay = today.slice(5);
  const todayYear = today.slice(0, 4);

  const onThisDayEntries = useMemo(
    () =>
      entries
        .filter((e) => !e.vaulted && e.entryDate.slice(5) === todayMonthDay && e.entryDate.slice(0, 4) !== todayYear)
        .sort((a, b) => b.entryDate.localeCompare(a.entryDate)),
    [entries, todayMonthDay, todayYear],
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries
      .filter((e) => !e.vaulted)
      .filter((e) => (includeArchived ? true : !e.archived))
      .filter((e) => (onlyMilestones ? e.milestone : true))
      .filter((e) => {
        if (!q) return true;
        return (
          e.title.toLowerCase().includes(q) ||
          e.contentText.toLowerCase().includes(q) ||
          e.entryDate.includes(q) ||
          e.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.entryDate.localeCompare(a.entryDate));
  }, [entries, includeArchived, onlyMilestones, searchQuery]);

  // Group timeline entries by YYYY-MM
  const timelineGroups = useMemo(() => {
    const groups = new Map<string, typeof filteredEntries>();
    for (const entry of filteredEntries) {
      const key = entry.entryDate.slice(0, 7);
      const list = groups.get(key) ?? [];
      list.push(entry);
      groups.set(key, list);
    }
    return Array.from(groups.entries());
  }, [filteredEntries]);

  useEffect(() => {
    if (viewMode !== 'timeline' || reducedMotion || !memoryJourneyRef.current || filteredEntries.length < 2) {
      setMemoryProgress(0);
      return;
    }
    const trigger = ScrollTrigger.create({
      trigger: memoryJourneyRef.current,
      start: 'top center',
      end: 'bottom center',
      scrub: 0.8,
      onUpdate: (self) => setMemoryProgress(self.progress),
    });
    return () => { trigger.kill(); setMemoryProgress(0); };
  }, [filteredEntries.length, reducedMotion, setMemoryProgress, viewMode]);

  // Calendar month cells
  const calendarCells = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: Array<{ dateStr: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < firstDay; i++) {
      cells.push({ dateStr: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(calMonth + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push({ dateStr: `${calYear}-${mStr}-${dStr}`, dayNum: d });
    }
    return cells;
  }, [calYear, calMonth]);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, typeof entries>();
    for (const e of entries) {
      if (e.vaulted) continue;
      const list = map.get(e.entryDate) ?? [];
      list.push(e);
      map.set(e.entryDate, list);
    }
    return map;
  }, [entries]);

  const selectedDateEntries = entriesByDate.get(selectedDate) ?? [];

  const shiftMonth = (delta: number) => {
    const next = new Date(calYear, calMonth + delta, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <div className="text-xs uppercase tracking-[0.16em] text-[var(--accent-strong)]">
            World IV · Archive
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium mt-1">
            The years, in their own order.
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Find your way back to a date, a season, or one small detail worth keeping.
          </p>
        </div>

        <div className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-subtle)] overflow-hidden self-start">
          {(
            [
              ['timeline', 'Timeline', <Clock key="c" className="w-3.5 h-3.5" />],
              ['calendar', 'Calendar', <Calendar key="cal" className="w-3.5 h-3.5" />],
              ['on_this_day', 'On This Day', <Sparkles key="s" className="w-3.5 h-3.5" />],
            ] as const
          ).map(([id, label, icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewMode(id)}
              aria-pressed={viewMode === id}
              className={`px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer ${
                viewMode === id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      {viewMode === 'timeline' && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search historical entries, dates (YYYY-MM), or #tags..."
              aria-label="Search archive"
              className="w-full pl-9 pr-3 py-2 text-xs rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={onlyMilestones}
              onChange={(e) => setOnlyMilestones(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            Milestones only
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(e) => setIncludeArchived(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            Include archived
          </label>
        </div>
      )}

      {/* VIEW: Timeline */}
      {viewMode === 'timeline' && (
        <div ref={memoryJourneyRef} className="archive-timeline-layout">
          <aside className="archive-river-side">
            <Card className="archive-river-card">
              <div className="archive-river-heading"><div><span className="home-kicker">A WALK THROUGH THE YEARS</span><h2>River of memory</h2></div><span>{filteredEntries.length} pages</span></div>
              <p className="archive-river-deck">Each page becomes a small, colored leaf along the way. Scroll the archive and follow your own trail.</p>
              <div className="archive-river-window" role="img" aria-label="Interactive three-dimensional river of journal pages, colored by mood and scaled by length">
                {filteredEntries.length && settings.enable3D && webglAvailable ? <Suspense fallback={<div className="archive-river-fallback" aria-hidden="true" />}><LazyArchiveMemoryView entries={filteredEntries} onSelect={(entry) => navigate(`/journal/${entry.journalId}?entry=${entry.id}`)} /></Suspense> : <div className="archive-river-fallback" aria-hidden="true" />}
              </div>
              <div className="archive-river-foot"><span>OLDER</span><span>NEWER</span></div>
            </Card>
          </aside>
          <div className="archive-timeline-content space-y-8">
            {entries.length > 0 && (
              <Card className="p-4 sm:p-5 folio-frame">
                <Suspense fallback={<div className="h-44" />}>
                  <LazyArchiveCadenceChart entries={filteredEntries} theme={settings.theme} reducedMotion={reducedMotion} />
                </Suspense>
              </Card>
            )}
          {timelineGroups.length === 0 ? (
            <EmptyState
              icon={<Archive className="w-5 h-5" />}
              title="No memories match this filter"
              description="Try clearing your search or milestone filter."
            />
          ) : (
            timelineGroups.map(([monthKey, items]) => {
              const [y, m] = monthKey.split('-');
              const monthLabel = `${MONTH_NAMES[Math.max(0, Number(m) - 1)]} ${y}`;
              return (
                <section key={monthKey} className="space-y-3">
                  <h2 className="font-editorial text-xl font-medium text-[var(--accent-strong)] border-b border-[var(--border-subtle)] pb-1.5">
                    {monthLabel}
                  </h2>
                  <div className="relative pl-5 border-l border-[var(--border-medium)] space-y-4">
                    {items.map((entry) => {
                      const journal = journalMap.get(entry.journalId);
                      return (
                        <div key={entry.id} className="relative">
                          <span
                            className="absolute -left-[25px] top-4 w-2.5 h-2.5 rounded-full border-2 border-[var(--bg-void)]"
                            style={{ backgroundColor: journal?.accentColor ?? '#BD8B6E' }}
                          />
                          <Card
                            onClick={() => navigate(`/journal/${entry.journalId}?entry=${entry.id}`)}
                            className="p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                              <span>
                                {entry.entryDate} · {journal?.name ?? 'Journal'}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {entry.milestone && <Badge tone="accent">Milestone</Badge>}
                                {entry.archived && <Badge>Archived</Badge>}
                              </div>
                            </div>
                            <h3 className="font-editorial text-lg font-medium mt-1">
                              {entry.title || 'Untitled Entry'}
                            </h3>
                            {entry.excerpt && (
                              <p className="text-xs text-[var(--text-secondary)] mt-1">
                                {entry.excerpt}
                              </p>
                            )}
                          </Card>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
          </div>
        </div>
      )}

      {/* VIEW: Calendar */}
      {viewMode === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => shiftMonth(-1)}
                className="p-2 rounded hover:bg-[var(--bg-interactive)] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2">
                <span className="font-editorial text-xl font-medium">
                  {MONTH_NAMES[calMonth]} {calYear}
                </span>
              </div>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => shiftMonth(1)}
                className="p-2 rounded hover:bg-[var(--bg-interactive)] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 text-center text-[11px] text-[var(--text-muted)] pb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell, idx) => {
                if (!cell.dateStr) return <div key={idx} className="h-11" />;
                const dayEntries = entriesByDate.get(cell.dateStr) ?? [];
                const isSelected = selectedDate === cell.dateStr;
                const isToday = cell.dateStr === today;
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => setSelectedDate(cell.dateStr!)}
                    className={`h-11 rounded-[var(--radius-sm)] flex flex-col items-center justify-center text-xs relative cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold'
                        : isToday
                          ? 'border border-[var(--accent)] text-[var(--accent-strong)]'
                          : 'hover:bg-[var(--bg-interactive)] text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{cell.dayNum}</span>
                    {dayEntries.length > 0 && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                          isSelected ? 'bg-[var(--accent-contrast)]' : 'bg-[var(--accent)]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <h2 className="font-editorial text-xl font-medium">Entries on {selectedDate}</h2>
            {selectedDateEntries.length === 0 ? (
              <Card className="p-5 text-sm text-[var(--text-muted)]">
                No entries recorded on {selectedDate}.
              </Card>
            ) : (
              selectedDateEntries.map((entry) => (
                <Card
                  key={entry.id}
                  onClick={() => navigate(`/journal/${entry.journalId}?entry=${entry.id}`)}
                  className="p-4"
                >
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {journalMap.get(entry.journalId)?.name ?? 'Journal'} · {entry.wordCount} words
                  </div>
                  <div className="font-editorial text-lg font-medium mt-1">{entry.title}</div>
                  {entry.excerpt && (
                    <p className="text-xs text-[var(--text-secondary)] mt-1">{entry.excerpt}</p>
                  )}
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {/* VIEW: On This Day */}
      {viewMode === 'on_this_day' && (
        <div className="space-y-4">
          <div className="rounded-[var(--radius-lg)] border border-[var(--accent)]/30 bg-[var(--accent-soft)]/35 p-5">
            <div className="text-xs uppercase tracking-widest text-[var(--accent-strong)]">
              Anniversaries · {today.slice(5)}
            </div>
            <h2 className="font-editorial text-2xl font-medium mt-1">
              On This Day Across Previous Years
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Every reflection written on this calendar date in past years gathers here automatically.
            </p>
          </div>

          {onThisDayEntries.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="w-5 h-5" />}
              title="No past-year entries for this date yet"
              description="As you write across seasons and years, your memories from this date will appear here."
            />
          ) : (
            <div className="space-y-3">
              {onThisDayEntries.map((entry) => (
                <Card
                  key={entry.id}
                  onClick={() => navigate(`/journal/${entry.journalId}?entry=${entry.id}`)}
                  className="p-5"
                >
                  <div className="flex items-center justify-between text-xs text-[var(--accent-strong)]">
                    <span>{entry.entryDate}</span>
                    <span>{journalMap.get(entry.journalId)?.name ?? 'Journal'}</span>
                  </div>
                  <h3 className="font-editorial text-xl font-medium mt-1">{entry.title}</h3>
                  <p className="text-sm text-[var(--text-secondary)] mt-1.5">{entry.excerpt}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
