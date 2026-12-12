import React, { Suspense, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  GitBranch,
  List,
  Network,
  RotateCcw,
  Search,
} from 'lucide-react';
import { addKnowledgeLink, db } from '../db/database';
import { useUniverse } from '../context/UniverseContext';
import { Badge, Button, Card, EmptyState, Modal } from '../components/ui/Primitives';
import type { AtlasNodeItem } from '../components/charts/AtlasGraphChart';
import { useReducedMotion } from '../utils/useReducedMotion';

const LazyAtlasGraphChart = React.lazy(
  () => import('../components/charts/AtlasGraphChart'),
);

export const AtlasPage: React.FC = () => {
  const navigate = useNavigate();
  const { settings, notify } = useUniverse();
  const reducedMotion = useReducedMotion(settings.reducedMotion);

  const entries = useLiveQuery(() => db.entries.toArray(), []) ?? [];
  const docs = useLiveQuery(() => db.docs.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const links = useLiveQuery(() => db.links.toArray(), []) ?? [];

  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph');
  const [typeFilter, setTypeFilter] = useState<'all' | 'entry' | 'doc' | 'project'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [sourceId, setSourceId] = useState('');
  const [targetId, setTargetId] = useState('');
  const [edgeLabel, setEdgeLabel] = useState('relates to');

  const { nodes, visibleEdges } = useMemo(() => {
    const raw: Array<Omit<AtlasNodeItem, 'degree'>> = [];
    const vaultedIds = new Set(entries.filter((entry) => entry.vaulted).map((entry) => entry.id));

    for (const e of entries) {
      if (e.archived || e.vaulted) continue;
      raw.push({
        id: e.id,
        type: 'entry',
        title: e.title || 'Untitled Entry',
        subtitle: `Journal · ${e.entryDate}`,
        tags: e.tags,
        route: `/journal/${e.journalId}?entry=${e.id}`,
      });
    }
    for (const d of docs) {
      if (d.archived) continue;
      raw.push({
        id: d.id,
        type: 'doc',
        title: d.title || 'Untitled Note',
        subtitle: `Library · ${d.kind}`,
        tags: d.tags,
        route: `/library?doc=${d.id}`,
      });
    }
    for (const p of projects) {
      if (p.status === 'archived') continue;
      raw.push({
        id: p.id,
        type: 'project',
        title: p.title,
        subtitle: `Studio · ${p.status}`,
        tags: p.tags,
        route: `/studio?project=${p.id}`,
      });
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = raw.filter((n) => {
      if (typeFilter !== 'all' && n.type !== typeFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q)) ||
        n.subtitle.toLowerCase().includes(q)
      );
    });

    const degreeMap = new Map<string, number>();
    for (const edge of links) {
      if (vaultedIds.has(edge.sourceId) || vaultedIds.has(edge.targetId)) continue;
      degreeMap.set(edge.sourceId, (degreeMap.get(edge.sourceId) ?? 0) + 1);
      degreeMap.set(edge.targetId, (degreeMap.get(edge.targetId) ?? 0) + 1);
    }

    const items: AtlasNodeItem[] = filtered.map((item) => ({
      ...item,
      degree: degreeMap.get(item.id) ?? 0,
    }));

    const nodeIds = new Set(items.map((n) => n.id));
    const filteredEdges = links.filter(
      (l) => nodeIds.has(l.sourceId) && nodeIds.has(l.targetId),
    );

    return { nodes: items, visibleEdges: filteredEdges };
  }, [entries, docs, projects, links, typeFilter, searchQuery]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) ?? null : null;

  const selectedNodeConnections = useMemo(() => {
    if (!selectedNode) return [];
    return visibleEdges
      .filter((e) => e.sourceId === selectedNode.id || e.targetId === selectedNode.id)
      .map((e) => {
        const otherId = e.sourceId === selectedNode.id ? e.targetId : e.sourceId;
        return { edge: e, target: nodeMap.get(otherId) };
      })
      .filter((x) => Boolean(x.target));
  }, [selectedNode, visibleEdges, nodeMap]);

  const handleCreateConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = nodeMap.get(sourceId);
    const t = nodeMap.get(targetId);
    if (!s || !t || s.id === t.id) return;
    await addKnowledgeLink(s.id, s.type, t.id, t.type, edgeLabel.trim() || 'connects to');
    notify({ tone: 'success', title: `Connected "${s.title}" and "${t.title}"` });
    setConnectModalOpen(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <div className="text-xs uppercase tracking-[0.16em] text-[var(--accent-strong)]">
            World III · Atlas
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium mt-1">
            Threads between ideas
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            A map of the notes, pages, and projects you have connected. Drag to wander, then open any marked place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setSourceId(selectedNode?.id ?? nodes[0]?.id ?? '');
              setTargetId(nodes[1]?.id ?? '');
              setConnectModalOpen(true);
            }}
            disabled={nodes.length < 2}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Connect Nodes
          </Button>
          <div className="inline-flex rounded-[var(--radius-sm)] border border-[var(--border-subtle)] overflow-hidden">
            <button
              type="button"
              onClick={() => setViewMode('graph')}
              aria-pressed={viewMode === 'graph'}
              className={`px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'graph'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              Constellation
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Index List
            </button>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter nodes by title or #tag..."
            aria-label="Filter atlas nodes"
            className="w-full pl-9 pr-3 py-2 text-xs rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', 'All'],
              ['entry', 'Journal Entries'],
              ['doc', 'Library Notes'],
              ['project', 'Projects'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTypeFilter(id)}
              aria-pressed={typeFilter === id}
              className={`px-3 py-1.5 rounded-full text-xs cursor-pointer ${
                typeFilter === id
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-medium'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {nodes.length === 0 ? (
        <EmptyState
          icon={<Network className="w-5 h-5" />}
          title="No nodes match this filter"
          description="Create journal entries, library notes, or projects—or clear your current search filter."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setTypeFilter('all');
                setSelectedNodeId(null);
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear filters
            </Button>
          }
        />
      ) : viewMode === 'graph' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 folio-frame rounded-[var(--radius-lg)] overflow-hidden relative min-h-[460px]">
            <Suspense
              fallback={
                <div className="h-[460px] flex items-center justify-center text-xs text-[var(--text-muted)]">
                  Mapping knowledge constellation...
                </div>
              }
            >
              <LazyAtlasGraphChart
                nodes={nodes}
                edges={visibleEdges}
                selectedNodeId={selectedNodeId}
                theme={settings.theme}
                reducedMotion={reducedMotion}
                onSelectNode={setSelectedNodeId}
              />
            </Suspense>
            <div className="px-4 py-2 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] flex flex-wrap justify-between gap-2">
              <span>{nodes.length} nodes · {visibleEdges.length} connections</span>
              <span>Move nodes to rearrange · Scroll to zoom · Select to open</span>
            </div>
          </div>

          <aside className="lg:col-span-4">
            <Card className="p-5 space-y-4 folio-frame">
              {selectedNode ? (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge tone="accent">{selectedNode.subtitle}</Badge>
                      <h2 className="font-editorial text-xl font-medium mt-2">
                        {selectedNode.title}
                      </h2>
                    </div>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => navigate(selectedNode.route)}
                    >
                      Open <ArrowUpRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  {selectedNode.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedNode.tags.map((t) => (
                        <Badge key={t}>#{t}</Badge>
                      ))}
                    </div>
                  )}

                  <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Direct Connections ({selectedNodeConnections.length})
                    </div>
                    {selectedNodeConnections.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        No connections yet. Use "Connect Nodes" to link this thought.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {selectedNodeConnections.map(({ edge, target }) =>
                          target ? (
                            <li key={edge.id}>
                              <button
                                type="button"
                                onClick={() => setSelectedNodeId(target.id)}
                                className="w-full text-left px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] hover:bg-[var(--bg-interactive)] border border-[var(--border-subtle)] text-xs cursor-pointer"
                              >
                                <div className="font-medium text-[var(--text-primary)]">
                                  {target.title}
                                </div>
                                <div className="text-[10px] text-[var(--text-muted)]">
                                  {edge.label} · {target.subtitle}
                                </div>
                              </button>
                            </li>
                          ) : null,
                        )}
                      </ul>
                    )}
                  </div>
                </>
              ) : (
                <div className="py-8 text-center space-y-2">
                  <Network className="w-6 h-6 mx-auto text-[var(--accent)]" />
                  <h2 className="font-editorial text-xl font-medium">Select a Node</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Click any point in the constellation to inspect its links, tags, and jump straight into its page.
                  </p>
                </div>
              )}
            </Card>
          </aside>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {nodes.map((node) => (
            <Card key={node.id} onClick={() => navigate(node.route)} className="p-4 folio-frame">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="accent">{node.subtitle}</Badge>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {node.degree} {node.degree === 1 ? 'link' : 'links'}
                </span>
              </div>
              <h3 className="font-editorial text-lg font-medium mt-2">{node.title}</h3>
              {node.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {node.tags.slice(0, 4).map((t) => (
                    <span
                      key={t}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-muted)]"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={connectModalOpen}
        onClose={() => setConnectModalOpen(false)}
        title="Create Knowledge Connection"
        subtitle="Bridge any entry, library note, or studio project"
      >
        <form onSubmit={handleCreateConnection} className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">From</label>
            <select
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
            >
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  [{n.type}] {n.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Relationship</label>
            <input
              type="text"
              value={edgeLabel}
              onChange={(e) => setEdgeLabel(e.target.value)}
              placeholder="inspires, references, supports..."
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">To</label>
            <select
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-medium)]"
            >
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  [{n.type}] {n.title}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setConnectModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={!sourceId || !targetId || sourceId === targetId}
            >
              Create Connection
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
