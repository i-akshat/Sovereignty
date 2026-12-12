import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CloudSun, Download, Globe, Lock, MapPin } from 'lucide-react';
import { db } from '../db/database';
import { useUniverse } from '../context/UniverseContext';
import {
  filterPublishableItems,
  generateStaticPublicationHtml,
  triggerFileDownload,
} from '../utils/exportImport';
import { Badge, Button, Card, EmptyState } from '../components/ui/Primitives';

export const PublicChroniclePage: React.FC = () => {
  const navigate = useNavigate();
  const { settings, notify } = useUniverse();

  const entries = useLiveQuery(() => db.entries.toArray(), []) ?? [];
  const docs = useLiveQuery(() => db.docs.toArray(), []) ?? [];
  const journals = useLiveQuery(() => db.journals.toArray(), []) ?? [];

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const journalMap = useMemo(() => new Map(journals.map((j) => [j.id, j])), [journals]);

  // Strictly public, non-archived, non-vaulted records ONLY
  const publicEntries = useMemo(
    () =>
      entries
        .filter((e) => e.visibility === 'public' && !e.archived && !e.vaulted)
        .sort((a, b) => b.entryDate.localeCompare(a.entryDate)),
    [entries],
  );

  const publicDocs = useMemo(
    () =>
      docs
        .filter((d) => d.visibility === 'public' && !d.archived)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [docs],
  );

  const privateCount = useMemo(
    () =>
      entries.filter((e) => e.visibility === 'private').length +
      docs.filter((d) => d.visibility === 'private').length,
    [entries, docs],
  );

  const activeEntry = publicEntries.find((e) => e.id === selectedId) ?? publicEntries[0] ?? null;

  const handleExportPublicEdition = () => {
    const selectedIds = new Set([
      ...publicEntries.map((e) => e.id),
      ...publicDocs.map((d) => d.id),
    ]);
    const items = filterPublishableItems(entries, docs, selectedIds, 'public');
    if (items.length === 0) return;

    const html = generateStaticPublicationHtml({
      publicationTitle: `${settings.displayName}'s Public Chronicles`,
      publicationDescription: 'Selected writings openly published from Sovereignty.',
      authorName: settings.displayName,
      mode: 'public',
      slug: 'public-chronicles',
      items,
    });
    triggerFileDownload('public-chronicles.html', html, 'text/html;charset=utf-8');
    notify({
      tone: 'success',
      title: 'Public edition downloaded',
      description: `Exported ${items.length} public page(s). ${privateCount} private record(s) remained strictly excluded.`,
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div className="space-y-1.5">
          <div className="text-xs uppercase tracking-[0.18em] text-[var(--accent-strong)] flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5" /> Public Chronicles
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight">
            {settings.displayName}’s Open Pages
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
            Pages marked <strong>Public</strong> appear in this reader on your device. Export a standalone HTML edition below to host or share them; Sovereignty does not upload anything.{' '}
            <span className="inline-flex items-center gap-1 text-[var(--status-success)]">
              <Lock className="w-3 h-3" /> {privateCount} private item(s) remain hidden.
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => navigate('/publish')}>
            Manage &amp; Publish
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={publicEntries.length + publicDocs.length === 0}
            onClick={handleExportPublicEdition}
          >
            <Download className="w-3.5 h-3.5" /> Export shareable HTML
          </Button>
        </div>
      </header>

      {publicEntries.length === 0 && publicDocs.length === 0 ? (
        <EmptyState
          icon={<Globe className="w-5 h-5" />}
          title="No public pages yet"
          description="Mark an entry Public in your Journal to collect it here. This reader is local to this device; export an HTML edition when you decide to share pages. Nothing is uploaded automatically."
          action={
            <Button variant="primary" onClick={() => navigate('/journal')}>
              <ArrowLeft className="w-4 h-4" /> Go to Your Journal
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          {/* Index of Public Entries */}
          <aside className="lg:col-span-4 space-y-3">
            <div className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
              Public Diary Entries ({publicEntries.length})
            </div>
            <div className="space-y-2">
              {publicEntries.map((entry) => {
                const isActive = activeEntry?.id === entry.id;
                return (
                  <Card
                    key={entry.id}
                    onClick={() => setSelectedId(entry.id)}
                    className={`p-4 ${
                      isActive ? 'border-[var(--accent)] bg-[var(--accent-soft)]/30' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                      <span>{entry.entryDate}</span>
                      <span>{journalMap.get(entry.journalId)?.name ?? 'Diary'}</span>
                    </div>
                    <h2 className="font-editorial text-lg font-medium mt-1">
                      {entry.title || 'Untitled page'}
                    </h2>
                    {entry.excerpt && (
                      <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                        {entry.excerpt}
                      </p>
                    )}
                  </Card>
                );
              })}
            </div>

            {publicDocs.length > 0 && (
              <div className="pt-4 space-y-2">
                <div className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
                  Public Library Notes ({publicDocs.length})
                </div>
                {publicDocs.map((doc) => (
                  <Card key={doc.id} onClick={() => navigate(`/library?doc=${doc.id}`)} className="p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-editorial text-base font-medium truncate">{doc.title}</span>
                      <Badge>{doc.kind}</Badge>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </aside>

          {/* Editorial Reading Sheet */}
          <article className="lg:col-span-8">
            {activeEntry && (
              <div className="rounded-[var(--radius-lg)] border border-[var(--border-medium)] bg-[var(--bg-elevated)] p-6 sm:p-10 shadow-[var(--shadow-card)] space-y-6">
                <div className="space-y-2 border-b border-[var(--border-subtle)] pb-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                    <Badge tone="accent">
                      <Globe className="w-3 h-3" /> Public
                    </Badge>
                    <span>{activeEntry.entryDate}</span>
                    {activeEntry.mood && <span className="capitalize">· {activeEntry.mood}</span>}
                    {activeEntry.weather && (
                      <span className="inline-flex items-center gap-1">
                        · <CloudSun className="w-3 h-3" /> {activeEntry.weather}
                      </span>
                    )}
                    {activeEntry.location && (
                      <span className="inline-flex items-center gap-1">
                        · <MapPin className="w-3 h-3" /> {activeEntry.location}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-3xl sm:text-4xl font-medium leading-tight">
                    {activeEntry.title || 'Untitled page'}
                  </h2>
                </div>

                <div
                  className="sovereignty-prose max-w-2xl"
                  dangerouslySetInnerHTML={{ __html: activeEntry.contentHtml }}
                />
              </div>
            )}
          </article>
        </div>
      )}
    </div>
  );
};

export default PublicChroniclePage;
