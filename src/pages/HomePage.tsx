import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Compass,
  Feather,
  Layers,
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
import { Badge, Button, Card, ConfirmDialog, JournalCover, Modal } from '../components/ui/Primitives';

const REFLECTION_PROMPTS = [
  'What detail from today deserves to be remembered a year from now?',
  'Where did your attention feel most whole and unhurried today?',
  'What assumption are you quietly outgrowing?',
  'Which conversation, passage, or observation stayed with you longest?',
];

export const HomePage: React.FC = () => {
  const { settings, updateUserSettings, setQuickCaptureOpen, notify } = useUniverse();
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
    const monthDay = today.slice(5); // MM-DD
    const currentYear = today.slice(0, 4);
    return entries.filter(
      (e) => e.entryDate.slice(5) === monthDay && e.entryDate.slice(0, 4) !== currentYear,
    );
  }, [entries, today]);

  const totalWords = useMemo(
    () => entries.reduce((sum, e) => sum + (e.wordCount || 0), 0),
    [entries],
  );

  const promptIndex = new Date().getDate() % REFLECTION_PROMPTS.length;
  const todaysPrompt = REFLECTION_PROMPTS[promptIndex];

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

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
      {/* Header & Welcome */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-[var(--accent-strong)] font-medium">
            {formattedToday}
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium tracking-tight mt-1.5">
            Welcome back, {settings.displayName}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-xl">
            {settings.universeTitle} — {entries.length} {entries.length === 1 ? 'entry' : 'entries'},{' '}
            {docs.length} library {docs.length === 1 ? 'note' : 'notes'}, and{' '}
            {totalWords.toLocaleString()} words stored privately on this device.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {settings.enable3D && (
            <Button variant="secondary" size="sm" onClick={() => navigate('/observatory')}>
              <Compass className="w-3.5 h-3.5 text-[var(--accent)]" />
              Enter Observatory
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={() => setCustomizeOpen(true)}>
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Customize Home
          </Button>
        </div>
      </header>

      {/* Onboarding & Sample Content Notice */}
      {hasSampleContent && (
        <div className="rounded-[var(--radius-lg)] border border-[var(--accent)]/30 bg-[var(--accent-soft)]/45 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-strong)]">
              <Sparkles className="w-3.5 h-3.5" />
              Example Universe Loaded
            </div>
            <p className="text-sm text-[var(--text-primary)] leading-relaxed">
              Sovereignty includes clearly marked example journals, notes, links, and projects so you
              can explore how the five worlds connect. Remove them anytime to begin with a blank slate.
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

      {/* Quick Writing Shortcuts */}
      {w.quickCapture && (
        <section aria-label="Writing shortcuts" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => startTemplateShortcut('daily-journal')}
            className="p-3.5 rounded-[var(--radius-md)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 text-left transition-colors cursor-pointer"
          >
            <Feather className="w-4 h-4 text-[var(--accent)] mb-2" />
            <div className="text-sm font-medium">Daily Chronicle</div>
            <div className="text-xs text-[var(--text-muted)]">Structured day sheet</div>
          </button>
          <button
            type="button"
            onClick={() => startTemplateShortcut('morning-pages')}
            className="p-3.5 rounded-[var(--radius-md)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 text-left transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[var(--accent)] mb-2" />
            <div className="text-sm font-medium">Morning Pages</div>
            <div className="text-xs text-[var(--text-muted)]">Unfiltered stream</div>
          </button>
          <button
            type="button"
            onClick={() => navigate('/library?new=1')}
            className="p-3.5 rounded-[var(--radius-md)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 text-left transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[var(--status-info)] mb-2" />
            <div className="text-sm font-medium">New Library Note</div>
            <div className="text-xs text-[var(--text-muted)]">Reference or idea</div>
          </button>
          <button
            type="button"
            onClick={() => setQuickCaptureOpen(true)}
            className="p-3.5 rounded-[var(--radius-md)] bg-[var(--accent-soft)] border border-[var(--accent)]/30 hover:border-[var(--accent)] text-left transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[var(--accent-strong)] mb-2" />
            <div className="text-sm font-medium text-[var(--accent-strong)]">Quick Capture</div>
            <div className="text-xs text-[var(--text-secondary)]">Instant thought or task</div>
          </button>
        </section>
      )}

      {/* Main Modular Bento */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* Daily Reflection */}
          {w.dailyReflection && (
            <Card className="p-5 sm:p-6">
              <div className="text-[11px] uppercase tracking-[0.15em] text-[var(--accent-strong)] font-medium">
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
                <h2 className="font-editorial text-xl font-medium">Recent Entries</h2>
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
                      className="p-4"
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
                <h2 className="font-editorial text-xl font-medium flex items-center gap-2">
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
                    className="p-4 border-[var(--accent)]/25"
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

        {/* Right Column */}
        <div className="lg:col-span-5 space-y-6">
          {/* Favorite Journals */}
          {w.favoriteJournals && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-xl font-medium">Favorite Journals</h2>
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
                      entryCount={entries.filter((e) => e.journalId === j.id && !e.archived).length}
                      compact
                    />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Active Projects & Upcoming Tasks */}
          {w.activeProjects && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-xl font-medium">Active Studio Projects</h2>
                <button
                  type="button"
                  onClick={() => navigate('/studio')}
                  className="text-xs text-[var(--accent-strong)] hover:underline cursor-pointer"
                >
                  Open Studio
                </button>
              </div>
              {activeProjects.length === 0 ? (
                <Card className="p-4 text-xs text-[var(--text-muted)]">No active projects yet.</Card>
              ) : (
                <div className="space-y-2">
                  {activeProjects.map((p) => {
                    const pTasks = tasks.filter((t) => t.projectId === p.id);
                    const doneCount = pTasks.filter((t) => t.status === 'done').length;
                    return (
                      <Card
                        key={p.id}
                        onClick={() => navigate(`/studio?project=${p.id}`)}
                        className="p-3.5"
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

          {w.upcomingTasks && upcomingTasks.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="font-editorial text-xl font-medium">Upcoming Tasks</h2>
              <Card className="p-3 divide-y divide-[var(--border-subtle)]">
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

          {/* Recent Library Docs */}
          {w.recentDocs && recentDocs.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-editorial text-xl font-medium">Recently Opened Library</h2>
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
                    className="p-3.5"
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

      {/* Modular Home Customization Modal */}
      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customize Personal Home"
        subtitle="Choose which sections appear on your sanctuary home screen"
      >
        <div className="space-y-2.5">
          {(
            [
              ['dailyReflection', 'Daily Reflection Prompt'],
              ['quickCapture', 'Writing & Capture Shortcuts'],
              ['recentEntries', 'Recent Journal Entries'],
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
