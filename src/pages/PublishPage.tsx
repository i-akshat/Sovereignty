import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  Globe,
  Link2,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { db, generateId, savePublicationRecord } from '../db/database';
import { useUniverse } from '../context/UniverseContext';
import {
  filterPublishableItems,
  generateStaticPublicationHtml,
  triggerFileDownload,
} from '../utils/exportImport';
import { Badge, Button, Card, VisibilityBadge } from '../components/ui/Primitives';

export const PublishPage: React.FC = () => {
  const { settings, notify } = useUniverse();

  const entries = useLiveQuery(() => db.entries.toArray(), []) ?? [];
  const docs = useLiveQuery(() => db.docs.toArray(), []) ?? [];
  const publications = useLiveQuery(() => db.publications.toArray(), []) ?? [];

  const [mode, setMode] = useState<'public' | 'unlisted'>('public');
  const [pubTitle, setPubTitle] = useState(`${settings.displayName}'s Selected Writings`);
  const [pubDesc, setPubDesc] = useState(
    'A curated static edition exported locally from Sovereignty.',
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [reviewConfirmed, setReviewConfirmed] = useState(false);

  const eligibleItems = useMemo(() => {
    const eList = entries
      .filter((e) => e.visibility === mode && !e.archived)
      .map((e) => ({
        id: e.id,
        kind: 'entry' as const,
        title: e.title || 'Untitled Entry',
        date: e.entryDate,
        visibility: e.visibility,
      }));
    const dList = docs
      .filter((d) => d.visibility === mode && !d.archived)
      .map((d) => ({
        id: d.id,
        kind: 'doc' as const,
        title: d.title || 'Untitled Note',
        date: d.updatedAt.slice(0, 10),
        visibility: d.visibility,
      }));
    return [...eList, ...dList].sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, docs, mode]);

  const privateCount = useMemo(
    () =>
      entries.filter((e) => e.visibility === 'private').length +
      docs.filter((d) => d.visibility === 'private').length,
    [entries, docs],
  );

  const reviewItems = useMemo(
    () => filterPublishableItems(entries, docs, selectedIds, mode),
    [entries, docs, selectedIds, mode],
  );

  const toggleItem = (id: string) => {
    setReviewConfirmed(false);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExportStaticEdition = async () => {
    if (reviewItems.length === 0 || !reviewConfirmed) return;
    const randomToken =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID().slice(0, 12)
        : Math.random().toString(36).slice(2, 12);

    const slug = mode === 'unlisted' ? `unlisted-${randomToken}` : 'public-edition';
    const html = generateStaticPublicationHtml({
      publicationTitle: pubTitle.trim() || 'Sovereignty Edition',
      publicationDescription: pubDesc.trim(),
      authorName: settings.displayName,
      mode,
      slug,
      items: reviewItems,
    });

    triggerFileDownload(`${slug}.html`, html, 'text/html;charset=utf-8');
    await savePublicationRecord({
      id: generateId('pub'),
      title: pubTitle.trim() || 'Sovereignty Edition',
      description: pubDesc.trim(),
      visibilityMode: mode,
      slug,
      itemIds: reviewItems.map((i) => i.id),
      exportedAt: new Date().toISOString(),
    });

    notify({
      tone: 'success',
      title: `Static ${mode} edition generated`,
      description: `Exported ${reviewItems.length} item(s). ${privateCount} private record(s) remained excluded.`,
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Header */}
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <div className="text-xs uppercase tracking-[0.16em] text-[var(--accent-strong)]">
          Governance &amp; Publishing
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-medium mt-1">
          Privacy, Visibility &amp; Static Publishing
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
          Everything you write in Sovereignty stays private in your browser by default. Nothing is ever uploaded or bundled automatically.
        </p>
      </div>

      {/* Honest Visibility Architecture */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Lock className="w-4 h-4 text-[var(--status-success)]" />
            Private ({privateCount} items)
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Stored strictly in local IndexedDB on this device. Permanently excluded from all public or unlisted static exports. Note: local browser storage is not encrypted cloud storage and is readable by anyone using your unlocked browser profile.
          </p>
        </Card>

        <Card className="p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Globe className="w-4 h-4 text-[var(--accent)]" />
            Public &amp; Unlisted Static Editions
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Only items you explicitly tag as Public or Unlisted and confirm below are exported into a standalone static HTML file. Unlisted slugs use an unguessable URL token, which is obscurity—not password protection or access control.
          </p>
        </Card>

        <Card className="p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Users className="w-4 h-4 text-[var(--text-muted)]" />
            Shared &amp; Collaborative (Future)
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            The data schema reserves Shared and Collaborative visibility labels for future multi-user backends (invitations, roles, change history). Real-time collaboration and server-enforced permissions are unavailable in this local-only static release.
          </p>
        </Card>
      </section>

      {/* Publishing Workflow */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-editorial text-xl font-medium">
                1. Choose Edition &amp; Select Content
              </h2>
              <div className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-subtle)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    setMode('public');
                    setSelectedIds(new Set());
                    setReviewConfirmed(false);
                  }}
                  className={`px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer ${
                    mode === 'public'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  Public
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('unlisted');
                    setSelectedIds(new Set());
                    setReviewConfirmed(false);
                  }}
                  className={`px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer ${
                    mode === 'unlisted'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  Unlisted
                </button>
              </div>
            </div>

            {mode === 'unlisted' && (
              <div className="p-3 rounded-[var(--radius-sm)] bg-[var(--status-warning)]/12 border border-[var(--status-warning)]/30 text-xs text-[var(--text-primary)] flex gap-2">
                <AlertCircle className="w-4 h-4 text-[var(--status-warning)] shrink-0 mt-0.5" />
                <span>
                  Unlisted static files use a difficult-to-guess filename. Anyone who obtains the URL after you host it can read its contents; this is not authentication or encryption.
                </span>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs text-[var(--text-secondary)]">Edition Title</label>
              <input
                type="text"
                value={pubTitle}
                onChange={(e) => setPubTitle(e.target.value)}
                className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-medium)]"
              />
              <label className="block text-xs text-[var(--text-secondary)] pt-1">
                Edition Subtitle
              </label>
              <input
                type="text"
                value={pubDesc}
                onChange={(e) => setPubDesc(e.target.value)}
                className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-medium)]"
              />
            </div>

            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Eligible {mode} items ({eligibleItems.length})
                </span>
                {eligibleItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIds(new Set(eligibleItems.map((i) => i.id)));
                      setReviewConfirmed(false);
                    }}
                    className="text-xs text-[var(--accent-strong)] hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                )}
              </div>

              {eligibleItems.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-4">
                  No entries or library notes are currently marked as "{mode}". Open any entry or library note and change its visibility dropdown to "{mode}" to make it eligible here.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {eligibleItems.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(item.id)}
                          onChange={() => toggleItem(item.id)}
                          className="w-4 h-4 accent-[var(--accent)]"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">{item.title}</div>
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {item.kind === 'entry' ? 'Journal Entry' : 'Library Note'} · {item.date}
                          </div>
                        </div>
                      </div>
                      <VisibilityBadge visibility={item.visibility} />
                    </label>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Step 2 & 3: Review & Export */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-5 space-y-4">
            <h2 className="font-editorial text-xl font-medium flex items-center gap-2">
              <Eye className="w-4 h-4 text-[var(--accent)]" />
              2. Review Before Export
            </h2>

            <div className="p-3.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Selected for export:</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {reviewItems.length} item(s)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Private items excluded:</span>
                <span className="font-semibold text-[var(--status-success)]">
                  {privateCount} item(s)
                </span>
              </div>
            </div>

            {reviewItems.length > 0 && (
              <ul className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
                {reviewItems.map((ri) => (
                  <li
                    key={ri.id}
                    className="flex items-center gap-2 px-3 py-2 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    <span className="truncate">{ri.title}</span>
                  </li>
                ))}
              </ul>
            )}

            <label className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={reviewConfirmed}
                disabled={reviewItems.length === 0}
                onChange={(e) => setReviewConfirmed(e.target.checked)}
                className="mt-0.5 accent-[var(--accent)]"
              />
              <span>
                I have reviewed the selected {reviewItems.length} item(s) and confirm I want to generate a standalone static {mode} HTML bundle.
              </span>
            </label>

            <Button
              variant="primary"
              className="w-full"
              disabled={reviewItems.length === 0 || !reviewConfirmed}
              onClick={handleExportStaticEdition}
            >
              <Download className="w-4 h-4" />
              Download Static Publication (.html)
            </Button>
          </Card>

          {publications.length > 0 && (
            <Card className="p-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
                Local Export Ledger
              </div>
              {publications.slice(0, 5).map((pub) => (
                <div
                  key={pub.id}
                  className="text-xs p-2.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">{pub.title}</div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      {pub.itemIds.length} items · {pub.exportedAt.slice(0, 10)}
                    </div>
                  </div>
                  <Badge tone={pub.visibilityMode === 'public' ? 'accent' : 'warning'}>
                    {pub.visibilityMode}
                  </Badge>
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
