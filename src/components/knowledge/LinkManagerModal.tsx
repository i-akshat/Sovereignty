import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link2, Plus, Trash2, ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { addKnowledgeLink, db, removeKnowledgeLink } from '../../db/database';
import { Button, Modal } from '../ui/Primitives';
import { useUniverse } from '../../context/UniverseContext';

interface LinkManagerProps {
  itemId: string;
  itemType: 'entry' | 'doc' | 'project';
  itemTitle: string;
}

export const ConnectedKnowledgePanel: React.FC<LinkManagerProps> = ({
  itemId,
  itemType,
  itemTitle,
}) => {
  const navigate = useNavigate();
  const { notify } = useUniverse();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [relationLabel, setRelationLabel] = useState('relates to');

  const entries = useLiveQuery(() => db.entries.toArray(), []) ?? [];
  const docs = useLiveQuery(() => db.docs.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const links = useLiveQuery(() => db.links.toArray(), []) ?? [];
  const vaultedEntryIds = useMemo(() => new Set(entries.filter((entry) => entry.vaulted).map((entry) => entry.id)), [entries]);
  const itemIsVaulted = vaultedEntryIds.has(itemId);

  const nodeLookup = useMemo(() => {
    const map = new Map<
      string,
      { id: string; type: 'entry' | 'doc' | 'project'; title: string; subtitle: string; route: string }
    >();
    for (const e of entries) {
      if (e.vaulted) continue;
      map.set(e.id, {
        id: e.id,
        type: 'entry',
        title: e.title || 'Untitled Entry',
        subtitle: `Journal · ${e.entryDate}`,
        route: `/journal/${e.journalId}?entry=${e.id}`,
      });
    }
    for (const d of docs) {
      map.set(d.id, {
        id: d.id,
        type: 'doc',
        title: d.title || 'Untitled Note',
        subtitle: `Library · ${d.kind}`,
        route: `/library?doc=${d.id}`,
      });
    }
    for (const p of projects) {
      map.set(p.id, {
        id: p.id,
        type: 'project',
        title: p.title,
        subtitle: `Studio · ${p.status}`,
        route: `/studio?project=${p.id}`,
      });
    }
    return map;
  }, [entries, docs, projects]);

  const connectedEdges = useMemo(
    () => links.filter((link) => {
      if (link.sourceId !== itemId && link.targetId !== itemId) return false;
      if (itemIsVaulted) return true;
      const otherId = link.sourceId === itemId ? link.targetId : link.sourceId;
      return !vaultedEntryIds.has(otherId);
    }),
    [itemIsVaulted, links, itemId, vaultedEntryIds],
  );

  const alreadyLinkedIds = useMemo(() => {
    const set = new Set<string>([itemId]);
    for (const edge of connectedEdges) {
      set.add(edge.sourceId);
      set.add(edge.targetId);
    }
    return set;
  }, [connectedEdges, itemId]);

  const candidates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return Array.from(nodeLookup.values()).filter((node) => {
      if (alreadyLinkedIds.has(node.id)) return false;
      if (!q) return true;
      return node.title.toLowerCase().includes(q) || node.subtitle.toLowerCase().includes(q);
    });
  }, [nodeLookup, alreadyLinkedIds, searchTerm]);

  const handleLink = async (target: { id: string; type: 'entry' | 'doc' | 'project'; title: string }) => {
    try {
      await addKnowledgeLink(
        itemId,
        itemType,
        target.id,
        target.type,
        relationLabel.trim() || 'relates to',
      );
      notify({
        tone: 'success',
        title: 'Connection created',
        description: `Linked "${itemTitle}" with "${target.title}".`,
      });
      setPickerOpen(false);
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Could not link items',
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  };

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-[var(--accent)]" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Connected Thoughts &amp; Backlinks ({connectedEdges.length})
          </h3>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
          <Plus className="w-3.5 h-3.5" />
          Connect
        </Button>
      </div>

      {connectedEdges.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)]">
          No linked notes, entries, or projects yet. Connect related thoughts without duplicating them.
        </p>
      ) : (
        <ul className="space-y-2">
          {connectedEdges.map((edge) => {
            const otherId = edge.sourceId === itemId ? edge.targetId : edge.sourceId;
            const other = nodeLookup.get(otherId);
            if (!other) return null;
            return (
              <li
                key={edge.id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
              >
                <button
                  type="button"
                  onClick={() => navigate(other.route)}
                  className="text-left flex-1 min-w-0 cursor-pointer group"
                >
                  <div className="flex items-center gap-1.5 text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-strong)] truncate">
                    <span className="truncate">{other.title}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {edge.label} · {other.subtitle}
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={`Remove connection to ${other.title}`}
                  onClick={() => removeKnowledgeLink(edge.id)}
                  className="p-1.5 text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Connect Knowledge"
        subtitle={`Create a bidirectional link from "${itemTitle}"`}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Relationship label
            </label>
            <input
              type="text"
              value={relationLabel}
              onChange={(e) => setRelationLabel(e.target.value)}
              placeholder="relates to, inspires, supports..."
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)] text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Find entry, library note, or project
            </label>
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by title or world..."
              autoFocus
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)] text-[var(--text-primary)]"
            />
          </div>
          <div className="max-h-64 overflow-y-auto space-y-1.5 pt-1">
            {candidates.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                No matching items available to link.
              </p>
            ) : (
              candidates.slice(0, 25).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLink(item)}
                  className="w-full text-left px-3 py-2.5 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-interactive)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">{item.subtitle}</div>
                  </div>
                  <span className="text-xs text-[var(--accent-strong)] shrink-0">Link</span>
                </button>
              ))
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};
