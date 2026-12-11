import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Compass,
  Feather,
  Layers,
  Network,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  createValidatedEntry,
  createValidatedJournal,
  db,
  todayIsoDate,
} from '../db/database';
import { clearSampleContent } from '../db/seed';
import { useUniverse } from '../context/UniverseContext';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  JournalCover,
  Modal,
} from '../components/ui/Primitives';
import type { SanctuarySelection } from '../components/spatial/SanctuaryCanvas';

gsap.registerPlugin(ScrollTrigger);

const LazySanctuaryCanvas = React.lazy(
  () => import('../components/spatial/SanctuaryCanvas'),
);

const REFLECTION_PROMPTS = [
  'What detail from today deserves to be remembered a year from now?',
  'Where did your attention feel most whole and unhurried today?',
  'What assumption are you quietly outgrowing?',
  'Which conversation, passage, or observation stayed with you longest?',
];

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('webgl2')),
    );
  } catch {
    return false;
  }
}

export const HomePage: React.FC = () => {
  const { settings, updateUserSettings, setQuickCaptureOpen, replayIntro, notify } = useUniverse();
  const navigate = useNavigate();

  const journals = useLiveQuery(() => db.journals.toArray(), []) ?? [];
  const entries = useLiveQuery(() => db.entries.toArray(), []) ?? [];
  const docs = useLiveQuery(() => db.docs.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [confirmClearSamples, setConfirmClearSamples] = useState(false);
  const [reflectionText, setReflectionText] = useState('');
  const [savingReflection, setSavingReflection] = useState(false);
  const [spatialSelection, setSpatialSelection] = useState<SanctuarySelection | null>(null);

  const pageRef = useRef<HTMLDivElement>(null);
  const webglAvailable = useMemo(() => hasWebGL(), []);

  // GSAP ScrollTrigger chapter reveals
  useEffect(() => {
    if (settings.reducedMotion || !pageRef.current) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.sanctuary-reveal').forEach((section) => {
        gsap.fromTo(
          section,
          { opacity: 0, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 86%',
              once: true,
            },
          },
        );
      });
    }, pageRef);
    return () => ctx.revert();
  }, [settings.reducedMotion]);

  const today = todayIsoDate();
  const formattedToday = useMemo(
    () =>
      new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
    [],
  );

  const hasSampleContent = useMemo(
    () =>
      journals.some((j) => j.isSample) ||
      entries.some((e) => e.isSample) ||
      docs.some((d) => d.isSample) ||
      projects.some((p) => p.isSample),
    [journals, entries, docs, projects],
  );

  const entryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of entries) {
      if (!e.archived) map[e.journalId] = (map[e.journalId] ?? 0) + 1;
    }
    return map;
  }, [entries]);

  const recentEntries = useMemo(
    () =>
      [...entries]
        .filter((e) => !e.archived)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 4),
    [entries],
  );

  const recentDocs = useMemo(
    () =>
      [...docs]
        .filter((d) => !d.archived)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 4),
    [docs],
  );

  const favoriteJournals = useMemo(() => {
    const active = journals.filter((j) => !j.archived);
    const favs = active.filter((j) => j.favorite || j.pinned);
    return (favs.length > 0 ? favs : active).slice(0, 3);
  }, [journals]);

  const activeProjects = useMemo(
    () => projects.filter((p) => p.status === 'active' || p.status === 'envisioning').slice(0, 4),
    [projects],
  );

  const upcomingTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== 'done')
        .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
        .slice(0, 5),
    [tasks],
  );

  const onThisDayMemories = useMemo(() => {
    const monthDay = today.slice(5);
    const currentYear = today.slice(0, 4);
    return entries.filter(
      (e) => e.entryDate.slice(5) === monthDay && e.entryDate.slice(0, 4) !== currentYear,
    );
  }, [entries, today]);

  const totalWords = useMemo(
    () => entries.reduce((sum, e) => sum + (e.wordCount || 0), 0),
    [entries],
  );

  const todaysPrompt = REFLECTION_PROMPTS[new Date().getDate() % REFLECTION_PROMPTS.length];

  const handleSaveReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reflectionText.trim()) return;
    setSavingReflection(true);
    try {
      let targetJournal = journals.find((j) => !j.archived);
      if (!targetJournal) {
        targetJournal = await createValidatedJournal({
          name: 'Daily Reflections',
          description: 'Personal daily sanctuary',
          coverStyle: 'obsidian-linen',
          icon: 'feather',
          accentColor: '#C8A263',
          pinned: false,
          favorite: true,
          archived: false,
          isSample: false,
        });
      }
      const created = await createValidatedEntry({
        journalId: targetJournal.id,
        title: `Reflection — ${today}`,
        contentHtml: `<p><em>Prompt: ${todaysPrompt}</em></p><p>${reflectionText
          .trim()
          .replace(/\n/g, '<br>')}</p>`,
        entryDate: today,
        category: 'Daily Reflection',
        tags: ['reflection'],
      });
      setReflectionText('');
      notify({
        tone: 'success',
        title: 'Daily reflection saved',
        description: `Recorded in ${targetJournal.name}.`,
      });
      navigate(`/journal/${targetJournal.id}?entry=${created.id}`);
    } finally {
      setSavingReflection(false);
    }
  };

  const handleRemoveSamples = async () => {
    const removed = await clearSampleContent();
    await updateUserSettings({ onboardingCompleted: true });
    notify({
      tone: 'info',
      title: 'Example universe cleared',
      description: `Removed ${removed} example items. Your personal space is now purely yours.`,
    });
  };

  const startTemplateShortcut = (templateId: string) => {
    const targetJournal = journals.find((j) => !j.archived);
    if (targetJournal) {
      navigate(`/journal/${targetJournal.id}?template=${templateId}`);
    } else {
      navigate('/journal');
    }
  };

  const w = settings.homeWidgets;
  const showHero3D = settings.enable3D && webglAvailable;

  return (
    <div ref={pageRef} className="space-y-10">
      {/* FULL-BLEED 3D ARCHITECTURAL SANCTUARY HERO */}
      <section
        aria-label="Sovereignty 3D Sanctuary"
        className="relative min-h-[460px] sm:min-h-[540px] lg:min-h-[600px] border-b border-[var(--border-subtle)] overflow-hidden flex items-end"
      >
        {/* 3D WebGL Scene or Sculpted Fallback */}
        <div className="absolute inset-0 z-0">
          {showHero3D ? (
            <Suspense
              fallback={
                <div className="w-full h-full bg-[var(--bg-void)] flex items-center justify-center text-xs text-[var(--text-muted)]">
                  Illuminating 3D Sanctuary...
                </div>
              }
            >
              <LazySanctuaryCanvas
                journals={journals.filter((j) => !j.archived)}
                docs={docs.filter((d) => !d.archived)}
                projects={projects.filter((p) => p.status !== 'archived')}
                entryCounts={entryCounts}
                reducedMotion={settings.reducedMotion}
                theme={settings.theme}
                interactiveOrbit={true}
                onSelect={setSpatialSelection}
              />
            </Suspense>
          ) : (
            <div
              className="w-full h-full"
              style={{
                background:
                  settings.theme === 'dark'
                    ? 'radial-gradient(circle at 65% 38%, rgba(200,162,99,0.2) 0%, rgba(12,12,18,0.95) 60%, #070709 100%)'
                    : 'radial-gradient(circle at 65% 38%, rgba(143,104,49,0.18) 0%, #EFEAE0 70%)',
              }}
            />
          )}
        </div>

        {/* Subtle editorial scrim for guaranteed legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 pointer-events-none"
          style={{
            background:
              settings.theme === 'dark'
                ? 'linear-gradient(90deg, rgba(7,7,9,0.88) 0%, rgba(7,7,9,0.52) 48%, rgba(7,7,9,0.18) 100%), linear-gradient(180deg, transparent 40%, rgba(7,7,9,0.92) 100%)'
                : 'linear-gradient(90deg, rgba(247,243,234,0.9) 0%, rgba(247,243,234,0.45) 50%, transparent 100%), linear-gradient(180deg, transparent 45%, rgba(237,231,219,0.92) 100%)',
          }}
        />

        {/* Hero Foreground */}
        <div className="relative z-20 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6 pointer-events-none">
          <div className="max-w-xl space-y-3 pointer-events-auto">
            <div className="text-[11px] uppercase tracking-[0.22em] text-[var(--accent-strong)] font-medium">
              {formattedToday}
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight leading-[1.06]">
              Welcome back, {settings.displayName}
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {settings.universeTitle} — {entries.length}{' '}
              {entries.length === 1 ? 'entry' : 'entries'}, {docs.length} library{' '}
              {docs.length === 1 ? 'note' : 'notes'}, and {totalWords.toLocaleString()} words kept
              privately on your device.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Button variant="primary" onClick={() => startTemplateShortcut('free-writing')}>
                <Feather className="w-4 h-4" />
                Open Journal
              </Button>
              <Button variant="secondary" onClick={() => setQuickCaptureOpen(true)}>
                <Plus className="w-4 h-4" />
                Quick Capture
              </Button>
              <Button variant="secondary" onClick={() => navigate('/observatory')}>
                <Compass className="w-4 h-4 text-[var(--accent)]" />
                Full Observatory
              </Button>
            </div>
          </div>

          {/* Interactive 3D Selection Card or Controls */}
          <div className="flex flex-col items-start lg:items-end gap-2.5 pointer-events-auto">
            {spatialSelection && (
              <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-glass)] backdrop-blur-md border border-[var(--accent)]/40 max-w-xs w-full shadow-[var(--shadow-ambient)]">
                <div className="text-[10px] uppercase tracking-widest text-[var(--accent-strong)]">
                  {spatialSelection.subtitle}
                </div>
                <div className="font-editorial text-lg font-medium mt-0.5">
                  {spatialSelection.title}
                </div>
                <button
                  type="button"
                  onClick={() => navigate(spatialSelection.route)}
                  className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-strong)] hover:underline cursor-pointer"
                >
                  Open inside world <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={replayIntro}>
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
                Replay Opening
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setCustomizeOpen(true)}>
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Customize Home
              </Button>
            </div>

            {showHero3D && (
              <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                Drag to orbit · Click any floating volume · Scroll to enter workspace
                <ArrowDown className="w-3 h-3" />
              </span>
            )}
          </div>
        </div>
      </section>

      {/* EDITORIAL WORKSPACE CHAPTERS */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Sample Content Notice */}
        {hasSampleContent && (
          <div className="sanctuary-reveal rounded-[var(--radius-lg)] border border-[var(--accent)]/35 bg-[var(--accent-soft)]/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-strong)]">
                <Sparkles className="w-3.5 h-3.5" />
                Example Universe Loaded
              </div>
              <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                Sovereignty includes clearly marked example journals, notes, links, and projects so
                you can explore how the five worlds connect. Remove them anytime to start pure.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="shrink-0"
              onClick={() => setConfirmClearSamples(true)}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove Examples
            </Button>
          </div>
        )}

        {/* The Five Worlds Portal */}
        <section aria-label="The Five Worlds" className="sanctuary-reveal space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-wide">
              The Five Worlds
            </h2>
            <span className="text-xs text-[var(--text-muted)]">One connected architecture</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              {
                num: 'I',
                title: 'Journal',
                desc: `${journals.length} volumes · ${entries.length} entries`,
                to: '/journal',
                icon: <Feather className="w-4 h-4" />,
              },
              {
                num: 'II',
                title: 'Library',
                desc: `${docs.length} curated notes`,
                to: '/library',
                icon: <BookOpen className="w-4 h-4" />,
              },
              {
                num: 'III',
                title: 'Atlas',
                desc: 'Visual knowledge map',
                to: '/atlas',
                icon: <Network className="w-4 h-4" />,
              },
              {
                num: 'IV',
                title: 'Archive',
                desc: 'Calendar & timelines',
                to: '/archive',
                icon: <CalendarClock className="w-4 h-4" />,
              },
              {
                num: 'V',
                title: 'Studio',
                desc: `${projects.length} projects · ${tasks.length} tasks`,
                to: '/studio',
                icon: <Layers className="w-4 h-4" />,
              },
            ].map((world) => (
              <button
                key={world.to}
                type="button"
                onClick={() => navigate(world.to)}
                className="folio-frame p-4 rounded-[var(--radius-md)] text-left hover:border-[var(--accent)]/60 transition-all hover:-translate-y-0.5 cursor-pointer group"
              >
                <div className="flex items-center justify-between text-[var(--accent-strong)]">
                  <span className="font-display text-sm tracking-widest opacity-80">
                    {world.num}
                  </span>
                  {world.icon}
                </div>
                <div className="font-editorial text-xl font-medium mt-3 group-hover:text-[var(--accent-strong)] transition-colors">
                  {world.title}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">{world.desc}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Quick Writing Rituals */}
        {w.quickCapture && (
          <section
            aria-label="Writing shortcuts"
            className="sanctuary-reveal grid grid-cols-2 sm:grid-cols-4 gap-3"
          >
            <button
              type="button"
              onClick={() => startTemplateShortcut('daily-journal')}
              className="folio-frame p-4 rounded-[var(--radius-md)] hover:border-[var(--accent)]/50 text-left transition-colors cursor-pointer"
            >
              <Feather className="w-4 h-4 text-[var(--accent)] mb-2" />
              <div className="text-sm font-medium">Daily Chronicle</div>
              <div className="text-xs text-[var(--text-muted)]">Structured day sheet</div>
            </button>
            <button
              type="button"
              onClick={() => startTemplateShortcut('morning-pages')}
              className="folio-frame p-4 rounded-[var(--radius-md)] hover:border-[var(--accent)]/50 text-left transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[var(--accent)] mb-2" />
              <div className="text-sm font-medium">Morning Pages</div>
              <div className="text-xs text-[var(--text-muted)]">Unfiltered stream</div>
            </button>
            <button
              type="button"
              onClick={() => navigate('/library?new=1')}
              className="folio-frame p-4 rounded-[var(--radius-md)] hover:border-[var(--accent)]/50 text-left transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[var(--status-info)] mb-2" />
              <div className="text-sm font-medium">New Library Note</div>
              <div className="text-xs text-[var(--text-muted)]">Reference or idea</div>
            </button>
            <button
              type="button"
              onClick={() => setQuickCaptureOpen(true)}
              className="p-4 rounded-[var(--radius-md)] bg-[var(--accent-soft)] border border-[var(--accent)]/35 hover:border-[var(--accent)] text-left transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[var(--accent-strong)] mb-2" />
              <div className="text-sm font-medium text-[var(--accent-strong)]">Quick Capture</div>
              <div className="text-xs text-[var(--text-secondary)]">Instant thought or task</div>
            </button>
          </section>
        )}

        <div className="editorial-rule" />

        {/* Main Modular Editorial Grid */}
        <div className="sanctuary-reveal grid grid-cols-1 lg:grid-cols-12 gap-7">
          <div className="lg:col-span-7 space-y-7">
            {/* Daily Reflection */}
            {w.dailyReflection && (
              <Card className="p-5 sm:p-6 folio-frame">
                <div className="text-[11px] uppercase tracking-[0.18em] text-[var(--accent-strong)] font-medium">
                  Daily Reflection
                </div>
                <h2 className="font-editorial text-xl sm:text-2xl font-medium mt-1.5 leading-snug">
                  {todaysPrompt}
                </h2>
                <form onSubmit={handleSaveReflection} className="mt-4 space-y-3">
                  <textarea
                    rows={3}
                    value={reflectionText}
                    onChange={(e) => setReflectionText(e.target.value)}
                    placeholder="Write a brief reflection directly to your journal..."
                    className="w-full text-sm px-3.5 py-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-medium)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={savingReflection || !reflectionText.trim()}
                    >
                      {savingReflection ? 'Recording...' : 'Save to Journal'}
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            {/* Recent Entries */}
            {w.recentEntries && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-medium">Recent Chronicles</h2>
                  <button
                    type="button"
                    onClick={() => navigate('/journal')}
                    className="text-xs text-[var(--accent-strong)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    Open Journal <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {recentEntries.length === 0 ? (
                  <Card className="p-5 text-sm text-[var(--text-muted)]">
                    No journal entries yet. Open a journal to write your first page.
                  </Card>
                ) : (
                  <div className="space-y-2.5">
                    {recentEntries.map((entry) => (
                      <Card
                        key={entry.id}
                        onClick={() => navigate(`/journal/${entry.journalId}?entry=${entry.id}`)}
                        className="p-4 folio-frame"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                          <span>
                            {entry.entryDate} · {entry.category}
                          </span>
                          <div className="flex items-center gap-2">
                            {entry.isSample && <Badge>Example</Badge>}
                            <span>{entry.wordCount} words</span>
                          </div>
                        </div>
                        <h3 className="font-editorial text-lg font-medium mt-1 text-[var(--text-primary)]">
                          {entry.title || 'Untitled Entry'}
                        </h3>
                        {entry.excerpt && (
                          <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                            {entry.excerpt}
                          </p>
                        )}
                      </Card>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* On This Day */}
            {w.onThisDay && onThisDayMemories.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-medium flex items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-[var(--accent)]" />
                    On This Day
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate('/archive')}
                    className="text-xs text-[var(--accent-strong)] hover:underline cursor-pointer"
                  >
                    Open Archive
                  </button>
                </div>
                <div className="space-y-2.5">
                  {onThisDayMemories.map((mem) => (
                    <Card
                      key={mem.id}
                      onClick={() => navigate(`/journal/${mem.journalId}?entry=${mem.id}`)}
                      className="p-4 border-[var(--accent)]/30"
                    >
                      <div className="text-[11px] uppercase tracking-wider text-[var(--accent-strong)]">
                        {mem.entryDate}
                      </div>
                      <div className="font-editorial text-lg font-medium mt-0.5">{mem.title}</div>
                      <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                        {mem.excerpt}
                      </p>
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </div>

          <div className="lg:col-span-5 space-y-7">
            {/* Favorite Journals */}
            {w.favoriteJournals && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-medium">Favorite Volumes</h2>
                  <button
                    type="button"
                    onClick={() => navigate('/journal')}
                    className="text-xs text-[var(--accent-strong)] hover:underline cursor-pointer"
                  >
                    All Volumes
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
                  {favoriteJournals.map((j) => (
                    <button
                      key={j.id}
                      type="button"
                      onClick={() => navigate(`/journal/${j.id}`)}
                      className="text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
                    >
                      <JournalCover
                        name={j.name}
                        coverStyle={j.coverStyle}
                        icon={j.icon}
                        accentColor={j.accentColor}
                        entryCount={entryCounts[j.id] ?? 0}
                        compact
                      />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Active Projects */}
            {w.activeProjects && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-medium">Active Studio Craft</h2>
                  <button
                    type="button"
                    onClick={() => navigate('/studio')}
                    className="text-xs text-[var(--accent-strong)] hover:underline cursor-pointer"
                  >
                    Open Studio
                  </button>
                </div>
                {activeProjects.length === 0 ? (
                  <Card className="p-4 text-xs text-[var(--text-muted)]">
                    No active projects yet.
                  </Card>
                ) : (
                  <div className="space-y-2">
                    {activeProjects.map((p) => {
                      const pTasks = tasks.filter((t) => t.projectId === p.id);
                      const doneCount = pTasks.filter((t) => t.status === 'done').length;
                      return (
                        <Card
                          key={p.id}
                          onClick={() => navigate(`/studio?project=${p.id}`)}
                          className="p-3.5 folio-frame"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-sm flex items-center gap-2">
                              <Layers className="w-3.5 h-3.5 text-[var(--accent)]" />
                              {p.title}
                            </span>
                            <Badge tone="accent">{p.status}</Badge>
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] mt-1.5 flex justify-between">
                            <span>
                              {doneCount}/{pTasks.length} tasks done
                            </span>
                            {p.deadline && <span>Target {p.deadline}</span>}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Upcoming Tasks */}
            {w.upcomingTasks && upcomingTasks.length > 0 && (
              <section className="space-y-2.5">
                <h2 className="font-display text-2xl font-medium">Upcoming Tasks</h2>
                <Card className="p-3 divide-y divide-[var(--border-subtle)] folio-frame">
                  {upcomingTasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => navigate('/studio')}
                      className="w-full py-2.5 px-1.5 flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-interactive)] rounded cursor-pointer"
                    >
                      <span className="flex items-center gap-2 text-xs text-[var(--text-primary)] truncate">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                        <span className="truncate">{t.title}</span>
                      </span>
                      {t.dueDate && (
                        <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                          {t.dueDate}
                        </span>
                      )}
                    </button>
                  ))}
                </Card>
              </section>
            )}

            {/* Recent Library Notes */}
            {w.recentDocs && recentDocs.length > 0 && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-medium">Library Shelf</h2>
                  <button
                    type="button"
                    onClick={() => navigate('/library')}
                    className="text-xs text-[var(--accent-strong)] hover:underline cursor-pointer"
                  >
                    Browse Library
                  </button>
                </div>
                <div className="space-y-2">
                  {recentDocs.map((d) => (
                    <Card
                      key={d.id}
                      onClick={() => navigate(`/library?doc=${d.id}`)}
                      className="p-3.5 folio-frame"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium truncate">{d.title}</span>
                        <Badge>{d.kind}</Badge>
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>

      {/* Modular Home Customization Modal */}
      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customize Personal Home"
        subtitle="Choose which chapters appear on your sanctuary home screen"
      >
        <div className="space-y-2.5">
          {(
            [
              ['dailyReflection', 'Daily Reflection Prompt'],
              ['quickCapture', 'Writing & Capture Shortcuts'],
              ['recentEntries', 'Recent Journal Chronicles'],
              ['favoriteJournals', 'Favorite Journal Volumes'],
              ['onThisDay', 'On This Day Memories'],
              ['activeProjects', 'Active Studio Projects'],
              ['upcomingTasks', 'Upcoming Tasks'],
              ['recentDocs', 'Recently Opened Library Notes'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 p-3 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer"
            >
              <span className="text-sm">{label}</span>
              <input
                type="checkbox"
                checked={settings.homeWidgets[key]}
                onChange={(e) =>
                  updateUserSettings({
                    homeWidgets: { ...settings.homeWidgets, [key]: e.target.checked },
                  })
                }
                className="w-4 h-4 accent-[var(--accent)]"
              />
            </label>
          ))}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmClearSamples}
        onClose={() => setConfirmClearSamples(false)}
        onConfirm={handleRemoveSamples}
        title="Remove Example Content?"
        message="This will remove all built-in example journals, entries, library notes, and sample projects while preserving everything you created yourself."
        confirmLabel="Remove Examples"
        danger={false}
      />
    </div>
  );
};
