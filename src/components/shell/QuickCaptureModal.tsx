import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, CheckSquare, Feather } from 'lucide-react';
import {
  createValidatedDoc,
  createValidatedEntry,
  createValidatedJournal,
  createValidatedTask,
  db,
  todayIsoDate,
} from '../../db/database';
import { useUniverse } from '../../context/UniverseContext';
import { Button, Modal } from '../ui/Primitives';

type CaptureMode = 'entry' | 'idea' | 'task';

export const QuickCaptureModal: React.FC = () => {
  const { quickCaptureOpen, setQuickCaptureOpen, notify } = useUniverse();
  const journals = useLiveQuery(() => db.journals.filter((j) => !j.archived).toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.filter((p) => p.status !== 'archived').toArray(), []) ?? [];

  const [mode, setMode] = useState<CaptureMode>('entry');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [selectedJournalId, setSelectedJournalId] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedJournalId && journals.length > 0) {
      setSelectedJournalId(journals[0].id);
    }
  }, [journals, selectedJournalId]);

  const resetForm = () => {
    setTitle('');
    setBody('');
    setTagsRaw('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !body.trim()) return;
    setSaving(true);
    try {
      const tags = tagsRaw
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean);

      if (mode === 'entry') {
        let jId = selectedJournalId;
        if (!jId) {
          const created = await createValidatedJournal({
            name: 'Personal Chronicle',
            description: 'Default private journal',
            coverStyle: 'obsidian-linen',
            icon: 'feather',
            accentColor: '#BD8B6E',
            pinned: false,
            favorite: false,
            archived: false,
            isSample: false,
          });
          jId = created.id;
        }
        const safeHtml = body
          .split(/\n{2,}/)
          .map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`)
          .join('');
        await createValidatedEntry({
          journalId: jId,
          title: title.trim() || `Quick Thought — ${todayIsoDate()}`,
          contentHtml: safeHtml || '<p></p>',
          tags,
          entryDate: todayIsoDate(),
          category: 'Quick Capture',
        });
        notify({ tone: 'success', title: 'Captured to Journal' });
      } else if (mode === 'idea') {
        const safeHtml = body
          .split(/\n{2,}/)
          .map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`)
          .join('');
        await createValidatedDoc({
          title: title.trim() || 'Captured Idea',
          kind: 'idea',
          contentHtml: safeHtml || '<p></p>',
          tags,
        });
        notify({ tone: 'success', title: 'Saved to Library' });
      } else {
        await createValidatedTask({
          title: title.trim() || body.trim(),
          notes: title.trim() ? body.trim() : '',
          projectId: selectedProjectId || null,
          tags,
          dueDate: todayIsoDate(),
        });
        notify({ tone: 'success', title: 'Task added to Studio' });
      }

      resetForm();
      setQuickCaptureOpen(false);
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Capture failed',
        description: err instanceof Error ? err.message : 'Unable to save locally.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={quickCaptureOpen}
      onClose={() => setQuickCaptureOpen(false)}
      title="Catch a thought"
      ariaLabel="Quick Capture"
      subtitle="Write a line, save a note, or leave yourself a small task."
    >
      <form onSubmit={handleSave} className="quick-capture-form space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setMode('entry')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-[var(--radius-sm)] text-xs font-medium border cursor-pointer ${
              mode === 'entry'
                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-strong)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <Feather className="w-3.5 h-3.5" />
            Journal
          </button>
          <button
            type="button"
            onClick={() => setMode('idea')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-[var(--radius-sm)] text-xs font-medium border cursor-pointer ${
              mode === 'idea'
                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-strong)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Library Idea
          </button>
          <button
            type="button"
            onClick={() => setMode('task')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-[var(--radius-sm)] text-xs font-medium border cursor-pointer ${
              mode === 'task'
                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-strong)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            Studio Task
          </button>
        </div>

        {mode === 'entry' && journals.length > 0 && (
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Journal</label>
            <select
              value={selectedJournalId}
              onChange={(e) => setSelectedJournalId(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)] text-[var(--text-primary)]"
            >
              {journals.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === 'task' && projects.length > 0 && (
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Project (optional)
            </label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)] text-[var(--text-primary)]"
            >
              <option value="">No project (Inbox)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">
            {mode === 'task' ? 'Task' : 'Title'}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              mode === 'task' ? 'What needs doing?' : 'Give this thought a quiet title...'
            }
            autoFocus
            className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)] text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">
            {mode === 'task' ? 'Notes (optional)' : 'Thought'}
          </label>
          <textarea
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write freely — saved directly to your device..."
            className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)] text-[var(--text-primary)] resize-y"
          />
        </div>

        <div>
          <label className="block text-xs text-[var(--text-secondary)] mb-1">
            Tags (comma separated)
          </label>
          <input
            type="text"
            value={tagsRaw}
            onChange={(e) => setTagsRaw(e.target.value)}
            placeholder="reflection, reading, craft"
            className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)] text-[var(--text-primary)]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={() => setQuickCaptureOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving || (!title.trim() && !body.trim())}>
            {saving ? 'Keeping…' : 'Keep this'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
