import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  BookPlus,
  CloudSun,
  Copy,
  Download,
  Edit3,
  FolderInput,
  Globe,
  Heart,
  Lock,
  LockKeyhole,
  MapPin,
  MoreVertical,
  Pin,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  clearRecoveryDraft,
  computeTextMetrics,
  createValidatedEntry,
  createValidatedJournal,
  db,
  loadRecoveryDraft,
  patchRecord,
  saveRecoveryDraft,
  todayIsoDate,
  type RecoveryDraft,
} from '../db/database';
import { JOURNAL_TEMPLATES, type JournalTemplate } from '../data/templates';
import type {
  Attachment,
  Journal,
  JournalCoverStyle,
  JournalEntry,
  VisibilityLevel,
} from '../types/sovereignty';
import { useUniverse } from '../context/UniverseContext';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  JournalCover,
  Modal,
  VisibilityBadge,
} from '../components/ui/Primitives';
import { RichEditor } from '../components/editor/RichEditor';
import { ConnectedKnowledgePanel } from '../components/knowledge/LinkManagerModal';
import { formatBytes } from '../utils/attachments';
import { useSceneStore } from '../store/sceneStore';

const MOOD_OPTIONS = [
  ['calm', 'Calm'], ['bright', 'Bright'], ['grateful', 'Grateful'], ['tender', 'Tender'],
  ['anxious', 'Anxious'], ['heavy', 'Heavy'], ['hopeful', 'Hopeful'], ['mixed', 'Mixed'],
] as const;

const COVER_OPTIONS: Array<{ id: JournalCoverStyle; label: string; color: string }> = [
  { id: 'obsidian-linen', label: 'Forest Linen', color: '#BD8B6E' },
  { id: 'parchment-gold', label: 'Parchment', color: '#995E49' },
  { id: 'botanical-folio', label: 'Botanical', color: '#91A582' },
  { id: 'midnight-atlas', label: 'Slate Blue', color: '#84A1B1' },
  { id: 'terracotta-seal', label: 'Terracotta', color: '#C47F69' },
  { id: 'slate-observatory', label: 'Plum', color: '#AE91AD' },
];

export const JournalPage: React.FC = () => {
  const { journalId } = useParams<{ journalId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { settings, updateUserSettings, notify } = useUniverse();

  const journals = useLiveQuery(() => db.journals.toArray(), []) ?? [];
  const allEntries = useLiveQuery(() => db.entries.toArray(), []) ?? [];

  const activeJournal = useMemo(
    () => journals.find((j) => j.id === journalId) ?? null,
    [journals, journalId],
  );

  // Selected entry ID from URL query ?entry=...
  const selectedEntryId = searchParams.get('entry');
  const vaultMode = searchParams.get('vault') === '1';
  const activeEntry = useMemo(
    () => allEntries.find((e) => e.id === selectedEntryId && (!e.vaulted || vaultMode)) ?? null,
    [allEntries, selectedEntryId, vaultMode],
  );

  // Modals & local state
  const [journalModalOpen, setJournalModalOpen] = useState(false);
  const [editingJournal, setEditingJournal] = useState<Journal | null>(null);
  const [jName, setJName] = useState('');
  const [jDesc, setJDesc] = useState('');
  const [jCover, setJCover] = useState<JournalCoverStyle>('obsidian-linen');
  const [jIcon, setJIcon] = useState('feather');
  const [jColor, setJColor] = useState('#BD8B6E');

  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [deleteJournalTarget, setDeleteJournalTarget] = useState<Journal | null>(null);
  const [deleteEntryTarget, setDeleteEntryTarget] = useState<JournalEntry | null>(null);
  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);

  // Filters inside a journal
  const [entrySearch, setEntrySearch] = useState('');
  const [entryFilter, setEntryFilter] = useState<'active' | 'favorites' | 'archived'>('active');

  // Editor state for activeEntry
  const [draftTitle, setDraftTitle] = useState('');
  const [draftHtml, setDraftHtml] = useState('<p></p>');
  const [draftDate, setDraftDate] = useState(todayIsoDate());
  const [draftCategory, setDraftCategory] = useState('Reflection');
  const [draftMood, setDraftMood] = useState<JournalEntry['mood']>(null);
  const [draftWeather, setDraftWeather] = useState('');
  const [draftLocation, setDraftLocation] = useState('');
  const [draftTimeOfDay, setDraftTimeOfDay] = useState<JournalEntry['timeOfDay']>('evening');
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('saved');
  const [focusMode, setFocusMode] = useState(false);
  const [recoveryCandidate, setRecoveryCandidate] = useState<RecoveryDraft | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const setSceneTyping = useSceneStore((state) => state.setTyping);
  const setSceneMood = useSceneStore((state) => state.setMood);

  // Handle ?template= shortcut from Home
  const requestedTemplate = searchParams.get('template');
  useEffect(() => {
    if (!activeJournal || !requestedTemplate) return;
    const tpl = JOURNAL_TEMPLATES.find((t) => t.id === requestedTemplate);
    if (!tpl) return;
    (async () => {
      const d = todayIsoDate();
      const created = await createValidatedEntry({
        journalId: activeJournal.id,
        title: tpl.defaultTitle(d),
        contentHtml: tpl.contentHtml,
        entryDate: d,
        category: tpl.category,
        tags: [...tpl.tags],
        templateId: tpl.id,
      });
      setSearchParams({ entry: created.id }, { replace: true });
    })();
  }, [activeJournal, requestedTemplate, setSearchParams]);

  // Sync editor fields when switching active entry
  useEffect(() => {
    if (!activeEntry) {
      setRecoveryCandidate(null);
      return;
    }
    setDraftTitle(activeEntry.title);
    setDraftHtml(activeEntry.contentHtml);
    setDraftDate(activeEntry.entryDate);
    setDraftCategory(activeEntry.category);
    setDraftMood(activeEntry.mood ?? null);
    setDraftWeather(activeEntry.weather ?? '');
    setDraftLocation(activeEntry.location ?? '');
    setDraftTimeOfDay(activeEntry.timeOfDay ?? 'evening');
    setSceneMood(activeEntry.mood === 'anxious' || activeEntry.mood === 'heavy' ? 'night' : activeEntry.mood === 'bright' || activeEntry.mood === 'grateful' || activeEntry.mood === 'hopeful' ? 'clear' : activeEntry.mood === 'tender' ? 'warm' : 'still');
    setDraftTags(activeEntry.tags);
    setSaveStatus('saved');

    let active = true;
    void loadRecoveryDraft('entry', activeEntry.id).then((localDraft) => {
      if (!active) return;
      if (
        localDraft &&
        localDraft.savedAt > activeEntry.updatedAt &&
        (localDraft.contentHtml !== activeEntry.contentHtml || localDraft.title !== activeEntry.title)
      ) setRecoveryCandidate(localDraft);
      else setRecoveryCandidate(null);
    });
    return () => { active = false; };
  }, [activeEntry?.id]);

  // Auto-select first entry on desktop when opening a journal without ?entry=
  const journalEntries = useMemo(() => {
    if (!activeJournal) return [];
    const q = entrySearch.trim().toLowerCase();
    return allEntries
      .filter((e) => e.journalId === activeJournal.id && (vaultMode ? e.vaulted : !e.vaulted))
      .filter((e) => {
        if (entryFilter === 'archived') return e.archived;
        if (entryFilter === 'favorites') return !e.archived && e.favorite;
        return !e.archived;
      })
      .filter((e) => {
        if (!q) return true;
        return (
          e.title.toLowerCase().includes(q) ||
          e.contentText.toLowerCase().includes(q) ||
          e.tags.some((t) => t.toLowerCase().includes(q)) ||
          e.entryDate.includes(q)
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.entryDate.localeCompare(a.entryDate) || b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [activeJournal, allEntries, entrySearch, entryFilter, vaultMode]);

  const persistEntryChanges = async (
    entryId: string,
    patch: Partial<{
      title: string;
      contentHtml: string;
      entryDate: string;
      category: string;
      mood: JournalEntry['mood'];
      weather: string;
      location: string;
      timeOfDay: JournalEntry['timeOfDay'];
      tags: string[];
    }>,
  ) => {
    setSaveStatus('saving');
    const nextTitle = patch.title ?? draftTitle;
    const nextHtml = patch.contentHtml ?? draftHtml;
    const nextDate = patch.entryDate ?? draftDate;
    const nextCategory = patch.category ?? draftCategory;
    const nextMood = Object.prototype.hasOwnProperty.call(patch, 'mood') ? (patch.mood ?? null) : draftMood;
    const nextWeather = patch.weather ?? draftWeather;
    const nextLocation = patch.location ?? draftLocation;
    const nextTimeOfDay = patch.timeOfDay ?? draftTimeOfDay;
    const nextTags = patch.tags ?? draftTags;

    await saveRecoveryDraft({
      itemId: entryId,
      kind: 'entry',
      title: nextTitle,
      contentHtml: nextHtml,
      savedAt: new Date().toISOString(),
    });

    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      try {
        const metrics = computeTextMetrics(nextHtml);
        await patchRecord(db.entries, entryId, {
          title: nextTitle,
          contentHtml: nextHtml,
          ...metrics,
          entryDate: nextDate,
          category: nextCategory,
          mood: nextMood,
          weather: nextWeather,
          location: nextLocation,
          timeOfDay: nextTimeOfDay,
          tags: nextTags,
          updatedAt: new Date().toISOString(),
        });
        clearRecoveryDraft('entry', entryId);
        setSaveStatus('saved');
      } catch (err) {
        console.error('Auto-save failed:', err);
        setSaveStatus('error');
      }
    }, 350);
  };

  const openCreateJournal = () => {
    setEditingJournal(null);
    setJName('');
    setJDesc('');
    setJCover('obsidian-linen');
    setJIcon('feather');
    setJColor('#BD8B6E');
    setJournalModalOpen(true);
  };

  const openEditJournal = (j: Journal) => {
    setEditingJournal(j);
    setJName(j.name);
    setJDesc(j.description);
    setJCover(j.coverStyle);
    setJIcon(j.icon);
    setJColor(j.accentColor);
    setJournalModalOpen(true);
  };

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jName.trim()) return;
    if (editingJournal) {
      await patchRecord(db.journals, editingJournal.id, {
        name: jName.trim(),
        description: jDesc.trim(),
        coverStyle: jCover,
        icon: jIcon,
        accentColor: jColor,
        updatedAt: new Date().toISOString(),
      });
      notify({ tone: 'success', title: `Updated "${jName.trim()}"` });
    } else {
      const created = await createValidatedJournal({
        name: jName.trim(),
        description: jDesc.trim(),
        coverStyle: jCover,
        icon: jIcon,
        accentColor: jColor,
        pinned: false,
        favorite: false,
        archived: false,
        isSample: false,
      });
      notify({ tone: 'success', title: `Created journal "${created.name}"` });
      navigate(`/journal/${created.id}`);
    }
    setJournalModalOpen(false);
  };

  const handleDeleteJournal = async (j: Journal) => {
    const entryIds = allEntries.filter((e) => e.journalId === j.id).map((e) => e.id);
    await db.transaction('rw', [db.journals, db.entries], async () => {
      await db.entries.bulkDelete(entryIds);
      await db.journals.delete(j.id);
    });
    notify({ tone: 'info', title: `Deleted "${j.name}"` });
    navigate('/journal');
  };

  const handleCreateEntry = async (template?: JournalTemplate) => {
    if (!activeJournal) return;
    const d = todayIsoDate();
    const created = await createValidatedEntry({
      journalId: activeJournal.id,
      title: template ? template.defaultTitle(d) : 'Untitled Entry',
      contentHtml: template ? template.contentHtml : '<p></p>',
      entryDate: d,
      category: template ? template.category : 'Reflection',
      tags: template ? [...template.tags] : [],
      templateId: template?.id,
    });
    setTemplateModalOpen(false);
    setSearchParams({ entry: created.id });
  };

  const handleDuplicateEntry = async (entry: JournalEntry) => {
    const copy = await createValidatedEntry({
      journalId: entry.journalId,
      title: `${entry.title} (Copy)`,
      contentHtml: entry.contentHtml,
      entryDate: entry.entryDate,
      category: entry.category,
      tags: [...entry.tags],
      attachments: [...entry.attachments],
      visibility: 'private',
    });
    setSearchParams({ entry: copy.id });
    notify({ tone: 'success', title: 'Entry duplicated' });
  };

  const handleDeleteEntry = async (entry: JournalEntry) => {
    await db.entries.delete(entry.id);
    clearRecoveryDraft('entry', entry.id);
    setSearchParams({});
    notify({ tone: 'info', title: 'Entry deleted' });
  };

  const handleAddTag = () => {
    if (!activeEntry) return;
    const clean = tagInput.trim().replace(/^#/, '').toLowerCase();
    if (!clean || draftTags.includes(clean)) {
      setTagInput('');
      return;
    }
    const next = [...draftTags, clean];
    setDraftTags(next);
    setTagInput('');
    persistEntryChanges(activeEntry.id, { tags: next });
  };

  const handleRemoveTag = (tag: string) => {
    if (!activeEntry) return;
    const next = draftTags.filter((t) => t !== tag);
    setDraftTags(next);
    persistEntryChanges(activeEntry.id, { tags: next });
  };

  const handleAttachFile = async (att: Attachment) => {
    if (!activeEntry) return;
    const next = [...activeEntry.attachments, att];
    await patchRecord(db.entries, activeEntry.id, {
      attachments: next,
      updatedAt: new Date().toISOString(),
    });
    notify({ tone: 'success', title: `Attached ${att.name}` });
  };

  const liveMetrics = useMemo(() => computeTextMetrics(draftHtml), [draftHtml]);

  // VIEW 1: Journal Bookshelf (no journal selected)
  if (!activeJournal) {
    return (
      <div className="journal-bookshelf max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div>
            <div className="text-xs uppercase tracking-[0.16em] text-[var(--accent-strong)]">
              World I · Journal
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium mt-1">
              Your Journal Volumes
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Maintain distinct journals for daily reflection, field notes, reading, or craft.
            </p>
          </div>
          <Button variant="primary" onClick={openCreateJournal}>
            <BookPlus className="w-4 h-4" />
            New Journal
          </Button>
        </div>

        {journals.length === 0 ? (
          <EmptyState
            icon={<BookPlus className="w-5 h-5" />}
            title="Create your first journal"
            description="Give your thoughts a dedicated volume with its own cover, accent color, and rhythm."
            action={
              <Button variant="primary" onClick={openCreateJournal}>
                Create Journal
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {journals.map((j) => {
              const count = allEntries.filter((e) => e.journalId === j.id && !e.archived).length;
              return (
                <div key={j.id} className="group flex flex-col gap-2">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/journal/${j.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') navigate(`/journal/${j.id}`);
                    }}
                    className="cursor-pointer transition-transform group-hover:-translate-y-0.5 rounded-[var(--radius-md)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                  >
                    <JournalCover
                      name={j.name}
                      coverStyle={j.coverStyle}
                      icon={j.icon}
                      accentColor={j.accentColor}
                      entryCount={count}
                    />
                  </div>
                  <div className="flex items-start justify-between gap-2 px-1">
                    <div className="min-w-0">
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                        {j.description || 'Personal journal volume'}
                      </p>
                      {j.isSample && (
                        <Badge className="mt-1.5">Example Volume</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditJournal(j)}
                        aria-label={`Edit ${j.name}`}
                        className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-interactive)] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteJournalTarget(j)}
                        aria-label={`Delete ${j.name}`}
                        className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--status-danger)] hover:bg-[var(--bg-interactive)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Create/Edit Journal Modal */}
        <Modal
          open={journalModalOpen}
          onClose={() => setJournalModalOpen(false)}
          title={editingJournal ? 'Customize Journal Volume' : 'Create New Journal'}
        >
          <form onSubmit={handleSaveJournal} className="space-y-4">
            <div>
              <label htmlFor="journal-name-input" className="block text-xs text-[var(--text-secondary)] mb-1">
                Journal Name
              </label>
              <input
                id="journal-name-input"
                type="text"
                required
                value={jName}
                onChange={(e) => setJName(e.target.value)}
                placeholder="e.g., Quiet Observatory, Field Notes..."
                className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)] text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label htmlFor="journal-desc-input" className="block text-xs text-[var(--text-secondary)] mb-1">
                Description
              </label>
              <textarea
                id="journal-desc-input"
                rows={2}
                value={jDesc}
                onChange={(e) => setJDesc(e.target.value)}
                placeholder="What lives inside this volume?"
                className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)] text-[var(--text-primary)]"
              />
            </div>

            <div>
              <span className="block text-xs text-[var(--text-secondary)] mb-1.5">Cover Binding</span>
              <div className="grid grid-cols-2 gap-2">
                {COVER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setJCover(opt.id);
                      setJColor(opt.color);
                    }}
                    className={`flex items-center gap-2 p-2.5 rounded-[var(--radius-sm)] border text-xs text-left cursor-pointer ${
                      jCover === opt.id
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: opt.color }}
                    />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs text-[var(--text-secondary)] mb-1.5">Emblem</span>
              <div className="flex gap-2">
                {[
                  { id: 'feather', label: 'Feather' },
                  { id: 'compass', label: 'Compass' },
                  { id: 'book-open', label: 'Volume' },
                  { id: 'sparkles', label: 'Star' },
                ].map((ic) => (
                  <button
                    key={ic.id}
                    type="button"
                    onClick={() => setJIcon(ic.id)}
                    className={`px-3 py-1.5 rounded-[var(--radius-sm)] text-xs border cursor-pointer ${
                      jIcon === ic.id
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {ic.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setJournalModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                {editingJournal ? 'Save Changes' : 'Create Journal'}
              </Button>
            </div>
          </form>
        </Modal>

        <ConfirmDialog
          open={!!deleteJournalTarget}
          onClose={() => setDeleteJournalTarget(null)}
          onConfirm={() => {
            if (deleteJournalTarget) handleDeleteJournal(deleteJournalTarget);
          }}
          title="Delete Journal Volume?"
          message={`Deleting "${deleteJournalTarget?.name}" will permanently delete all ${
            allEntries.filter((e) => e.journalId === deleteJournalTarget?.id).length
          } entries inside it from this device. Export a backup first if you wish to keep them.`}
          confirmLabel="Delete Journal"
        />
      </div>
    );
  }

  // VIEW 2: Inside a Journal (Split list + writing canvas, or full-screen focus mode)
  return (
    <div
      className={
        focusMode
          ? 'journal-writing-room fixed inset-0 z-40 bg-[var(--bg-void)] overflow-y-auto px-4 sm:px-8 py-6'
          : 'journal-writing-room max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8'
      }
    >
      {/* Top Bar */}
      {!focusMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (activeEntry && window.innerWidth < 1024) {
                  setSearchParams({});
                } else {
                  navigate('/journal');
                }
              }}
              aria-label="Back"
              className="p-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: activeJournal.accentColor }}
                />
                <h1 className="font-editorial text-2xl font-medium truncate">
                  {activeJournal.name}
                </h1>
              </div>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {activeJournal.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setTemplateModalOpen(true)}>
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
              From Template
            </Button>
            <Button variant="primary" size="sm" onClick={() => handleCreateEntry()}>
              <Plus className="w-4 h-4" />
              New Entry
            </Button>
          </div>
        </div>
      )}

      <div className={focusMode ? 'max-w-3xl mx-auto' : 'grid grid-cols-1 lg:grid-cols-12 gap-6'}>
        {/* Entries Sidebar List (hidden on mobile when an entry is open, hidden in focus mode) */}
        {!focusMode && (
          <aside
            className={`journal-entry-index lg:col-span-4 space-y-3 ${
              activeEntry ? 'hidden lg:block' : 'block'
            }`}
          >
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={entrySearch}
                onChange={(e) => setEntrySearch(e.target.value)}
                placeholder="Search inside this journal..."
                aria-label="Search within journal"
                className="w-full pl-9 pr-3 py-2 text-xs rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              />
            </div>

            <div className="flex gap-1.5">
              {(['active', 'favorites', 'archived'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setEntryFilter(tab)}
                  className={`px-2.5 py-1 rounded-full text-xs capitalize cursor-pointer ${
                    entryFilter === tab
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-interactive)]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {journalEntries.length === 0 ? (
              <EmptyState
                title="No entries here yet"
                description="Begin a free-writing sheet or choose from eleven curated templates."
                action={
                  <Button variant="primary" size="sm" onClick={() => handleCreateEntry()}>
                    Write First Entry
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
                {journalEntries.map((entry) => {
                  const selected = activeEntry?.id === entry.id;
                  return (
                    <Card
                      key={entry.id}
                      onClick={() => setSearchParams({ entry: entry.id })}
                      className={`p-3.5 ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]/35'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                        <span>{entry.entryDate}</span>
                        <span className="flex items-center gap-1.5">
                          {entry.pinned && <Pin className="w-3 h-3 text-[var(--accent)]" />}
                          {entry.favorite && <Heart className="w-3 h-3 text-[var(--accent)]" />}
                          <span>{entry.wordCount}w</span>
                        </span>
                      </div>
                      <div className="font-editorial text-base font-medium mt-1 truncate">
                        {entry.title || 'Untitled Entry'}
                      </div>
                      {entry.excerpt && (
                        <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                          {entry.excerpt}
                        </p>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </aside>
        )}

        {/* Active Entry Editor Canvas */}
        <section
          className={`journal-entry-editor ${focusMode ? '' : 'lg:col-span-8'} ${
            !activeEntry && !focusMode ? 'hidden lg:block' : 'block'
          }`}
        >
          {!activeEntry ? (
            <EmptyState
              title="Select or begin an entry"
              description="Choose an entry on the left, or start writing with a template or blank page."
              action={
                <div className="flex gap-2">
                  <Button variant="primary" onClick={() => handleCreateEntry()}>
                    New Entry
                  </Button>
                  <Button variant="secondary" onClick={() => setTemplateModalOpen(true)}>
                    Browse Templates
                  </Button>
                </div>
              }
            />
          ) : (
            <div className="space-y-4">
              {/* Draft Recovery Notice */}
              {recoveryCandidate && (
                <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--status-warning)]/12 border border-[var(--status-warning)]/35 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[var(--text-primary)]">
                    An unsaved local draft from {new Date(recoveryCandidate.savedAt).toLocaleTimeString()} was recovered.
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        setDraftTitle(recoveryCandidate.title);
                        setDraftHtml(recoveryCandidate.contentHtml);
                        persistEntryChanges(activeEntry.id, {
                          title: recoveryCandidate.title,
                          contentHtml: recoveryCandidate.contentHtml,
                        });
                        setRecoveryCandidate(null);
                      }}
                    >
                      Restore Draft
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        clearRecoveryDraft('entry', activeEntry.id);
                        setRecoveryCandidate(null);
                      }}
                    >
                      Discard
                    </Button>
                  </div>
                </div>
              )}

              {/* Quick Diary Controls: Date, Privacy Toggle, Visibility, Paper Style */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    value={draftDate}
                    aria-label="Entry date"
                    onChange={(e) => {
                      setDraftDate(e.target.value);
                      persistEntryChanges(activeEntry.id, { entryDate: e.target.value });
                    }}
                    className="text-xs px-2.5 py-1.5 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  />

                  {/* Instant Private vs Public Toggle */}
                  <div className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-subtle)] overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        patchRecord(db.entries, activeEntry.id, {
                          visibility: 'private',
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className={`px-2.5 py-1.5 text-xs flex items-center gap-1 cursor-pointer ${
                        activeEntry.visibility === 'private'
                          ? 'bg-[var(--bg-interactive)] text-[var(--text-primary)] font-medium'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      <Lock className="w-3 h-3" /> Private
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patchRecord(db.entries, activeEntry.id, {
                          visibility: 'public',
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className={`px-2.5 py-1.5 text-xs flex items-center gap-1 cursor-pointer ${
                        activeEntry.visibility === 'public'
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      <Globe className="w-3 h-3" /> Public
                    </button>
                  </div>

                  {/* Paper surface selector */}
                  <div className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-subtle)] overflow-hidden" role="group" aria-label="Paper style">
                    {(['ruled', 'ivory', 'night'] as const).map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => updateUserSettings({ paperStyle: style })}
                        className={`px-2 py-1.5 text-[11px] capitalize cursor-pointer ${
                          settings.paperStyle === style
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Entry visibility"
                    value={activeEntry.visibility}
                    onChange={async (e) => {
                      const vis = e.target.value as VisibilityLevel;
                      await patchRecord(db.entries, activeEntry.id, {
                        visibility: vis,
                        updatedAt: new Date().toISOString(),
                      });
                    }}
                    className="text-xs px-2.5 py-1.5 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  >
                    <option value="private">Private (Local Only)</option>
                    <option value="public">Public (local reader and export)</option>
                    <option value="unlisted">Unlisted (HTML export only)</option>
                    <option value="shared">Shared (Future Model)</option>
                    <option value="collaborative">Collaborative (Future Model)</option>
                  </select>
                </div>

                {/* Quick Entry Action Buttons */}
                <div className="flex items-center gap-1 relative">
                  <button
                    type="button"
                    aria-label={activeEntry.pinned ? 'Unpin entry' : 'Pin entry'}
                    onClick={() =>
                      patchRecord(db.entries, activeEntry.id, { pinned: !activeEntry.pinned })
                    }
                    className={`p-2 rounded-[var(--radius-xs)] cursor-pointer ${
                      activeEntry.pinned
                        ? 'text-[var(--accent-strong)] bg-[var(--accent-soft)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-interactive)]'
                    }`}
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={activeEntry.favorite ? 'Remove favorite' : 'Favorite entry'}
                    onClick={() =>
                      patchRecord(db.entries, activeEntry.id, { favorite: !activeEntry.favorite })
                    }
                    className={`p-2 rounded-[var(--radius-xs)] cursor-pointer ${
                      activeEntry.favorite
                        ? 'text-[var(--accent-strong)] bg-[var(--accent-soft)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-interactive)]'
                    }`}
                  >
                    <Heart className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="More entry actions"
                    onClick={() => setActionsMenuOpen((v) => !v)}
                    className="p-2 rounded-[var(--radius-xs)] text-[var(--text-secondary)] hover:bg-[var(--bg-interactive)] cursor-pointer"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {actionsMenuOpen && (
                    <div className="absolute right-0 top-10 z-30 w-52 rounded-[var(--radius-md)] bg-[var(--bg-elevated)] border border-[var(--border-medium)] shadow-[var(--shadow-ambient)] py-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          patchRecord(db.entries, activeEntry.id, { milestone: !activeEntry.milestone });
                          setActionsMenuOpen(false);
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-[var(--bg-interactive)] flex items-center gap-2 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {activeEntry.milestone ? 'Unmark Milestone' : 'Mark as Milestone'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleDuplicateEntry(activeEntry);
                          setActionsMenuOpen(false);
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-[var(--bg-interactive)] flex items-center gap-2 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Duplicate Entry
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMoveModalOpen(true);
                          setActionsMenuOpen(false);
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-[var(--bg-interactive)] flex items-center gap-2 cursor-pointer"
                      >
                        <FolderInput className="w-3.5 h-3.5" />
                        Move to Journal...
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const movingToVault = !activeEntry.vaulted;
                          await patchRecord(db.entries, activeEntry.id, {
                            vaulted: movingToVault,
                            visibility: movingToVault ? 'private' : activeEntry.visibility,
                            updatedAt: new Date().toISOString(),
                          });
                          setActionsMenuOpen(false);
                          if (movingToVault) navigate(`/vault?entry=${activeEntry.id}`);
                          else navigate(`/journal/${activeEntry.journalId}?entry=${activeEntry.id}`);
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-[var(--bg-interactive)] flex items-center gap-2 cursor-pointer"
                      >
                        <LockKeyhole className="w-3.5 h-3.5" />
                        {activeEntry.vaulted ? 'Return to Journal' : 'Keep in the Vault'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          patchRecord(db.entries, activeEntry.id, { archived: !activeEntry.archived });
                          setActionsMenuOpen(false);
                        }}
                        className="w-full px-3.5 py-2 text-left hover:bg-[var(--bg-interactive)] flex items-center gap-2 cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        {activeEntry.archived ? 'Restore from Archive' : 'Archive Entry'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteEntryTarget(activeEntry);
                          setActionsMenuOpen(false);
                        }}
                        className="w-full px-3.5 py-2 text-left text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10 flex items-center gap-2 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete Entry
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Entry Title */}
              <input
                type="text"
                value={draftTitle}
                aria-label="Entry title"
                onChange={(e) => {
                  setDraftTitle(e.target.value);
                  persistEntryChanges(activeEntry.id, { title: e.target.value });
                }}
                placeholder="Title your reflection..."
                className="w-full font-editorial text-2xl sm:text-3xl font-medium bg-transparent border-0 border-b border-[var(--border-subtle)] pb-2 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />

              {/* Tags + Visibility */}
              <div className="flex flex-wrap items-center gap-2">
                <VisibilityBadge visibility={activeEntry.visibility} />
                {activeEntry.milestone && <Badge tone="accent">Milestone</Badge>}
                {draftTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  >
                    #{tag}
                    <button
                      type="button"
                      aria-label={`Remove tag ${tag}`}
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-[var(--status-danger)] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <div className="inline-flex items-center gap-1">
                  <Tag className="w-3 h-3 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    placeholder="Add tag..."
                    aria-label="Add tag"
                    className="text-xs bg-transparent w-24 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                </div>
              </div>

              <fieldset className="journal-mood-fieldset">
                <legend>How does this page feel?</legend>
                <div className="journal-mood-options">
                  {MOOD_OPTIONS.map(([mood, label]) => (
                    <button
                      key={mood}
                      type="button"
                      aria-pressed={draftMood === mood}
                      onClick={() => {
                        setDraftMood(mood);
                        setSceneMood(mood === 'anxious' || mood === 'heavy' ? 'night' : mood === 'bright' || mood === 'grateful' || mood === 'hopeful' ? 'clear' : mood === 'tender' ? 'warm' : 'still');
                        persistEntryChanges(activeEntry.id, { mood });
                      }}
                      className={`journal-mood-choice ${draftMood === mood ? 'is-selected' : ''}`}
                    >
                      <span className={`journal-mood-mark mood-${mood}`} aria-hidden="true" />
                      {label}
                    </button>
                  ))}
                  {draftMood && <button type="button" className="journal-mood-clear" onClick={() => {
                    setDraftMood(null);
                    setSceneMood('still');
                    persistEntryChanges(activeEntry.id, { mood: null });
                  }}>Clear</button>}
                </div>
              </fieldset>

              {/* Diary Atmosphere Row: Time of Day, Weather, Place */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  aria-label="Time of day"
                  value={draftTimeOfDay}
                  onChange={(e) => {
                    const tod = e.target.value as JournalEntry['timeOfDay'];
                    setDraftTimeOfDay(tod);
                    persistEntryChanges(activeEntry.id, { timeOfDay: tod });
                  }}
                  className="px-2.5 py-1 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] capitalize"
                >
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="evening">Evening</option>
                  <option value="midnight">Midnight</option>
                </select>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  <CloudSun className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <input
                    type="text"
                    value={draftWeather}
                    aria-label="Weather"
                    placeholder="Weather..."
                    onChange={(e) => {
                      setDraftWeather(e.target.value);
                      persistEntryChanges(activeEntry.id, { weather: e.target.value });
                    }}
                    className="bg-transparent w-24 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  <MapPin className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <input
                    type="text"
                    value={draftLocation}
                    aria-label="Location"
                    placeholder="Place..."
                    onChange={(e) => {
                      setDraftLocation(e.target.value);
                      persistEntryChanges(activeEntry.id, { location: e.target.value });
                    }}
                    className="bg-transparent w-28 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                </span>
                {activeEntry.visibility === 'public' && (
                  <button
                    type="button"
                    onClick={() => navigate('/public')}
                    className="ml-auto inline-flex items-center gap-1 text-[var(--accent-strong)] hover:underline cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" /> View in local public reader
                  </button>
                )}
              </div>

              {/* TipTap Rich Editor */}
              <RichEditor
                initialHtml={draftHtml}
                onChangeHtml={(html) => {
                  setDraftHtml(html);
                  persistEntryChanges(activeEntry.id, { contentHtml: html });
                }}
                onAttachFile={handleAttachFile}
                onError={(msg) => notify({ tone: 'error', title: 'Attachment error', description: msg })}
                focusMode={focusMode}
                onToggleFocusMode={() => setFocusMode((v) => !v)}
                wordCount={liveMetrics.wordCount}
                readingTimeMinutes={liveMetrics.readingTimeMinutes}
                saveStatus={saveStatus}
                paperStyle={settings.paperStyle}
                onTyping={(typing) => {
                  if (!typing) return;
                  setSceneTyping(true);
                  if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
                  typingTimerRef.current = window.setTimeout(() => setSceneTyping(false), 900);
                }}
              />

              {/* Page-Flipping Navigation between Diary Pages */}
              {!focusMode && journalEntries.length > 1 && (() => {
                const idx = journalEntries.findIndex((item) => item.id === activeEntry.id);
                const prevPage = idx >= 0 && idx < journalEntries.length - 1 ? journalEntries[idx + 1] : null;
                const nextPage = idx > 0 ? journalEntries[idx - 1] : null;
                return (
                  <nav aria-label="Turn diary pages" className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)] text-xs">
                    {prevPage ? (
                      <button
                        type="button"
                        onClick={() => setSearchParams({ entry: prevPage.id })}
                        className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-strong)] cursor-pointer truncate max-w-[48%]"
                      >
                        <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{prevPage.title || prevPage.entryDate}</span>
                      </button>
                    ) : <span />}
                    {nextPage ? (
                      <button
                        type="button"
                        onClick={() => setSearchParams({ entry: nextPage.id })}
                        className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-strong)] cursor-pointer truncate max-w-[48%] ml-auto"
                      >
                        <span className="truncate">{nextPage.title || nextPage.entryDate}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    ) : <span />}
                  </nav>
                );
              })()}

              {/* Attachments */}
              {activeEntry.attachments.length > 0 && !focusMode && (
                <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Attachments ({activeEntry.attachments.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeEntry.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium">{att.name}</div>
                          <div className="text-[10px] text-[var(--text-muted)]">
                            {formatBytes(att.size)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <a
                            href={att.dataUrl}
                            download={att.name}
                            aria-label={`Download ${att.name}`}
                            className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-strong)]"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            aria-label={`Remove ${att.name}`}
                            onClick={() =>
                              patchRecord(db.entries, activeEntry.id, {
                                attachments: activeEntry.attachments.filter((a) => a.id !== att.id),
                              })
                            }
                            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Backlinks & Knowledge Connections */}
              {!focusMode && (
                <ConnectedKnowledgePanel
                  itemId={activeEntry.id}
                  itemType="entry"
                  itemTitle={draftTitle || 'Untitled Entry'}
                />
              )}

              {!focusMode && (
                <div className="text-[11px] text-[var(--text-muted)] flex flex-wrap justify-between gap-2 pt-1">
                  <span>Created {new Date(activeEntry.createdAt).toLocaleString()}</span>
                  <span>Last edited {new Date(activeEntry.updatedAt).toLocaleString()}</span>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Templates Modal */}
      <Modal
        open={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        title="Journal Templates"
        subtitle="Eleven editable starting structures for intentional writing"
        maxWidth="max-w-2xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {JOURNAL_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleCreateEntry(tpl)}
              className="text-left p-4 rounded-[var(--radius-md)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-interactive)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
            >
              <div className="text-[10px] uppercase tracking-wider text-[var(--accent-strong)]">
                {tpl.category}
              </div>
              <div className="font-editorial text-lg font-medium mt-0.5">{tpl.name}</div>
              <p className="text-xs text-[var(--text-secondary)] mt-1">{tpl.description}</p>
            </button>
          ))}
        </div>
      </Modal>

      {/* Move Entry Between Journals Modal */}
      <Modal
        open={moveModalOpen}
        onClose={() => setMoveModalOpen(false)}
        title="Move Entry to Another Journal"
        maxWidth="max-w-md"
      >
        <div className="space-y-2">
          {journals
            .filter((j) => j.id !== activeJournal.id)
            .map((j) => (
              <button
                key={j.id}
                type="button"
                onClick={async () => {
                  if (!activeEntry) return;
                  await patchRecord(db.entries, activeEntry.id, {
                    journalId: j.id,
                    updatedAt: new Date().toISOString(),
                  });
                  setMoveModalOpen(false);
                  notify({ tone: 'success', title: `Moved to ${j.name}` });
                  navigate(`/journal/${j.id}?entry=${activeEntry.id}`);
                }}
                className="w-full text-left p-3 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-interactive)] border border-[var(--border-subtle)] text-sm cursor-pointer"
              >
                {j.name}
              </button>
            ))}
          {journals.filter((j) => j.id !== activeJournal.id).length === 0 && (
            <p className="text-xs text-[var(--text-muted)]">Create another journal first.</p>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteEntryTarget}
        onClose={() => setDeleteEntryTarget(null)}
        onConfirm={() => {
          if (deleteEntryTarget) handleDeleteEntry(deleteEntryTarget);
        }}
        title="Delete Journal Entry?"
        message={`"${deleteEntryTarget?.title || 'Untitled Entry'}" will be permanently deleted from this device.`}
        confirmLabel="Delete Entry"
      />
    </div>
  );
};
