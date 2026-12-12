import Dexie, { type Table } from 'dexie';
import { createVaultEncryptionMiddleware, decryptLocalText, encryptLocalText, getActiveVaultKey } from '../security/vaultCrypto';
import {
  CollectionSchema,
  GoalSchema,
  JournalEntrySchema,
  JournalSchema,
  LibraryDocSchema,
  LinkEdgeSchema,
  ProjectSchema,
  PublicationRecordSchema,
  StudioTaskSchema,
  UserSettingsSchema,
  type Collection,
  type Goal,
  type Journal,
  type JournalEntry,
  type LibraryDoc,
  type LinkEdge,
  type Project,
  type PublicationRecord,
  type StudioTask,
  type UserSettings,
} from '../types/sovereignty';

export const CURRENT_SCHEMA_VERSION = 5;

export interface VaultStageRecord {
  key: string;
  tableName: string;
  record: Record<string, unknown>;
}

export interface StoredRecoveryDraft {
  id: string;
  kind: 'entry' | 'doc';
  itemId: string;
  savedAt: string;
  envelope: import('../types/sovereignty').VaultEnvelope;
}

export class SovereigntyDB extends Dexie {
  journals!: Table<Journal, string>;
  entries!: Table<JournalEntry, string>;
  collections!: Table<Collection, string>;
  docs!: Table<LibraryDoc, string>;
  projects!: Table<Project, string>;
  tasks!: Table<StudioTask, string>;
  goals!: Table<Goal, string>;
  links!: Table<LinkEdge, string>;
  publications!: Table<PublicationRecord, string>;
  settings!: Table<UserSettings, string>;
  vaultStage!: Table<VaultStageRecord, string>;
  recoveryDrafts!: Table<StoredRecoveryDraft, string>;

  constructor(name = 'sovereignty_universe_v1') {
    super(name);
    this.use(createVaultEncryptionMiddleware());
    this.version(1).stores({
      journals: 'id, name, pinned, favorite, archived, updatedAt',
      entries:
        'id, journalId, entryDate, category, pinned, favorite, archived, milestone, visibility, updatedAt, *tags, *linkedIds',
      collections: 'id, name, parentId, updatedAt',
      docs: 'id, collectionId, parentDocId, kind, pinned, favorite, archived, visibility, updatedAt, *tags, *linkedIds',
      projects: 'id, status, priority, deadline, updatedAt, *tags, *linkedIds',
      tasks: 'id, projectId, status, priority, dueDate, isMilestone, updatedAt',
      goals: 'id, horizon, completed, updatedAt',
      links: 'id, sourceId, targetId, sourceType, targetType',
      publications: 'id, visibilityMode, slug, exportedAt',
      settings: 'id',
    });
    this.version(2)
      .stores({
        journals: 'id, name, pinned, favorite, archived, updatedAt',
        entries:
          'id, journalId, entryDate, category, pinned, favorite, archived, milestone, visibility, updatedAt, *tags, *linkedIds',
        collections: 'id, name, parentId, updatedAt',
        docs: 'id, collectionId, parentDocId, kind, pinned, favorite, archived, visibility, updatedAt, *tags, *linkedIds',
        projects: 'id, status, priority, deadline, updatedAt, *tags, *linkedIds',
        tasks: 'id, projectId, status, priority, dueDate, isMilestone, updatedAt',
        goals: 'id, horizon, completed, updatedAt',
        links: 'id, sourceId, targetId, sourceType, targetType',
        publications: 'id, visibilityMode, slug, exportedAt',
        settings: 'id',
      })
      .upgrade(async (tx) => {
        const existing = await tx.table('settings').get('user-settings');
        if (!existing || typeof existing !== 'object') return;
        const qualityTier = ['auto', 'high', 'medium', 'low'].includes(existing.qualityTier)
          ? existing.qualityTier
          : 'auto';
        await tx.table('settings').put({ ...existing, qualityTier });
      });
    this.version(3)
      .stores({
        journals: 'id, name, pinned, favorite, archived, updatedAt',
        entries:
          'id, journalId, entryDate, category, pinned, favorite, archived, milestone, visibility, updatedAt, *tags, *linkedIds',
        collections: 'id, name, parentId, updatedAt',
        docs: 'id, collectionId, parentDocId, kind, pinned, favorite, archived, visibility, updatedAt, *tags, *linkedIds',
        projects: 'id, status, priority, deadline, updatedAt, *tags, *linkedIds',
        tasks: 'id, projectId, status, priority, dueDate, isMilestone, updatedAt',
        goals: 'id, horizon, completed, updatedAt',
        links: 'id, sourceId, targetId, sourceType, targetType',
        publications: 'id, visibilityMode, slug, exportedAt',
        settings: 'id',
        vaultStage: 'key, tableName',
      })
      .upgrade(async (tx) => {
        await tx.table('vaultStage').clear();
      });
    this.version(4)
      .stores({
        journals: 'id, name, pinned, favorite, archived, updatedAt',
        entries:
          'id, journalId, entryDate, category, pinned, favorite, archived, milestone, visibility, updatedAt, *tags, *linkedIds',
        collections: 'id, name, parentId, updatedAt',
        docs: 'id, collectionId, parentDocId, kind, pinned, favorite, archived, visibility, updatedAt, *tags, *linkedIds',
        projects: 'id, status, priority, deadline, updatedAt, *tags, *linkedIds',
        tasks: 'id, projectId, status, priority, dueDate, isMilestone, updatedAt',
        goals: 'id, horizon, completed, updatedAt',
        links: 'id, sourceId, targetId, sourceType, targetType',
        publications: 'id, visibilityMode, slug, exportedAt',
        settings: 'id',
        vaultStage: 'key, tableName',
        recoveryDrafts: 'id, kind, itemId, savedAt',
      })
      .upgrade(async (tx) => {
        await tx.table('recoveryDrafts').clear();
      });
    this.version(5)
      .stores({
        journals: 'id, name, pinned, favorite, archived, updatedAt',
        entries:
          'id, journalId, entryDate, category, pinned, favorite, archived, milestone, visibility, updatedAt, *tags, *linkedIds',
        collections: 'id, name, parentId, updatedAt',
        docs: 'id, collectionId, parentDocId, kind, pinned, favorite, archived, visibility, updatedAt, *tags, *linkedIds',
        projects: 'id, status, priority, deadline, updatedAt, *tags, *linkedIds',
        tasks: 'id, projectId, status, priority, dueDate, isMilestone, updatedAt',
        goals: 'id, horizon, completed, updatedAt',
        links: 'id, sourceId, targetId, sourceType, targetType',
        publications: 'id, visibilityMode, slug, exportedAt',
        settings: 'id',
        vaultStage: 'key, tableName',
        recoveryDrafts: 'id, kind, itemId, savedAt',
      })
      .upgrade(async (tx) => {
        // Add optional diary atmosphere fields without changing or discarding any prose.
        // Legacy encrypted records keep their ciphertext; new values are rewrapped after unlock.
        await tx.table('entries').toCollection().modify((entry: Record<string, unknown>) => {
          if (typeof entry.weather !== 'string') entry.weather = '';
          if (typeof entry.location !== 'string') entry.location = '';
          if (!['morning', 'afternoon', 'evening', 'midnight'].includes(String(entry.timeOfDay))) {
            entry.timeOfDay = 'evening';
          }
        });
      });
  }
}

export const db = new SovereigntyDB();

export const DEFAULT_SETTINGS: UserSettings = UserSettingsSchema.parse({
  id: 'user-settings',
});

export async function getOrCreateSettings(): Promise<UserSettings> {
  const existing = await db.settings.get('user-settings');
  if (existing) {
    const parsed = UserSettingsSchema.safeParse(existing);
    if (parsed.success) return parsed.data;
  }
  await db.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export async function updateSettings(patch: Partial<UserSettings>): Promise<UserSettings> {
  const current = await getOrCreateSettings();
  const merged = UserSettingsSchema.parse({ ...current, ...patch, id: 'user-settings' });
  await db.settings.put(merged);
  return merged;
}

const ATMOSPHERE_ENCRYPTION_MIGRATION_KEY = 'sovereignty:migration:entry-atmosphere-encryption-v1';

/**
 * Rewrites existing entries once after vault unlock so weather and place fields
 * added before they were classified as protected are moved into the encrypted payload.
 */
export async function migrateEntryAtmosphereEncryption(): Promise<void> {
  if (!getActiveVaultKey()) return;
  try {
    if (window.localStorage.getItem(ATMOSPHERE_ENCRYPTION_MIGRATION_KEY) === 'complete') return;
  } catch {
    // If local storage is unavailable, the safe migration can still run for this session.
  }

  const entries = await db.entries.toArray();
  if (entries.length > 0) await db.entries.bulkPut(entries);

  try {
    window.localStorage.setItem(ATMOSPHERE_ENCRYPTION_MIGRATION_KEY, 'complete');
  } catch {
    // Retrying on a future unlock is safe if the marker cannot be written.
  }
}

/** Read/merge/put keeps encrypted records compatible with async Web Crypto transforms. */
export async function patchRecord<T extends { id: string }>(
  table: Table<T, string>,
  id: string,
  patch: Partial<T>,
): Promise<void> {
  const current = await table.get(id);
  if (!current) return;
  await table.put({ ...current, ...patch });
}

export function stripHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function computeTextMetrics(html: string): {
  contentText: string;
  excerpt: string;
  wordCount: number;
  readingTimeMinutes: number;
} {
  const contentText = stripHtml(html);
  const words = contentText ? contentText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));
  const excerpt =
    contentText.length > 180 ? `${contentText.slice(0, 177).trimEnd()}...` : contentText;
  return { contentText, excerpt, wordCount, readingTimeMinutes };
}

export function generateId(prefix = 'sov'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function todayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // Graceful fallback when storage API is restricted
  }
  return false;
}

export async function getStorageDiagnostics(): Promise<{
  persisted: boolean;
  usageBytes: number | null;
  quotaBytes: number | null;
}> {
  let persisted = false;
  let usageBytes: number | null = null;
  let quotaBytes: number | null = null;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage) {
      if (navigator.storage.persisted) {
        persisted = await navigator.storage.persisted();
      }
      if (navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        usageBytes = typeof est.usage === 'number' ? est.usage : null;
        quotaBytes = typeof est.quota === 'number' ? est.quota : null;
      }
    }
  } catch {
    // Ignore unsupported environments
  }
  return { persisted, usageBytes, quotaBytes };
}

// Draft recovery helpers using localStorage so sudden crashes never lose unsaved prose
const DRAFT_PREFIX = 'sovereignty:draft:';

export interface RecoveryDraft {
  itemId: string;
  kind: 'entry' | 'doc';
  title: string;
  contentHtml: string;
  savedAt: string;
}

export async function saveRecoveryDraft(draft: RecoveryDraft): Promise<void> {
  try {
    const key = getActiveVaultKey();
    if (!key) return;
    const encrypted = await encryptLocalText(JSON.stringify(draft), key);
    localStorage.setItem(`${DRAFT_PREFIX}${draft.kind}:${draft.itemId}`, JSON.stringify(encrypted));
  } catch {
    // Ignore quota errors on draft cache
  }
}

export async function loadRecoveryDraft(kind: 'entry' | 'doc', itemId: string): Promise<RecoveryDraft | null> {
  try {
    const raw = localStorage.getItem(`${DRAFT_PREFIX}${kind}:${itemId}`);
    if (!raw) return null;
    const key = getActiveVaultKey();
    if (!key) return null;
    const stored = JSON.parse(raw) as RecoveryDraft | import('../types/sovereignty').VaultEnvelope;
    let parsed: RecoveryDraft;
    if ('ciphertext' in stored && 'iv' in stored) {
      parsed = JSON.parse(await decryptLocalText(stored, key)) as RecoveryDraft;
    } else {
      parsed = stored as RecoveryDraft;
      const encrypted = await encryptLocalText(JSON.stringify(parsed), key);
      localStorage.setItem(`${DRAFT_PREFIX}${kind}:${itemId}`, JSON.stringify(encrypted));
    }
    if (parsed && parsed.itemId === itemId) return parsed;
  } catch {
    return null;
  }
  return null;
}

export async function encryptLegacyRecoveryDrafts(key: CryptoKey): Promise<void> {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index)).filter(
      (item): item is string => Boolean(item?.startsWith(DRAFT_PREFIX)),
    );
    for (const storageKey of keys) {
      const raw = localStorage.getItem(storageKey);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        if ('ciphertext' in parsed && 'iv' in parsed) continue;
        const encrypted = await encryptLocalText(raw, key);
        localStorage.setItem(storageKey, JSON.stringify(encrypted));
      } catch {
        // Preserve an unreadable draft for manual recovery instead of deleting it.
      }
    }
  } catch {
    // Private browsing can disable localStorage; drafts then remain unavailable.
  }
}

export function clearRecoveryDraft(kind: 'entry' | 'doc', itemId: string): void {
  try {
    localStorage.removeItem(`${DRAFT_PREFIX}${kind}:${itemId}`);
  } catch {
    // Ignore
  }
}

export async function createValidatedJournal(
  input: Omit<Journal, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
): Promise<Journal> {
  const now = new Date().toISOString();
  const journal = JournalSchema.parse({
    ...input,
    id: input.id ?? generateId('jrn'),
    createdAt: now,
    updatedAt: now,
  });
  await db.journals.put(journal);
  return journal;
}

export async function createValidatedEntry(
  input: Partial<JournalEntry> & { journalId: string; title: string; contentHtml: string },
): Promise<JournalEntry> {
  const now = new Date().toISOString();
  const metrics = computeTextMetrics(input.contentHtml);
  const entry = JournalEntrySchema.parse({
    id: input.id ?? generateId('ent'),
    journalId: input.journalId,
    title: input.title,
    contentHtml: input.contentHtml,
    ...metrics,
    entryDate: input.entryDate ?? todayIsoDate(),
    category: input.category ?? 'Reflection',
    mood: input.mood ?? null,
    weather: input.weather ?? '',
    location: input.location ?? '',
    timeOfDay: input.timeOfDay ?? 'evening',
    vaulted: input.vaulted ?? false,
    tags: input.tags ?? [],
    templateId: input.templateId,
    pinned: input.pinned ?? false,
    favorite: input.favorite ?? false,
    archived: input.archived ?? false,
    milestone: input.milestone ?? false,
    visibility: input.visibility ?? 'private',
    unlistedSlug: input.unlistedSlug,
    linkedIds: input.linkedIds ?? [],
    attachments: input.attachments ?? [],
    isSample: input.isSample ?? false,
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  });
  await db.entries.put(entry);
  return entry;
}

export async function createValidatedDoc(
  input: Partial<LibraryDoc> & { title: string; contentHtml: string },
): Promise<LibraryDoc> {
  const now = new Date().toISOString();
  const metrics = computeTextMetrics(input.contentHtml);
  const doc = LibraryDocSchema.parse({
    id: input.id ?? generateId('doc'),
    collectionId: input.collectionId ?? null,
    parentDocId: input.parentDocId ?? null,
    title: input.title,
    kind: input.kind ?? 'note',
    contentHtml: input.contentHtml,
    contentText: metrics.contentText,
    tags: input.tags ?? [],
    properties: input.properties ?? {},
    pinned: input.pinned ?? false,
    favorite: input.favorite ?? false,
    archived: input.archived ?? false,
    visibility: input.visibility ?? 'private',
    unlistedSlug: input.unlistedSlug,
    linkedIds: input.linkedIds ?? [],
    attachments: input.attachments ?? [],
    sourceUrl: input.sourceUrl,
    isSample: input.isSample ?? false,
    createdAt: input.createdAt ?? now,
    updatedAt: now,
  });
  await db.docs.put(doc);
  return doc;
}

export async function createValidatedCollection(
  input: Partial<Collection> & { name: string },
): Promise<Collection> {
  const now = new Date().toISOString();
  const col = CollectionSchema.parse({
    id: input.id ?? generateId('col'),
    name: input.name,
    description: input.description ?? '',
    parentId: input.parentId ?? null,
    icon: input.icon ?? 'folder',
    accentColor: input.accentColor ?? '#BD8B6E',
    isSample: input.isSample ?? false,
    createdAt: now,
    updatedAt: now,
  });
  await db.collections.put(col);
  return col;
}

export async function createValidatedProject(
  input: Partial<Project> & { title: string },
): Promise<Project> {
  const now = new Date().toISOString();
  const project = ProjectSchema.parse({
    id: input.id ?? generateId('prj'),
    title: input.title,
    description: input.description ?? '',
    status: input.status ?? 'active',
    priority: input.priority ?? 'medium',
    goal: input.goal ?? '',
    deadline: input.deadline ?? null,
    accentColor: input.accentColor ?? '#BD8B6E',
    tags: input.tags ?? [],
    linkedIds: input.linkedIds ?? [],
    notesHtml: input.notesHtml ?? '',
    isSample: input.isSample ?? false,
    createdAt: now,
    updatedAt: now,
  });
  await db.projects.put(project);
  return project;
}

export async function createValidatedTask(
  input: Partial<StudioTask> & { title: string },
): Promise<StudioTask> {
  const now = new Date().toISOString();
  const task = StudioTaskSchema.parse({
    id: input.id ?? generateId('tsk'),
    projectId: input.projectId ?? null,
    title: input.title,
    notes: input.notes ?? '',
    status: input.status ?? 'todo',
    priority: input.priority ?? 'medium',
    dueDate: input.dueDate ?? null,
    isMilestone: input.isMilestone ?? false,
    tags: input.tags ?? [],
    completedAt: input.completedAt ?? null,
    isSample: input.isSample ?? false,
    createdAt: now,
    updatedAt: now,
  });
  await db.tasks.put(task);
  return task;
}

export async function createValidatedGoal(
  input: Partial<Goal> & { title: string },
): Promise<Goal> {
  const now = new Date().toISOString();
  const goal = GoalSchema.parse({
    id: input.id ?? generateId('gol'),
    title: input.title,
    horizon: input.horizon ?? 'quarter',
    description: input.description ?? '',
    progress: input.progress ?? 0,
    completed: input.completed ?? false,
    completedAt: input.completedAt ?? null,
    linkedProjectIds: input.linkedProjectIds ?? [],
    isSample: input.isSample ?? false,
    createdAt: now,
    updatedAt: now,
  });
  await db.goals.put(goal);
  return goal;
}

export async function addKnowledgeLink(
  sourceId: string,
  sourceType: 'entry' | 'doc' | 'project',
  targetId: string,
  targetType: 'entry' | 'doc' | 'project',
  label = 'connects to',
): Promise<LinkEdge> {
  if (sourceId === targetId) {
    throw new Error('Cannot link an item to itself.');
  }
  const existing = await db.links
    .where('sourceId')
    .equals(sourceId)
    .and((l) => l.targetId === targetId)
    .first();
  if (existing) return existing;

  const edge = LinkEdgeSchema.parse({
    id: generateId('lnk'),
    sourceId,
    sourceType,
    targetId,
    targetType,
    label,
    createdAt: new Date().toISOString(),
  });
  await db.links.put(edge);

  // Keep linkedIds arrays synchronized for fast lookups
  const syncArray = async (id: string, type: 'entry' | 'doc' | 'project', addId: string) => {
    const table = type === 'entry' ? db.entries : type === 'doc' ? db.docs : db.projects;
    const item = await table.get(id);
    if (item && !item.linkedIds.includes(addId)) {
      await patchRecord(table as unknown as Table<{ id: string; linkedIds: string[] }, string>, id, {
        linkedIds: [...item.linkedIds, addId],
      });
    }
  };
  await syncArray(sourceId, sourceType, targetId);
  await syncArray(targetId, targetType, sourceId);

  return edge;
}

export async function removeKnowledgeLink(edgeId: string): Promise<void> {
  const edge = await db.links.get(edgeId);
  if (!edge) return;
  await db.links.delete(edgeId);

  const pruneArray = async (id: string, type: 'entry' | 'doc' | 'project', removeId: string) => {
    const table = type === 'entry' ? db.entries : type === 'doc' ? db.docs : db.projects;
    const item = await table.get(id);
    if (item) {
      await patchRecord(table as unknown as Table<{ id: string; linkedIds: string[] }, string>, id, {
        linkedIds: item.linkedIds.filter((x) => x !== removeId),
      });
    }
  };
  await pruneArray(edge.sourceId, edge.sourceType, edge.targetId);
  await pruneArray(edge.targetId, edge.targetType, edge.sourceId);
}

export async function savePublicationRecord(record: PublicationRecord): Promise<void> {
  const validated = PublicationRecordSchema.parse(record);
  await db.publications.put(validated);
}
