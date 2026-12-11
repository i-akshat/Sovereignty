import type {
  Collection,
  Journal,
  JournalEntry,
  LibraryDoc,
  Project,
  StudioTask,
} from '../types/sovereignty';

export type SearchResultType =
  | 'journal'
  | 'entry'
  | 'doc'
  | 'collection'
  | 'project'
  | 'task';

export interface SearchResult {
  id: string;
  type: SearchResultType;
  title: string;
  subtitle: string;
  snippet: string;
  tags: string[];
  date?: string;
  route: string;
  score: number;
}

function buildSnippet(text: string, query: string): string {
  if (!text) return '';
  const q = query.toLowerCase();
  const idx = text.toLowerCase().indexOf(q);
  if (idx === -1) {
    return text.length > 140 ? `${text.slice(0, 137)}...` : text;
  }
  const start = Math.max(0, idx - 45);
  const end = Math.min(text.length, idx + q.length + 90);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < text.length ? '...' : '';
  return `${prefix}${text.slice(start, end)}${suffix}`;
}

export function searchUniverse(
  query: string,
  data: {
    journals: Journal[];
    entries: JournalEntry[];
    docs: LibraryDoc[];
    collections: Collection[];
    projects: Project[];
    tasks: StudioTask[];
  },
  typeFilter: SearchResultType | 'all' = 'all',
): SearchResult[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];

  const results: SearchResult[] = [];
  const journalMap = new Map(data.journals.map((j) => [j.id, j]));

  if (typeFilter === 'all' || typeFilter === 'journal') {
    for (const j of data.journals) {
      const matchTitle = j.name.toLowerCase().includes(trimmed);
      const matchDesc = j.description.toLowerCase().includes(trimmed);
      if (matchTitle || matchDesc) {
        results.push({
          id: j.id,
          type: 'journal',
          title: j.name,
          subtitle: 'Journal Volume',
          snippet: j.description || 'Personal journal volume',
          tags: [],
          route: `/journal/${j.id}`,
          score: matchTitle ? 95 : 60,
        });
      }
    }
  }

  if (typeFilter === 'all' || typeFilter === 'entry') {
    for (const e of data.entries) {
      if (e.vaulted) continue;
      const inTitle = e.title.toLowerCase().includes(trimmed);
      const inBody = e.contentText.toLowerCase().includes(trimmed);
      const inTags = e.tags.some((t) => t.toLowerCase().includes(trimmed));
      const inDate = e.entryDate.includes(trimmed);
      const inCat = e.category.toLowerCase().includes(trimmed);
      if (inTitle || inBody || inTags || inDate || inCat) {
        const journalName = journalMap.get(e.journalId)?.name ?? 'Journal';
        results.push({
          id: e.id,
          type: 'entry',
          title: e.title || 'Untitled Entry',
          subtitle: `${journalName} · ${e.entryDate}`,
          snippet: buildSnippet(e.contentText, trimmed),
          tags: e.tags,
          date: e.entryDate,
          route: `/journal/${e.journalId}?entry=${e.id}`,
          score: inTitle ? 100 : inTags ? 85 : inDate ? 75 : 65,
        });
      }
    }
  }

  if (typeFilter === 'all' || typeFilter === 'doc') {
    for (const d of data.docs) {
      const inTitle = d.title.toLowerCase().includes(trimmed);
      const inBody = d.contentText.toLowerCase().includes(trimmed);
      const inTags = d.tags.some((t) => t.toLowerCase().includes(trimmed));
      const inKind = d.kind.toLowerCase().includes(trimmed);
      if (inTitle || inBody || inTags || inKind) {
        results.push({
          id: d.id,
          type: 'doc',
          title: d.title || 'Untitled Note',
          subtitle: `Library · ${d.kind}`,
          snippet: buildSnippet(d.contentText, trimmed),
          tags: d.tags,
          date: d.updatedAt.slice(0, 10),
          route: `/library?doc=${d.id}`,
          score: inTitle ? 98 : inTags ? 84 : 64,
        });
      }
    }
  }

  if (typeFilter === 'all' || typeFilter === 'collection') {
    for (const c of data.collections) {
      if (
        c.name.toLowerCase().includes(trimmed) ||
        c.description.toLowerCase().includes(trimmed)
      ) {
        results.push({
          id: c.id,
          type: 'collection',
          title: c.name,
          subtitle: 'Library Collection',
          snippet: c.description || 'Curated collection',
          tags: [],
          route: `/library?collection=${c.id}`,
          score: 82,
        });
      }
    }
  }

  if (typeFilter === 'all' || typeFilter === 'project') {
    for (const p of data.projects) {
      const inTitle = p.title.toLowerCase().includes(trimmed);
      const inDesc = p.description.toLowerCase().includes(trimmed) || p.goal.toLowerCase().includes(trimmed);
      const inTags = p.tags.some((t) => t.toLowerCase().includes(trimmed));
      if (inTitle || inDesc || inTags) {
        results.push({
          id: p.id,
          type: 'project',
          title: p.title,
          subtitle: `Studio Project · ${p.status}`,
          snippet: buildSnippet(`${p.goal} ${p.description}`, trimmed),
          tags: p.tags,
          date: p.deadline ?? undefined,
          route: `/studio?project=${p.id}`,
          score: inTitle ? 92 : 70,
        });
      }
    }
  }

  if (typeFilter === 'all' || typeFilter === 'task') {
    for (const t of data.tasks) {
      const inTitle = t.title.toLowerCase().includes(trimmed);
      const inNotes = t.notes.toLowerCase().includes(trimmed);
      const inTags = t.tags.some((tag) => tag.toLowerCase().includes(trimmed));
      const inDue = t.dueDate ? t.dueDate.includes(trimmed) : false;
      if (inTitle || inNotes || inTags || inDue) {
        results.push({
          id: t.id,
          type: 'task',
          title: t.title,
          subtitle: `Studio Task · ${t.status.replace('_', ' ')}`,
          snippet: t.notes || (t.dueDate ? `Due ${t.dueDate}` : 'Studio task'),
          tags: t.tags,
          date: t.dueDate ?? undefined,
          route: t.projectId ? `/studio?project=${t.projectId}` : '/studio',
          score: inTitle ? 88 : 62,
        });
      }
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
