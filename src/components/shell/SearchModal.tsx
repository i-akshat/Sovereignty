import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CheckSquare,
  Clock,
  Folder,
  Layers,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { db } from '../../db/database';
import { useUniverse } from '../../context/UniverseContext';
import { searchUniverse, type SearchResultType } from '../../utils/search';
import { Modal } from '../ui/Primitives';

const FILTERS: Array<{ id: SearchResultType | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'entry', label: 'Entries' },
  { id: 'doc', label: 'Library' },
  { id: 'journal', label: 'Journals' },
  { id: 'collection', label: 'Collections' },
  { id: 'project', label: 'Projects' },
  { id: 'task', label: 'Tasks' },
];

function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark
            key={i}
            className="bg-[var(--accent-soft)] text-[var(--accent-strong)] px-0.5 rounded"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}

export const SearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen, settings, updateUserSettings } = useUniverse();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<SearchResultType | 'all'>('all');

  const journals = useLiveQuery(() => db.journals.toArray(), []) ?? [];
  const entries = useLiveQuery(() => db.entries.toArray(), []) ?? [];
  const docs = useLiveQuery(() => db.docs.toArray(), []) ?? [];
  const collections = useLiveQuery(() => db.collections.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];

  const results = useMemo(
    () =>
      searchUniverse(
        query,
        { journals, entries, docs, collections, projects, tasks },
        typeFilter,
      ),
    [query, journals, entries, docs, collections, projects, tasks, typeFilter],
  );

  const handleOpenResult = async (route: string) => {
    const trimmed = query.trim();
    if (trimmed) {
      const next = [trimmed, ...settings.recentSearches.filter((s) => s !== trimmed)].slice(0, 6);
      await updateUserSettings({ recentSearches: next });
    }
    setSearchOpen(false);
    navigate(route);
  };

  const renderIcon = (type: SearchResultType) => {
    switch (type) {
      case 'journal':
      case 'entry':
        return <BookOpen className="w-4 h-4 text-[var(--accent)]" />;
      case 'doc':
        return <Layers className="w-4 h-4 text-[var(--status-info)]" />;
      case 'collection':
        return <Folder className="w-4 h-4 text-[var(--accent-strong)]" />;
      case 'project':
        return <Sparkles className="w-4 h-4 text-[var(--status-success)]" />;
      case 'task':
        return <CheckSquare className="w-4 h-4 text-[var(--status-warning)]" />;
    }
  };

  return (
    <Modal
      open={searchOpen}
      onClose={() => setSearchOpen(false)}
      title="Find something you kept"
      subtitle="Search journal pages, notes, tags, dates, and plans on this device."
      maxWidth="max-w-2xl"
    >
      <div className="search-workbench space-y-4">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, prose, #tags, YYYY-MM-DD dates, or projects..."
            aria-label="Search universe"
            autoFocus
            className="w-full pl-10 pr-10 py-2.5 text-sm rounded-[var(--radius-md)] bg-[var(--bg-elevated)] border border-[var(--border-medium)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Search type filters">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTypeFilter(f.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                typeFilter === f.id
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'bg-[var(--bg-interactive)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Recent Searches when query is empty */}
        {!query.trim() && (
          <div className="py-3">
            {settings.recentSearches.length > 0 ? (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs uppercase tracking-wider text-[var(--text-muted)]">
                    Recent Searches
                  </span>
                  <button
                    type="button"
                    onClick={() => updateUserSettings({ recentSearches: [] })}
                    className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {settings.recentSearches.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setQuery(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Clock className="w-3 h-3" />
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)] text-center py-6">
                Type any keyword, tag, or date to search locally across your entire workspace.
              </p>
            )}
          </div>
        )}

        {/* Results */}
        {query.trim() && (
          <div className="max-h-[48vh] overflow-y-auto space-y-2">
            {results.length === 0 ? (
              <div className="text-center py-8">
                <p className="font-editorial text-lg text-[var(--text-primary)]">
                  No matching records found
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Try another keyword, remove a type filter, or search by date (e.g. 2026).
                </p>
              </div>
            ) : (
              results.map((r) => (
                <button
                  key={`${r.type}_${r.id}`}
                  type="button"
                  onClick={() => handleOpenResult(r.route)}
                  className="w-full text-left p-3.5 rounded-[var(--radius-md)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-interactive)] border border-[var(--border-subtle)] transition-colors cursor-pointer flex items-start gap-3"
                >
                  <div className="mt-0.5 shrink-0">{renderIcon(r.type)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm text-[var(--text-primary)] truncate">
                        <HighlightText text={r.title} query={query} />
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                        {r.subtitle}
                      </span>
                    </div>
                    {r.snippet && (
                      <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                        <HighlightText text={r.snippet} query={query} />
                      </p>
                    )}
                    {r.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {r.tags.slice(0, 4).map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-muted)]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
