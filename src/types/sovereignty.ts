import { z } from 'zod';

export const VisibilitySchema = z.enum([
  'private',
  'public',
  'unlisted',
  'shared',
  'collaborative',
]);
export type VisibilityLevel = z.infer<typeof VisibilitySchema>;

export const JournalCoverStyleSchema = z.enum([
  'obsidian-linen',
  'parchment-gold',
  'botanical-folio',
  'midnight-atlas',
  'terracotta-seal',
  'slate-observatory',
]);
export type JournalCoverStyle = z.infer<typeof JournalCoverStyleSchema>;

export const AttachmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  mimeType: z.string(),
  size: z.number(),
  dataUrl: z.string(),
  createdAt: z.string(),
});
export type Attachment = z.infer<typeof AttachmentSchema>;

export const JournalSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  coverStyle: JournalCoverStyleSchema,
  icon: z.string(),
  accentColor: z.string(),
  pinned: z.boolean().default(false),
  favorite: z.boolean().default(false),
  archived: z.boolean().default(false),
  isSample: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Journal = z.infer<typeof JournalSchema>;

export const JournalEntrySchema = z.object({
  id: z.string(),
  journalId: z.string(),
  title: z.string(),
  contentHtml: z.string(),
  contentText: z.string(),
  excerpt: z.string(),
  entryDate: z.string(), // YYYY-MM-DD
  category: z.string().default('Reflection'),
  mood: z.enum(['calm', 'bright', 'grateful', 'tender', 'anxious', 'heavy', 'hopeful', 'mixed']).nullable().default(null),
  weather: z.string().default(''),
  location: z.string().default(''),
  timeOfDay: z.enum(['morning', 'afternoon', 'evening', 'midnight']).default('evening'),
  vaulted: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
  templateId: z.string().optional(),
  pinned: z.boolean().default(false),
  favorite: z.boolean().default(false),
  archived: z.boolean().default(false),
  milestone: z.boolean().default(false),
  visibility: VisibilitySchema.default('private'),
  unlistedSlug: z.string().optional(),
  linkedIds: z.array(z.string()).default([]),
  attachments: z.array(AttachmentSchema).default([]),
  wordCount: z.number().default(0),
  readingTimeMinutes: z.number().default(1),
  isSample: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type JournalEntry = z.infer<typeof JournalEntrySchema>;

export const CollectionSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string().default(''),
  parentId: z.string().nullable().default(null),
  icon: z.string().default('folder'),
  accentColor: z.string().default('#BD8B6E'),
  isSample: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Collection = z.infer<typeof CollectionSchema>;

export const LibraryDocKindSchema = z.enum([
  'note',
  'document',
  'idea',
  'reading',
  'research',
]);
export type LibraryDocKind = z.infer<typeof LibraryDocKindSchema>;

export const LibraryDocSchema = z.object({
  id: z.string(),
  collectionId: z.string().nullable().default(null),
  parentDocId: z.string().nullable().default(null),
  title: z.string(),
  kind: LibraryDocKindSchema.default('note'),
  contentHtml: z.string(),
  contentText: z.string(),
  tags: z.array(z.string()).default([]),
  properties: z.record(z.string(), z.string()).default({}),
  pinned: z.boolean().default(false),
  favorite: z.boolean().default(false),
  archived: z.boolean().default(false),
  visibility: VisibilitySchema.default('private'),
  unlistedSlug: z.string().optional(),
  linkedIds: z.array(z.string()).default([]),
  attachments: z.array(AttachmentSchema).default([]),
  sourceUrl: z.string().optional(),
  isSample: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type LibraryDoc = z.infer<typeof LibraryDocSchema>;

export const ProjectStatusSchema = z.enum([
  'envisioning',
  'active',
  'paused',
  'completed',
  'archived',
]);
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;

export const PrioritySchema = z.enum(['low', 'medium', 'high', 'critical']);
export type PriorityLevel = z.infer<typeof PrioritySchema>;

export const ProjectSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  description: z.string().default(''),
  status: ProjectStatusSchema.default('active'),
  priority: PrioritySchema.default('medium'),
  goal: z.string().default(''),
  deadline: z.string().nullable().default(null),
  accentColor: z.string().default('#BD8B6E'),
  tags: z.array(z.string()).default([]),
  linkedIds: z.array(z.string()).default([]),
  notesHtml: z.string().default(''),
  isSample: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Project = z.infer<typeof ProjectSchema>;

export const TaskStatusSchema = z.enum(['todo', 'in_progress', 'done']);
export type TaskStatus = z.infer<typeof TaskStatusSchema>;

export const StudioTaskSchema = z.object({
  id: z.string(),
  projectId: z.string().nullable().default(null),
  title: z.string().min(1),
  notes: z.string().default(''),
  status: TaskStatusSchema.default('todo'),
  priority: PrioritySchema.default('medium'),
  dueDate: z.string().nullable().default(null),
  isMilestone: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
  completedAt: z.string().nullable().default(null),
  isSample: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type StudioTask = z.infer<typeof StudioTaskSchema>;

export const GoalSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  horizon: z.enum(['quarter', 'year', 'longterm']).default('quarter'),
  description: z.string().default(''),
  progress: z.number().min(0).max(100).default(0),
  completed: z.boolean().default(false),
  completedAt: z.string().nullable().default(null),
  linkedProjectIds: z.array(z.string()).default([]),
  isSample: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Goal = z.infer<typeof GoalSchema>;

export const UserSettingsSchema = z.object({
  id: z.literal('user-settings'),
  displayName: z.string().default('Archivist'),
  universeTitle: z.string().default('My Personal Universe'),
  theme: z.enum(['dark', 'light']).default('dark'),
  accentPalette: z.enum(['bronze', 'sage', 'slate', 'terracotta', 'plum']).default('bronze'),
  fontSize: z.enum(['compact', 'comfortable', 'editorial']).default('comfortable'),
  paperStyle: z.enum(['ruled', 'ivory', 'night']).default('ruled'),
  reducedMotion: z.boolean().default(false),
  enable3D: z.boolean().default(true),
  qualityTier: z.enum(['auto', 'high', 'medium', 'low']).default('auto'),
  sidebarCollapsed: z.boolean().default(false),
  libraryView: z.enum(['grid', 'list']).default('grid'),
  homeWidgets: z
    .object({
      dailyReflection: z.boolean().default(true),
      quickCapture: z.boolean().default(true),
      recentEntries: z.boolean().default(true),
      favoriteJournals: z.boolean().default(true),
      activeProjects: z.boolean().default(false),
      upcomingTasks: z.boolean().default(false),
      onThisDay: z.boolean().default(true),
      recentDocs: z.boolean().default(false),
    })
    .default({}),
  onboardingCompleted: z.boolean().default(false),
  introSeen: z.boolean().default(false),
  lastBackupAt: z.string().nullable().default(null),
  recentSearches: z.array(z.string()).default([]),
  vault: z.object({
    version: z.literal(1),
    salt: z.string(),
    iterations: z.number().int().min(100_000),
    verifierIv: z.string(),
    verifier: z.string(),
  }).nullable().default(null),
});
export type UserSettings = z.infer<typeof UserSettingsSchema>;

export const VaultEnvelopeSchema = z.object({
  version: z.literal(1),
  iv: z.string(),
  ciphertext: z.string(),
});
export type VaultEnvelope = z.infer<typeof VaultEnvelopeSchema>;

export const LinkEdgeSchema = z.object({
  id: z.string(),
  sourceId: z.string(),
  sourceType: z.enum(['entry', 'doc', 'project']),
  targetId: z.string(),
  targetType: z.enum(['entry', 'doc', 'project']),
  label: z.string().default('references'),
  createdAt: z.string(),
});
export type LinkEdge = z.infer<typeof LinkEdgeSchema>;

export const PublicationRecordSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  visibilityMode: z.enum(['public', 'unlisted']),
  slug: z.string(),
  itemIds: z.array(z.string()),
  exportedAt: z.string(),
});
export type PublicationRecord = z.infer<typeof PublicationRecordSchema>;

export const ExportBundleSchema = z.object({
  // Version 1 bundles remain importable; defaults migrate their settings in memory.
  schemaVersion: z.number().int().min(1).max(5),
  exportedAt: z.string(),
  application: z.literal('Sovereignty'),
  journals: z.array(JournalSchema),
  entries: z.array(JournalEntrySchema),
  collections: z.array(CollectionSchema),
  docs: z.array(LibraryDocSchema),
  projects: z.array(ProjectSchema),
  tasks: z.array(StudioTaskSchema),
  goals: z.array(GoalSchema),
  links: z.array(LinkEdgeSchema).default([]),
  settings: UserSettingsSchema.optional(),
});
export type ExportBundle = z.infer<typeof ExportBundleSchema>;
