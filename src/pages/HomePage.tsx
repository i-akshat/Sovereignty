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
  CalendarDays,
  Check,
  CheckCircle2,
  Compass,
  Feather,
  Globe,
  Layers3,
  Lock,
  Plus,
  Settings2,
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
import { Badge, Button, Card, ConfirmDialog, JournalCover, Modal } from '../components/ui/Primitives';
import type { SanctuarySelection } from '../components/spatial/SanctuaryScene';
import { useReducedMotion } from '../utils/useReducedMotion';
import { useSceneStore } from '../store/sceneStore';

gsap.registerPlugin(ScrollTrigger);

const LazySanctuaryScene = React.lazy(
  () => import('../components/spatial/SanctuaryView'),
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

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[char];
  });
}

function readableDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function shortDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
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
  const [freeOrbit, setFreeOrbit] = useState(false);
  const reducedMotion = useReducedMotion(settings.reducedMotion);
  const pageRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const webglAvailable = useMemo(() => hasWebGL(), []);

  // Scroll-choreographed 3D camera + editorial chapter reveals via GSAP ScrollTrigger
  useEffect(() => {
    if (reducedMotion || !pageRef.current) return;
    const ctx = gsap.context(() => {
      if (heroRef.current) {
        ScrollTrigger.create({
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => useSceneStore.getState().setHomeScroll(self.progress),
        });
      }

      gsap.utils.toArray<HTMLElement>('.home-reveal').forEach((section) => {
        gsap.fromTo(
          section,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: 'power2.out',
            scrollTrigger: { trigger: section, start: 'top 88%', once: true },
          },
        );
      });
    }, pageRef);
    return () => {
      useSceneStore.getState().setHomeScroll(0);
      ctx.revert();
    };
  }, [reducedMotion]);

  const today = todayIsoDate();
  const dateLabel = useMemo(() => readableDate(today), [today]);
  const todaysPrompt =
    REFLECTION_PROMPTS[new Date(`${today}T12:00:00`).getDate() % REFLECTION_PROMPTS.length];

  const activeJournals = useMemo(() => journals.filter((journal) => !journal.archived), [journals]);
  const activeEntries = useMemo(
    () => entries.filter((entry) => !entry.archived && !entry.vaulted),
    [entries],
  );
  const activeDocs = useMemo(() => docs.filter((doc) => !doc.archived), [docs]);

  const publicCount = useMemo(
    () =>
      activeEntries.filter((e) => e.visibility === 'public').length +
      activeDocs.filter((d) => d.visibility === 'public').length,
    [activeEntries, activeDocs],
  );

  const entryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const entry of activeEntries) counts[entry.journalId] = (counts[entry.journalId] ?? 0) + 1;
    return counts;
  }, [activeEntries]);

  const hasSampleContent = useMemo(
    () =>
      journals.some((journal) => journal.isSample) ||
      entries.some((entry) => entry.isSample) ||
      docs.some((doc) => doc.isSample) ||
      projects.some((project) => project.isSample),
    [journals, entries, docs, projects],
  );

  const recentEntries = useMemo(
    () => [...activeEntries].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5),
    [activeEntries],
  );
  const recentDocs = useMemo(
    () => [...activeDocs].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4),
    [activeDocs],
  );
  const favoriteJournals = useMemo(() => {
    const favorites = activeJournals.filter((journal) => journal.favorite || journal.pinned);
    return (favorites.length ? favorites : activeJournals).slice(0, 3);
  }, [activeJournals]);
  const activeProjects = useMemo(
    () =>
      projects.filter((project) => project.status === 'active' || project.status === 'envisioning').slice(0, 3),
    [projects],
  );
  const upcomingTasks = useMemo(
    () =>
      tasks
        .filter((task) => task.status !== 'done')
        .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
        .slice(0, 4),
    [tasks],
  );
  const onThisDayMemories = useMemo(
    () =>
      entries
        .filter(
          (entry) =>
            !entry.vaulted &&
            entry.entryDate.slice(5) === today.slice(5) &&
            entry.entryDate.slice(0, 4) !== today.slice(0, 4),
        )
        .sort((a, b) => b.entryDate.localeCompare(a.entryDate))
        .slice(0, 3),
    [entries, today],
  );
  const totalWords = useMemo(
    () => activeEntries.reduce((sum, entry) => sum + (entry.wordCount || 0), 0),
    [activeEntries],
  );

  const openTodayPage = () => {
    const todayEntry = activeEntries.find((entry) => entry.entryDate === today);
    if (todayEntry) {
      navigate(`/journal/${todayEntry.journalId}?entry=${todayEntry.id}`);
      return;
    }
    const journal = activeJournals[0];
    navigate(journal ? `/journal/${journal.id}?template=daily-journal` : '/journal');
  };

  const startTemplateShortcut = (templateId: string) => {
    const journal = activeJournals[0];
    navigate(journal ? `/journal/${journal.id}?template=${templateId}` : '/journal');
  };

  const handleSaveReflection = async (event: React.FormEvent) => {
    event.preventDefault();
    const reflection = reflectionText.trim();
    if (!reflection || savingReflection) return;
    setSavingReflection(true);
    try {
      let targetJournal = activeJournals[0];
      if (!targetJournal) {
        targetJournal = await createValidatedJournal({
          name: 'Daily Reflections',
          description: 'A quiet place for the day’s small truths.',
          coverStyle: 'botanical-folio',
          icon: 'feather',
          accentColor: '#75836C',
          pinned: false,
          favorite: true,
          archived: false,
          isSample: false,
        });
      }
      const created = await createValidatedEntry({
        journalId: targetJournal.id,
        title: `Reflection — ${today}`,
        contentHtml: `<p><em>Prompt: ${escapeHtml(todaysPrompt)}</em></p><p>${escapeHtml(reflection).replace(/\n/g, '<br>')}</p>`,
        entryDate: today,
        category: 'Daily Reflection',
        tags: ['reflection'],
      });
      setReflectionText('');
      notify({ tone: 'success', title: 'Reflection saved', description: `Kept in ${targetJournal.name}.` });
      navigate(`/journal/${targetJournal.id}?entry=${created.id}`);
    } catch {
      notify({
        tone: 'error',
        title: 'Could not save this reflection',
        description: 'Your writing is still here. Try again in a moment.',
      });
    } finally {
      setSavingReflection(false);
    }
  };

  const handleRemoveSamples = async () => {
    try {
      const removed = await clearSampleContent();
      await updateUserSettings({ onboardingCompleted: true });
      notify({
        tone: 'info',
        title: 'Example content removed',
        description: `${removed} example items cleared from this device.`,
      });
    } catch {
      notify({ tone: 'error', title: 'Example content could not be removed' });
    }
  };

  const widgets = settings.homeWidgets;
  const showHero3D = settings.enable3D && webglAvailable;

  return (
    <div ref={pageRef} className="home-page">
      {/* FULL-BLEED 3D DIARY SANCTUARY HERO */}
      <section
        ref={heroRef}
        className="sanctuary-hero-stage"
        aria-label="Your 3D diary sanctuary"
      >
        <div className="absolute inset-0 z-10">
          {showHero3D ? (
            <Suspense fallback={<div className="home-scene-fallback">Opening your desk…</div>}>
              <LazySanctuaryScene
                viewClassName="home-spatial-view"
                journals={activeJournals}
                docs={activeDocs}
                projects={projects.filter((project) => project.status !== 'archived')}
                entryCounts={entryCounts}
                reducedMotion={reducedMotion}
                theme={settings.theme}
                interactiveOrbit={freeOrbit}
                onSelect={setSpatialSelection}
              />
            </Suspense>
          ) : (
            <div className="home-scene-fallback" aria-hidden="true">
              <div className="home-fallback-book">
                <span /> <i />
                <b />
              </div>
            </div>
          )}
        </div>

        <div className="sanctuary-hero-scrim" aria-hidden="true" />

        {/* Asymmetric Editorial Foreground */}
        <div className="relative z-22 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-14 flex flex-col lg:flex-row lg:items-end justify-between gap-8 pointer-events-none">
          <div className="max-w-xl space-y-4 pointer-events-auto">
            <div className="home-eyebrow">
              <span className="home-eyebrow-dot" /> {dateLabel}
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight leading-[1.04]">
              For the days<br />
              <em className="italic text-[var(--accent-strong)]">you want back.</em>
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-lg">
              Private pages stay in this browser with no app password. Mark a page Public to add it to this device’s reader; export an HTML edition when you choose to share it. Nothing is uploaded.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Button variant="primary" size="lg" onClick={openTodayPage}>
                <Feather className="w-4 h-4" /> Write today’s page
              </Button>
              <Button variant="secondary" size="lg" onClick={() => navigate('/public')}>
                <Globe className="w-4 h-4 text-[var(--accent)]" /> Your public pages ({publicCount})
              </Button>
              <Button variant="ghost" size="lg" onClick={() => setQuickCaptureOpen(true)}>
                <Plus className="w-4 h-4" /> Catch a thought
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[var(--status-success)]" />
                Private by default · No main-app password
              </span>
              <button
                type="button"
                onClick={replayIntro}
                className="inline-flex items-center gap-1 text-[var(--accent-strong)] hover:underline cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" /> Replay 3D opening
              </button>
            </div>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-3 pointer-events-auto">
            {spatialSelection && (
              <button
                className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-glass)] backdrop-blur-md border border-[var(--accent)]/45 max-w-xs w-full text-left shadow-[var(--shadow-ambient)] cursor-pointer hover:border-[var(--accent)] transition-colors"
                type="button"
                onClick={() => navigate(spatialSelection.route)}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-widest text-[var(--accent-strong)]">
                    {spatialSelection.subtitle}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[var(--accent-strong)]" />
                </div>
                <strong className="font-editorial text-lg font-medium block mt-1">
                  {spatialSelection.title}
                </strong>
              </button>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => navigate('/observatory')}>
                <Compass className="w-3.5 h-3.5 text-[var(--accent)]" /> Full Observatory
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCustomizeOpen(true)}
                aria-label="Customize home page"
              >
                <Settings2 className="w-3.5 h-3.5" /> Customize
              </Button>
            </div>

            {showHero3D && (
              <span className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-1.5">
                {freeOrbit ? 'Drag to explore · Select any volume' : 'Scroll to open the diary · Select any volume'}
                <ArrowDown className="w-3 h-3" />
              </span>
            )}
            {showHero3D && (
              <button
                type="button"
                aria-pressed={freeOrbit}
                onClick={() => setFreeOrbit((enabled) => !enabled)}
                className="text-[11px] text-[var(--accent-strong)] hover:underline cursor-pointer"
              >
                {freeOrbit ? 'Return to guided scene' : 'Explore the scene freely'}
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="home-wrap">
        {hasSampleContent && (
          <aside className="home-samples home-reveal">
            <div>
              <Sparkles className="w-4 h-4" />
              <p>
                <strong>A few pages to get you started.</strong> Example writing is clearly marked and can be removed whenever you’re ready.
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setConfirmClearSamples(true)}>
              <Trash2 className="w-3.5 h-3.5" /> Remove examples
            </Button>
          </aside>
        )}

        <section className="home-ledger home-reveal" aria-label="Your writing at a glance">
          <div className="home-ledger-item">
            <span>Pages kept</span>
            <strong>{activeEntries.length.toLocaleString()}</strong>
          </div>
          <div className="home-ledger-item">
            <span>Words written</span>
            <strong>{totalWords.toLocaleString()}</strong>
          </div>
          <div className="home-ledger-item">
            <span>Journals</span>
            <strong>{activeJournals.length}</strong>
          </div>
          <div className="home-ledger-item">
            <span>Public pages</span>
            <strong>{publicCount}</strong>
          </div>
          <span className="home-ledger-foot">A personal chronicle, growing in its own time.</span>
        </section>

        {widgets.quickCapture && (
          <section className="home-shortcuts home-reveal" aria-label="Start something">
            <div className="home-section-heading">
              <div>
                <span className="home-kicker">A GOOD PLACE TO BEGIN</span>
                <h2>Start with what’s here.</h2>
              </div>
            </div>
            <div className="home-shortcut-list">
              <button type="button" onClick={openTodayPage}>
                <span className="home-shortcut-mark">
                  <Feather className="w-4 h-4" />
                </span>
                <span>
                  <strong>Today’s page</strong>
                  <small>Write a little, or a lot.</small>
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => startTemplateShortcut('morning-pages')}>
                <span className="home-shortcut-mark">
                  <BookOpen className="w-4 h-4" />
                </span>
                <span>
                  <strong>Morning pages</strong>
                  <small>Let the thoughts land.</small>
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => navigate('/library?new=1')}>
                <span className="home-shortcut-mark">
                  <Plus className="w-4 h-4" />
                </span>
                <span>
                  <strong>Keep a reference</strong>
                  <small>Save a passage or an idea.</small>
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        <div className="home-writing-grid">
          <div className="home-main-column">
            {widgets.dailyReflection && (
              <section className="home-reflection home-reveal">
                <div className="home-reflection-top">
                  <span className="home-kicker">A QUESTION FOR TODAY</span>
                  <CalendarDays className="w-4 h-4" />
                </div>
                <h2>{todaysPrompt}</h2>
                <form onSubmit={handleSaveReflection}>
                  <textarea
                    rows={4}
                    value={reflectionText}
                    onChange={(event) => setReflectionText(event.target.value)}
                    placeholder="Start anywhere…"
                    aria-label="Write your daily reflection"
                  />
                  <div className="home-reflection-footer">
                    <span>Saved privately in your journal</span>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={savingReflection || !reflectionText.trim()}
                    >
                      {savingReflection ? 'Saving…' : 'Keep this reflection'}{' '}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </form>
              </section>
            )}

            {widgets.recentEntries && (
              <section className="home-section home-reveal">
                <div className="home-section-heading">
                  <div>
                    <span className="home-kicker">YOUR RECENT PAGES</span>
                    <h2>Back where you left off.</h2>
                  </div>
                  <button type="button" onClick={() => navigate('/journal')}>
                    All pages <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {recentEntries.length ? (
                  <div className="home-entry-list">
                    {recentEntries.map((entry) => (
                      <button
                        key={entry.id}
                        className="home-entry-row"
                        type="button"
                        onClick={() => navigate(`/journal/${entry.journalId}?entry=${entry.id}`)}
                      >
                        <span className="home-entry-date">{shortDate(entry.entryDate)}</span>
                        <span className="home-entry-copy">
                          <strong>{entry.title || 'Untitled page'}</strong>
                          <small>{entry.excerpt || entry.category}</small>
                        </span>
                        <span className="home-entry-meta">
                          {entry.wordCount} words
                          {entry.visibility === 'public' && <Badge tone="accent">Public</Badge>}
                          {entry.isSample && <Badge>Example</Badge>}
                        </span>
                        <ArrowUpRight className="home-entry-arrow w-4 h-4" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="home-empty">
                    <p>Your first page is waiting.</p>
                    <Button variant="secondary" size="sm" onClick={openTodayPage}>
                      <Feather className="w-3.5 h-3.5" /> Write a page
                    </Button>
                  </div>
                )}
              </section>
            )}

            {widgets.onThisDay && onThisDayMemories.length > 0 && (
              <section className="home-memory home-reveal">
                <div className="home-section-heading">
                  <div>
                    <span className="home-kicker">A PAGE FROM ANOTHER YEAR</span>
                    <h2>This day, before.</h2>
                  </div>
                  <button type="button" onClick={() => navigate('/archive')}>
                    Visit the archive <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {onThisDayMemories.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    className="home-memory-row"
                    onClick={() => navigate(`/journal/${entry.journalId}?entry=${entry.id}`)}
                  >
                    <span>{shortDate(entry.entryDate)}</span>
                    <strong>{entry.title || 'Untitled page'}</strong>
                    <small>{entry.excerpt || 'Open this page again.'}</small>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                ))}
              </section>
            )}
          </div>

          <aside className="home-side-column">
            {widgets.favoriteJournals && (
              <section className="home-section home-reveal">
                <div className="home-section-heading">
                  <div>
                    <span className="home-kicker">YOUR NOTEBOOKS</span>
                    <h2>Volumes.</h2>
                  </div>
                  <button type="button" onClick={() => navigate('/journal')} aria-label="Open all journals">
                    All <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {favoriteJournals.length ? (
                  <div className="home-volume-list">
                    {favoriteJournals.map((journal) => (
                      <button
                        type="button"
                        key={journal.id}
                        onClick={() => navigate(`/journal/${journal.id}`)}
                      >
                        <JournalCover
                          name={journal.name}
                          coverStyle={journal.coverStyle}
                          icon={journal.icon}
                          accentColor={journal.accentColor}
                          entryCount={entryCounts[journal.id] ?? 0}
                          compact
                        />
                        <span className="home-volume-arrow">
                          <ArrowUpRight className="w-4 h-4" />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <Card className="home-empty">
                    <p>No notebooks yet.</p>
                    <Button variant="secondary" size="sm" onClick={() => navigate('/journal')}>
                      <Plus className="w-3.5 h-3.5" /> Make your first journal
                    </Button>
                  </Card>
                )}
              </section>
            )}

            {(widgets.activeProjects || widgets.upcomingTasks) && (
              <section className="home-section home-reveal">
                <div className="home-section-heading">
                  <div>
                    <span className="home-kicker">THINGS IN MOTION</span>
                    <h2>On your mind.</h2>
                  </div>
                  <button type="button" onClick={() => navigate('/studio')}>
                    Studio <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {widgets.activeProjects && activeProjects.length > 0 && (
                  <div className="home-project-list">
                    {activeProjects.map((project) => {
                      const related = tasks.filter((task) => task.projectId === project.id);
                      const done = related.filter((task) => task.status === 'done').length;
                      return (
                        <button
                          type="button"
                          key={project.id}
                          onClick={() => navigate(`/studio?project=${project.id}`)}
                        >
                          <span className="home-project-mark">
                            <Layers3 className="w-4 h-4" />
                          </span>
                          <span>
                            <strong>{project.title}</strong>
                            <small>
                              {done} of {related.length} steps done
                            </small>
                          </span>
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      );
                    })}
                  </div>
                )}
                {widgets.upcomingTasks && upcomingTasks.length > 0 && (
                  <div className="home-task-list">
                    {upcomingTasks.map((task) => (
                      <button type="button" key={task.id} onClick={() => navigate('/studio')}>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{task.title}</span>
                        {task.dueDate && <time>{shortDate(task.dueDate)}</time>}
                      </button>
                    ))}
                  </div>
                )}
                {(!activeProjects.length || !widgets.activeProjects) &&
                  (!upcomingTasks.length || !widgets.upcomingTasks) && (
                    <p className="home-muted-note">Leave a little room for the next thing.</p>
                  )}
              </section>
            )}

            {widgets.recentDocs && (
              <section className="home-section home-reveal">
                <div className="home-section-heading">
                  <div>
                    <span className="home-kicker">YOUR REFERENCE SHELF</span>
                    <h2>Collected thoughts.</h2>
                  </div>
                  <button type="button" onClick={() => navigate('/library')}>
                    Library <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {recentDocs.length ? (
                  <div className="home-note-list">
                    {recentDocs.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => navigate(`/library?doc=${doc.id}`)}
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>
                          <strong>{doc.title}</strong>
                          <small>
                            {doc.kind}
                            {doc.tags.length ? ` · ${doc.tags.slice(0, 2).join(', ')}` : ''}
                          </small>
                        </span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="home-muted-note">Passages and ideas you collect will live here.</p>
                )}
              </section>
            )}
          </aside>
        </div>

        <footer className="home-footer">
          <span>SOVEREIGNTY</span>
          <span>A private diary with open chronicles when you choose.</span>
          <button type="button" onClick={() => navigate('/public')}>
            Open local public reader <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </footer>
      </div>

      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Make this page yours"
        subtitle="Show the parts of your workspace you want close by."
      >
        <div className="home-widget-options">
          {(
            [
              ['dailyReflection', 'Daily question', 'A prompt and a small writing space.'],
              ['quickCapture', 'Writing shortcuts', 'Quick ways to start a page or note.'],
              ['recentEntries', 'Recent pages', 'Return to your latest journal entries.'],
              ['favoriteJournals', 'Notebooks', 'Keep your favorite journals nearby.'],
              ['onThisDay', 'This day, before', 'Find entries from this date in past years.'],
              ['activeProjects', 'Projects', 'Keep current work in view.'],
              ['upcomingTasks', 'Upcoming tasks', 'See the next few things to do.'],
              ['recentDocs', 'Reference shelf', 'Return to collected notes and ideas.'],
            ] as const
          ).map(([key, title, description]) => (
            <label key={key}>
              <span>
                <strong>{title}</strong>
                <small>{description}</small>
              </span>
              <input
                type="checkbox"
                checked={widgets[key]}
                onChange={(event) =>
                  updateUserSettings({
                    homeWidgets: { ...widgets, [key]: event.target.checked },
                  })
                }
              />
              <Check className="w-3.5 h-3.5" />
            </label>
          ))}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmClearSamples}
        onClose={() => setConfirmClearSamples(false)}
        onConfirm={handleRemoveSamples}
        title="Remove example content?"
        message="This clears the built-in journals, entries, library notes, links, and sample projects. Your own writing and notes stay in place."
        confirmLabel="Remove examples"
        danger={false}
      />
    </div>
  );
};
