import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Download,
  Folder,
  FolderPlus,
  Grid,
  Heart,
  Layers,
  List as ListIcon,
  Pin,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  clearRecoveryDraft,
  computeTextMetrics,
  createValidatedCollection,
  createValidatedDoc,
  db,
  loadRecoveryDraft,
  patchRecord,
  saveRecoveryDraft,
} from '../db/database';
import type {
  Attachment,
  Collection,
  LibraryDoc,
  LibraryDocKind,
  VisibilityLevel,
} from '../types/sovereignty';
import { useUniverse } from '../context/UniverseContext';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Modal,
  VisibilityBadge,
} from '../components/ui/Primitives';
import { RichEditor } from '../components/editor/RichEditor';
import { ConnectedKnowledgePanel } from '../components/knowledge/LinkManagerModal';
import { formatBytes } from '../utils/attachments';

const KIND_LABELS: Record<LibraryDocKind, string> = {
  note: 'Note',
  document: 'Document',
  idea: 'Idea',
  reading: 'Reading List',
  research: 'Research',
};

export const LibraryPage: React.FC = () => {
  const { settings, updateUserSettings, notify } = useUniverse();
  const [searchParams, setSearchParams] = useSearchParams();

  const collections = useLiveQuery(() => db.collections.toArray(), []) ?? [];
  const docs = useLiveQuery(() => db.docs.toArray(), []) ?? [];

  const activeDocId = searchParams.get('doc');
  const activeCollectionParam = searchParams.get('collection');
  const newParam = searchParams.get('new');

  const [selectedCollectionId, setSelectedCollectionId] = useState<string | 'all' | 'pinned' | 'favorites'>(
    activeCollectionParam || 'all',
  );
  const [kindFilter, setKindFilter] = useState<LibraryDocKind | 'all'>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'title' | 'kind'>('updated');
  const [searchQuery, setSearchQuery] = useState('');

  // Collection create modal
  const [colModalOpen, setColModalOpen] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [newColParentId, setNewColParentId] = useState<string>('');

  // Delete confirm
  const [deleteDocTarget, setDeleteDocTarget] = useState<LibraryDoc | null>(null);

  // Active document editing state
  const activeDoc = useMemo(
    () => docs.find((d) => d.id === activeDocId) ?? null,
    [docs, activeDocId],
  );
  const [draftTitle, setDraftTitle] = useState('');
  const [draftHtml, setDraftHtml] = useState('<p></p>');
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [propKey, setPropKey] = useState('');
  const [propVal, setPropVal] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('saved');
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (activeCollectionParam) {
      setSelectedCollectionId(activeCollectionParam);
    }
  }, [activeCollectionParam]);

  useEffect(() => {
    if (newParam === '1') {
      handleCreateDoc();
    }
  }, [newParam]);

  useEffect(() => {
    if (!activeDoc) return;
    setDraftTitle(activeDoc.title);
    setDraftHtml(activeDoc.contentHtml);
    setDraftTags(activeDoc.tags);
    setSaveStatus('saved');

    let active = true;
    void loadRecoveryDraft('doc', activeDoc.id).then((recovered) => {
      if (active && recovered && recovered.savedAt > activeDoc.updatedAt && recovered.contentHtml !== activeDoc.contentHtml) {
        setDraftHtml(recovered.contentHtml);
        setDraftTitle(recovered.title);
      }
    });
    return () => { active = false; };
  }, [activeDoc?.id]);

  const handleCreateDoc = async (parentDocId: string | null = null) => {
    const colId =
      selectedCollectionId !== 'all' &&
      selectedCollectionId !== 'pinned' &&
      selectedCollectionId !== 'favorites'
        ? selectedCollectionId
        : null;
    const created = await createValidatedDoc({
      title: 'Untitled Note',
      kind: 'note',
      collectionId: colId,
      parentDocId,
      contentHtml: '<p></p>',
    });
    setSearchParams({ doc: created.id });
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    const created = await createValidatedCollection({
      name: newColName.trim(),
      description: newColDesc.trim(),
      parentId: newColParentId || null,
    });
    setNewColName('');
    setNewColDesc('');
    setNewColParentId('');
    setColModalOpen(false);
    setSelectedCollectionId(created.id);
    notify({ tone: 'success', title: `Collection "${created.name}" created` });
  };

  const persistDocChanges = (
    docId: string,
    patch: Partial<{ title: string; contentHtml: string; tags: string[] }>,
  ) => {
    setSaveStatus('saving');
    const nextTitle = patch.title ?? draftTitle;
    const nextHtml = patch.contentHtml ?? draftHtml;
    const nextTags = patch.tags ?? draftTags;

    void saveRecoveryDraft({
      itemId: docId,
      kind: 'doc',
      title: nextTitle,
      contentHtml: nextHtml,
      savedAt: new Date().toISOString(),
    });

    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      try {
        const metrics = computeTextMetrics(nextHtml);
        await patchRecord(db.docs, docId, {
          title: nextTitle,
          contentHtml: nextHtml,
          contentText: metrics.contentText,
          tags: nextTags,
          updatedAt: new Date().toISOString(),
        });
        clearRecoveryDraft('doc', docId);
        setSaveStatus('saved');
      } catch {
        setSaveStatus('error');
      }
    }, 350);
  };

  // Filtered & sorted documents
  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return docs
      .filter((d) => !d.archived)
      .filter((d) => {
        if (selectedCollectionId === 'pinned') return d.pinned;
        if (selectedCollectionId === 'favorites') return d.favorite;
        if (selectedCollectionId !== 'all') return d.collectionId === selectedCollectionId;
        return true;
      })
      .filter((d) => (kindFilter === 'all' ? true : d.kind === kindFilter))
      .filter((d) => {
        if (!q) return true;
        return (
          d.title.toLowerCase().includes(q) ||
          d.contentText.toLowerCase().includes(q) ||
          d.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'kind') return a.kind.localeCompare(b.kind);
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [docs, selectedCollectionId, kindFilter, searchQuery, sortBy]);

  // Related content based on shared tags or same collection
  const relatedDocs = useMemo(() => {
    if (!activeDoc) return [];
    const activeTagSet = new Set(activeDoc.tags);
    return docs
      .filter((d) => d.id !== activeDoc.id && !d.archived)
      .map((d) => {
        const sharedTags = d.tags.filter((t) => activeTagSet.has(t)).length;
        const sameCol =
          activeDoc.collectionId && d.collectionId === activeDoc.collectionId ? 1 : 0;
        return { doc: d, score: sharedTags * 2 + sameCol };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((item) => item.doc);
  }, [activeDoc, docs]);

  const childPages = useMemo(() => {
    if (!activeDoc) return [];
    return docs.filter((d) => d.parentDocId === activeDoc.id && !d.archived);
  }, [activeDoc, docs]);

  const rootCollections = useMemo(
    () => collections.filter((c) => !c.parentId),
    [collections],
  );

  const renderCollectionTree = (col: Collection, depth = 0) => {
    const children = collections.filter((c) => c.parentId === col.id);
    const active = selectedCollectionId === col.id;
    return (
      <div key={col.id}>
        <button
          type="button"
          onClick={() => {
            setSelectedCollectionId(col.id);
            setSearchParams({});
          }}
          style={{ paddingLeft: `${12 + depth * 14}px` }}
          className={`w-full flex items-center justify-between gap-2 pr-3 py-2 rounded-[var(--radius-sm)] text-xs cursor-pointer ${
            active
              ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-interactive)]'
          }`}
        >
          <span className="flex items-center gap-2 truncate">
            <Folder className="w-3.5 h-3.5 shrink-0" style={{ color: col.accentColor }} />
            <span className="truncate">{col.name}</span>
          </span>
          <span className="text-[10px] text-[var(--text-muted)]">
            {docs.filter((d) => d.collectionId === col.id && !d.archived).length}
          </span>
        </button>
        {children.map((ch) => renderCollectionTree(ch, depth + 1))}
      </div>
    );
  };

  const handleAddTag = () => {
    if (!activeDoc) return;
    const clean = tagInput.trim().replace(/^#/, '').toLowerCase();
    if (!clean || draftTags.includes(clean)) {
      setTagInput('');
      return;
    }
    const next = [...draftTags, clean];
    setDraftTags(next);
    setTagInput('');
    persistDocChanges(activeDoc.id, { tags: next });
  };

  const handleAddProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoc || !propKey.trim()) return;
    await patchRecord(db.docs, activeDoc.id, {
      properties: { ...activeDoc.properties, [propKey.trim()]: propVal.trim() },
      updatedAt: new Date().toISOString(),
    });
    setPropKey('');
    setPropVal('');
  };

  const handleAttachFile = async (att: Attachment) => {
    if (!activeDoc) return;
    await patchRecord(db.docs, activeDoc.id, {
      attachments: [...activeDoc.attachments, att],
      updatedAt: new Date().toISOString(),
    });
    notify({ tone: 'success', title: `Attached ${att.name}` });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 mb-6 border-b border-[var(--border-subtle)]">
        <div>
          <div className="text-xs uppercase tracking-[0.16em] text-[var(--accent-strong)]">
            World II · Library
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium mt-1">
            Commonplace book
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Passages, questions, and fragments gathered beside the pages where they began.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setColModalOpen(true)}>
            <FolderPlus className="w-4 h-4" />
            New Collection
          </Button>
          <Button variant="primary" size="sm" onClick={() => handleCreateDoc(null)}>
            <Plus className="w-4 h-4" />
            New Note
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Collections Rail (hidden on mobile when editing a doc) */}
        <aside className={`lg:col-span-3 space-y-4 ${activeDoc ? 'hidden lg:block' : 'block'}`}>
          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-1">
            {[
              { id: 'all', label: 'All Resources', icon: <BookOpen className="w-3.5 h-3.5" /> },
              { id: 'pinned', label: 'Pinned', icon: <Pin className="w-3.5 h-3.5" /> },
              { id: 'favorites', label: 'Favorites', icon: <Heart className="w-3.5 h-3.5" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedCollectionId(item.id as 'all' | 'pinned' | 'favorites');
                  setSearchParams({});
                }}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-[var(--radius-sm)] text-xs cursor-pointer ${
                  selectedCollectionId === item.id
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-interactive)]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}

            <div className="pt-3 pb-1 px-3 text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Collections
            </div>
            {rootCollections.map((col) => renderCollectionTree(col))}
          </div>
        </aside>

        {/* Main Panel: Either Browser Grid/List OR Document Editor */}
        <section className="lg:col-span-9">
          {!activeDoc ? (
            <div className="space-y-4">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter library notes, tags, or passages..."
                    aria-label="Filter library"
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter by document kind"
                    value={kindFilter}
                    onChange={(e) => setKindFilter(e.target.value as LibraryDocKind | 'all')}
                    className="text-xs px-2.5 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  >
                    <option value="all">All Types</option>
                    {Object.entries(KIND_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Sort documents"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'updated' | 'title' | 'kind')}
                    className="text-xs px-2.5 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  >
                    <option value="updated">Recently Updated</option>
                    <option value="title">Title A–Z</option>
                    <option value="kind">Type</option>
                  </select>

                  <div className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-subtle)] overflow-hidden">
                    <button
                      type="button"
                      aria-label="Grid view"
                      onClick={() => updateUserSettings({ libraryView: 'grid' })}
                      className={`p-2 cursor-pointer ${
                        settings.libraryView === 'grid'
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      <Grid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="List view"
                      onClick={() => updateUserSettings({ libraryView: 'list' })}
                      className={`p-2 cursor-pointer ${
                        settings.libraryView === 'list'
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      <ListIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {filteredDocs.length === 0 ? (
                <EmptyState
                  icon={<Layers className="w-5 h-5" />}
                  title="Your shelf is ready"
                  description="Save research notes, reading lists, documents, or nascent ideas here."
                  action={
                    <Button variant="primary" onClick={() => handleCreateDoc(null)}>
                      Create Library Note
                    </Button>
                  }
                />
              ) : settings.libraryView === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredDocs.map((doc) => (
                    <Card
                      key={doc.id}
                      onClick={() => setSearchParams({ doc: doc.id })}
                      className="p-4 flex flex-col justify-between min-h-[150px]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone="accent">{KIND_LABELS[doc.kind]}</Badge>
                          <div className="flex items-center gap-1 text-[var(--accent)]">
                            {doc.pinned && <Pin className="w-3 h-3" />}
                            {doc.favorite && <Heart className="w-3 h-3" />}
                          </div>
                        </div>
                        <h3 className="font-editorial text-lg font-medium mt-2.5 line-clamp-2">
                          {doc.title}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] mt-1.5 line-clamp-3">
                          {doc.contentText || 'Empty sheet'}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)]">
                        <span>{doc.updatedAt.slice(0, 10)}</span>
                        <span>{doc.tags.slice(0, 2).map((t) => `#${t}`).join(' ')}</span>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                  {filteredDocs.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setSearchParams({ doc: doc.id })}
                      className="w-full text-left px-4 py-3.5 hover:bg-[var(--bg-interactive)] flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-editorial text-base font-medium truncate">
                            {doc.title}
                          </span>
                          <Badge>{KIND_LABELS[doc.kind]}</Badge>
                        </div>
                        <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                          {doc.contentText || 'Empty sheet'}
                        </div>
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                        {doc.updatedAt.slice(0, 10)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Document Editor View */
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button variant="ghost" size="sm" onClick={() => setSearchParams({})}>
                  <ArrowLeft className="w-4 h-4" />
                  Back to Library
                </Button>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Document kind"
                    value={activeDoc.kind}
                    onChange={(e) =>
                      patchRecord(db.docs, activeDoc.id, {
                        kind: e.target.value as LibraryDocKind,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="text-xs px-2.5 py-1.5 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                  >
                    {Object.entries(KIND_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Document collection"
                    value={activeDoc.collectionId ?? ''}
                    onChange={(e) =>
                      patchRecord(db.docs, activeDoc.id, {
                        collectionId: e.target.value || null,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="text-xs px-2.5 py-1.5 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                  >
                    <option value="">Uncategorized</option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Document visibility"
                    value={activeDoc.visibility}
                    onChange={(e) =>
                      patchRecord(db.docs, activeDoc.id, {
                        visibility: e.target.value as VisibilityLevel,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="text-xs px-2.5 py-1.5 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                  >
                    <option value="private">Private (Local)</option>
                    <option value="public">Public Export Ready</option>
                    <option value="unlisted">Unlisted Slug</option>
                    <option value="shared">Shared (Future)</option>
                    <option value="collaborative">Collaborative (Future)</option>
                  </select>

                  <button
                    type="button"
                    aria-label={activeDoc.pinned ? 'Unpin note' : 'Pin note'}
                    onClick={() => patchRecord(db.docs, activeDoc.id, { pinned: !activeDoc.pinned })}
                    className={`p-2 rounded-[var(--radius-xs)] cursor-pointer ${
                      activeDoc.pinned
                        ? 'text-[var(--accent-strong)] bg-[var(--accent-soft)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-interactive)]'
                    }`}
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={activeDoc.favorite ? 'Unfavorite note' : 'Favorite note'}
                    onClick={() => patchRecord(db.docs, activeDoc.id, { favorite: !activeDoc.favorite })}
                    className={`p-2 rounded-[var(--radius-xs)] cursor-pointer ${
                      activeDoc.favorite
                        ? 'text-[var(--accent-strong)] bg-[var(--accent-soft)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-interactive)]'
                    }`}
                  >
                    <Heart className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete document"
                    onClick={() => setDeleteDocTarget(activeDoc)}
                    className="p-2 rounded-[var(--radius-xs)] text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={draftTitle}
                aria-label="Document title"
                onChange={(e) => {
                  setDraftTitle(e.target.value);
                  persistDocChanges(activeDoc.id, { title: e.target.value });
                }}
                placeholder="Note title..."
                className="w-full font-editorial text-2xl sm:text-3xl font-medium bg-transparent border-0 border-b border-[var(--border-subtle)] pb-2 text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />

              {/* Tags + Visibility */}
              <div className="flex flex-wrap items-center gap-2">
                <VisibilityBadge visibility={activeDoc.visibility} />
                {draftTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => {
                        const next = draftTags.filter((t) => t !== tag);
                        setDraftTags(next);
                        persistDocChanges(activeDoc.id, { tags: next });
                      }}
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
                    className="text-xs bg-transparent w-24 focus:outline-none"
                  />
                </div>
              </div>

              {/* Custom Properties */}
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Document Properties
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(activeDoc.properties).map(([k, v]) => (
                    <span
                      key={k}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs"
                    >
                      <span className="text-[var(--text-muted)]">{k}:</span>
                      <span className="text-[var(--text-primary)]">{v}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = { ...activeDoc.properties };
                          delete next[k];
                          patchRecord(db.docs, activeDoc.id, { properties: next });
                        }}
                        className="text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <form onSubmit={handleAddProperty} className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={propKey}
                    onChange={(e) => setPropKey(e.target.value)}
                    placeholder="Property (e.g. Author)"
                    className="text-xs px-2.5 py-1.5 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                  />
                  <input
                    type="text"
                    value={propVal}
                    onChange={(e) => setPropVal(e.target.value)}
                    placeholder="Value"
                    className="text-xs px-2.5 py-1.5 rounded-[var(--radius-xs)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                  />
                  <Button type="submit" size="sm" variant="secondary">
                    Add Property
                  </Button>
                </form>
              </div>

              <RichEditor
                initialHtml={draftHtml}
                onChangeHtml={(html) => {
                  setDraftHtml(html);
                  persistDocChanges(activeDoc.id, { contentHtml: html });
                }}
                onAttachFile={handleAttachFile}
                onError={(msg) => notify({ tone: 'error', title: 'Attachment error', description: msg })}
                saveStatus={saveStatus}
              />

              {/* Nested Sub-pages */}
              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Nested Pages ({childPages.length})
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => handleCreateDoc(activeDoc.id)}>
                    <Plus className="w-3.5 h-3.5" />
                    Sub-page
                  </Button>
                </div>
                {childPages.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {childPages.map((cp) => (
                      <Card
                        key={cp.id}
                        onClick={() => setSearchParams({ doc: cp.id })}
                        className="p-3 text-sm font-medium"
                      >
                        {cp.title}
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              {/* Attachments */}
              {activeDoc.attachments.length > 0 && (
                <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Attachments
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeDoc.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between px-3 py-2 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs"
                      >
                        <span className="truncate">
                          {att.name} ({formatBytes(att.size)})
                        </span>
                        <a href={att.dataUrl} download={att.name} className="text-[var(--accent-strong)]">
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Backlinks & Knowledge Connections */}
              <ConnectedKnowledgePanel
                itemId={activeDoc.id}
                itemType="doc"
                itemTitle={draftTitle || 'Untitled Note'}
              />

              {/* Related Content */}
              {relatedDocs.length > 0 && (
                <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Related Notes (Shared Tags or Collection)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {relatedDocs.map((rd) => (
                      <Card
                        key={rd.id}
                        onClick={() => setSearchParams({ doc: rd.id })}
                        className="p-3"
                      >
                        <div className="text-sm font-medium truncate">{rd.title}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {KIND_LABELS[rd.kind]}
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Create Collection Modal */}
      <Modal
        open={colModalOpen}
        onClose={() => setColModalOpen(false)}
        title="New Library Collection"
      >
        <form onSubmit={handleCreateCollection} className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Collection Name
            </label>
            <input
              type="text"
              required
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="e.g., Philosophy, Architecture, Field Research..."
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Parent Collection (optional)
            </label>
            <select
              value={newColParentId}
              onChange={(e) => setNewColParentId(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
            >
              <option value="">Top-level collection</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
            <textarea
              rows={2}
              value={newColDesc}
              onChange={(e) => setNewColDesc(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setColModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Create Collection
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteDocTarget}
        onClose={() => setDeleteDocTarget(null)}
        onConfirm={async () => {
          if (!deleteDocTarget) return;
          await db.docs.delete(deleteDocTarget.id);
          clearRecoveryDraft('doc', deleteDocTarget.id);
          setSearchParams({});
          notify({ tone: 'info', title: 'Library note deleted' });
        }}
        title="Delete Library Note?"
        message={`"${deleteDocTarget?.title}" will be permanently removed from this device.`}
        confirmLabel="Delete Note"
      />
    </div>
  );
};
