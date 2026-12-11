import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, KeyRound, Search } from 'lucide-react';
import { db, patchRecord } from '../db/database';
import type { JournalEntry } from '../types/sovereignty';
import { Button, EmptyState } from '../components/ui/Primitives';
import { RichEditor } from '../components/editor/RichEditor';

export const VaultPage: React.FC = () => {
  const entries = useLiveQuery(() => db.entries.toArray(), []) ?? [];
  const journals = useLiveQuery(() => db.journals.toArray(), []) ?? [];
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const selectedId = searchParams.get('entry');
  const selected = entries.find((entry) => entry.id === selectedId && entry.vaulted) ?? null;
  const privatePages = useMemo(() => entries
    .filter((entry) => entry.vaulted)
    .filter((entry) => {
      const term = query.trim().toLocaleLowerCase();
      return !term || `${entry.title} ${entry.contentText}`.toLocaleLowerCase().includes(term);
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [entries, query]);

  const returnPage = async (entry: JournalEntry) => {
    await patchRecord(db.entries, entry.id, { vaulted: false, updatedAt: new Date().toISOString() });
    navigate(`/journal/${entry.journalId}?entry=${entry.id}`);
  };

  return (
    <main className="vault-room page-transition">
      <div className="vault-room-etching" aria-hidden="true" />
      <header className="vault-room-header">
        <div className="vault-room-mark"><KeyRound aria-hidden="true" /></div>
        <div className="vault-room-kicker">Behind the seal</div>
        <h1 className="font-editorial">Keepsakes</h1>
        <p>Pages you have chosen to keep apart. They stay on this device, encrypted with the rest of your journal.</p>
      </header>

      {privatePages.length === 0 ? (
        <div className="vault-room-empty">
          <EmptyState
            icon={<BookOpen className="w-5 h-5" />}
            title="Nothing is kept here yet"
            description="From any journal page, open its small actions menu and choose “Keep in the Vault.” It will disappear from your everyday timeline and search."
            action={<Button variant="secondary" onClick={() => navigate('/journal')}><ArrowLeft className="w-4 h-4" /> Return to your journals</Button>}
          />
        </div>
      ) : (
        <div className="vault-room-layout">
          <aside className="vault-room-index" aria-label="Keepsake pages">
            <label className="vault-room-search">
              <Search aria-hidden="true" />
              <input type="search" aria-label="Search keepsakes" placeholder="Search only in this room" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <div className="vault-room-count">{privatePages.length} {privatePages.length === 1 ? 'page' : 'pages'} · kept private</div>
            <div className="vault-room-list">
              {privatePages.map((entry) => (
                <button
                  type="button"
                  key={entry.id}
                  aria-current={entry.id === selectedId ? 'page' : undefined}
                  onClick={() => setSearchParams({ entry: entry.id })}
                  className={`vault-room-entry ${entry.id === selectedId ? 'is-active' : ''}`}
                >
                  <span>{entry.entryDate}</span>
                  <strong>{entry.title || 'Untitled page'}</strong>
                  <small>{entry.wordCount.toLocaleString()} words</small>
                </button>
              ))}
            </div>
          </aside>

          <section className="vault-room-page" aria-label="Selected keepsake">
            {selected ? (
              <>
                <div className="vault-page-meta"><span>{selected.entryDate}</span><span>{journals.find((journal) => journal.id === selected.journalId)?.name ?? 'Journal'}</span></div>
                <div className="vault-page-title-row">
                  <h2 className="font-editorial">{selected.title || 'Untitled page'}</h2>
                  <Button variant="ghost" size="sm" onClick={() => returnPage(selected)}>Return to journal</Button>
                </div>
                <RichEditor initialHtml={selected.contentHtml} onChangeHtml={() => {}} editable={false} placeholder="This page is quiet." wordCount={selected.wordCount} readingTimeMinutes={selected.readingTimeMinutes} />
              </>
            ) : (
              <div className="vault-room-unselected"><BookOpen aria-hidden="true" /><span>Choose a page to read it here.</span></div>
            )}
          </section>
        </div>
      )}
    </main>
  );
};

export default VaultPage;
