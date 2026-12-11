import { beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import {
  addKnowledgeLink,
  createValidatedDoc,
  createValidatedEntry,
  createValidatedJournal,
  createValidatedProject,
  createValidatedTask,
  db,
  getOrCreateSettings,
  SovereigntyDB,
  updateSettings,
} from '../db/database';
import { clearSampleContent, seedSampleUniverseIfEmpty } from '../db/seed';
import {
  exportUniverseBundle,
  filterPublishableItems,
  generateStaticPublicationHtml,
  importUniverseBundle,
} from '../utils/exportImport';
import { searchUniverse } from '../utils/search';

describe('Sovereignty Data Layer, Search & Privacy Publishing', () => {
  beforeEach(async () => {
    await db.transaction(
      'rw',
      [
        db.journals,
        db.entries,
        db.collections,
        db.docs,
        db.projects,
        db.tasks,
        db.goals,
        db.links,
        db.publications,
        db.settings,
      ],
      async () => {
        await Promise.all([
          db.journals.clear(),
          db.entries.clear(),
          db.collections.clear(),
          db.docs.clear(),
          db.projects.clear(),
          db.tasks.clear(),
          db.goals.clear(),
          db.links.clear(),
          db.publications.clear(),
          db.settings.clear(),
        ]);
      },
    );
  });

  it('migrates legacy settings in place and keeps existing journals and entries', async () => {
    const name = `sovereignty-migration-${Date.now()}`;
    const legacy = new Dexie(name);
    legacy.version(1).stores({
      journals: 'id, name, pinned, favorite, archived, updatedAt',
      entries: 'id, journalId, entryDate, category, pinned, favorite, archived, milestone, visibility, updatedAt, *tags, *linkedIds',
      collections: 'id, name, parentId, updatedAt',
      docs: 'id, collectionId, parentDocId, kind, pinned, favorite, archived, visibility, updatedAt, *tags, *linkedIds',
      projects: 'id, status, priority, deadline, updatedAt, *tags, *linkedIds',
      tasks: 'id, projectId, status, priority, dueDate, isMilestone, updatedAt',
      goals: 'id, horizon, completed, updatedAt',
      links: 'id, sourceId, targetId, sourceType, targetType',
      publications: 'id, visibilityMode, slug, exportedAt',
      settings: 'id',
    });
    await legacy.open();
    await legacy.table('settings').put({ id: 'user-settings', theme: 'dark' });
    await legacy.table('journals').put({ id: 'journal-preserved', name: 'Winter pages' });
    await legacy.table('entries').put({ id: 'entry-preserved', journalId: 'journal-preserved', title: 'First snow' });
    legacy.close();

    const migrated = new SovereigntyDB(name);
    await migrated.open();
    expect((await migrated.settings.get('user-settings'))?.qualityTier).toBe('auto');
    expect((await migrated.journals.get('journal-preserved'))?.name).toBe('Winter pages');
    expect((await migrated.entries.get('entry-preserved'))?.title).toBe('First snow');
    await migrated.delete();
  });

  it('imports schema 1 backups and fills the new quality setting with automatic', async () => {
    const legacyBundle = await exportUniverseBundle();
    legacyBundle.schemaVersion = 1;
    if (legacyBundle.settings) {
      delete (legacyBundle.settings as Partial<typeof legacyBundle.settings>).qualityTier;
    }

    await importUniverseBundle(JSON.stringify(legacyBundle), 'replace');
    expect((await getOrCreateSettings()).qualityTier).toBe('auto');
  });

  it('creates, renames, and persists journals and entries locally', async () => {
    const journal = await createValidatedJournal({
      name: 'Winter Notebook',
      description: 'Quiet notes',
      coverStyle: 'obsidian-linen',
      icon: 'feather',
      accentColor: '#C8A263',
      pinned: false,
      favorite: false,
      archived: false,
      isSample: false,
    });

    await db.journals.update(journal.id, { name: 'Winter Observatory' });
    const reloadedJournal = await db.journals.get(journal.id);
    expect(reloadedJournal?.name).toBe('Winter Observatory');

    const entry = await createValidatedEntry({
      journalId: journal.id,
      title: 'First Light',
      contentHtml: '<p>Testing local persistence and word counting.</p>',
      tags: ['solstice', 'clarity'],
    });
    expect(entry.wordCount).toBe(6);

    await db.entries.update(entry.id, {
      title: 'First Light Revised',
      contentHtml: '<p>Updated body content.</p>',
    });
    const reloadedEntry = await db.entries.get(entry.id);
    expect(reloadedEntry?.title).toBe('First Light Revised');
  });

  it('creates bidirectional knowledge links across entries, docs, and projects', async () => {
    const j = await createValidatedJournal({
      name: 'Notes',
      description: '',
      coverStyle: 'obsidian-linen',
      icon: 'feather',
      accentColor: '#C8A263',
      pinned: false,
      favorite: false,
      archived: false,
      isSample: false,
    });
    const e = await createValidatedEntry({
      journalId: j.id,
      title: 'Memory Essay',
      contentHtml: '<p>Essay on architecture.</p>',
      tags: ['memory'],
    });
    const d = await createValidatedDoc({
      title: 'Vitruvius Note',
      contentHtml: '<p>Firmness, commodity, delight.</p>',
      tags: ['architecture'],
    });
    const p = await createValidatedProject({
      title: 'Study Renovation',
      status: 'active',
    });

    await addKnowledgeLink(e.id, 'entry', d.id, 'doc', 'references');
    await addKnowledgeLink(d.id, 'doc', p.id, 'project', 'guides');

    const storedEntry = await db.entries.get(e.id);
    const storedDoc = await db.docs.get(d.id);
    expect(storedEntry?.linkedIds).toContain(d.id);
    expect(storedDoc?.linkedIds).toContain(e.id);
    expect(storedDoc?.linkedIds).toContain(p.id);
  });

  it('searches across journals, entries, docs, projects, and tasks', async () => {
    const j = await createValidatedJournal({
      name: 'Botanical Fieldbook',
      description: 'Garden observations',
      coverStyle: 'botanical-folio',
      icon: 'feather',
      accentColor: '#7DA689',
      pinned: false,
      favorite: false,
      archived: false,
      isSample: false,
    });
    await createValidatedEntry({
      journalId: j.id,
      title: 'Cedar & Moss',
      contentHtml: '<p>Rain on ancient cedar timber.</p>',
      tags: ['forest'],
      entryDate: '2026-10-14',
    });
    const prj = await createValidatedProject({ title: 'Herbarium Index' });
    await createValidatedTask({ title: 'Press fern specimens', projectId: prj.id });

    const [journals, entries, docs, collections, projects, tasks] = await Promise.all([
      db.journals.toArray(),
      db.entries.toArray(),
      db.docs.toArray(),
      db.collections.toArray(),
      db.projects.toArray(),
      db.tasks.toArray(),
    ]);

    const res1 = searchUniverse('cedar', { journals, entries, docs, collections, projects, tasks });
    expect(res1.some((r) => r.title === 'Cedar & Moss')).toBe(true);

    const res2 = searchUniverse('fern', { journals, entries, docs, collections, projects, tasks });
    expect(res2.some((r) => r.type === 'task' && r.title === 'Press fern specimens')).toBe(true);
  });

  it('strictly excludes private content from public/unlisted static publications', async () => {
    const j = await createValidatedJournal({
      name: 'Mixed Journal',
      description: '',
      coverStyle: 'obsidian-linen',
      icon: 'feather',
      accentColor: '#C8A263',
      pinned: false,
      favorite: false,
      archived: false,
      isSample: false,
    });
    const privateEntry = await createValidatedEntry({
      journalId: j.id,
      title: 'Deeply Secret Diary Entry',
      contentHtml: '<p>PRIVATE_SECRET_TOKEN_XYZ</p>',
      visibility: 'private',
    });
    const publicEntry = await createValidatedEntry({
      journalId: j.id,
      title: 'Published Essay',
      contentHtml: '<p>Welcome to my essay.</p>',
      visibility: 'public',
    });
    const unlistedDoc = await createValidatedDoc({
      title: 'Draft Letter',
      contentHtml: '<p>Unlisted thoughts.</p>',
      visibility: 'unlisted',
    });

    // Even if privateEntry.id is mistakenly passed in selectedIds, filterPublishableItems must drop it!
    const selected = new Set([privateEntry.id, publicEntry.id, unlistedDoc.id]);
    const publicItems = filterPublishableItems([privateEntry, publicEntry], [unlistedDoc], selected, 'public');

    expect(publicItems.map((i) => i.id)).toEqual([publicEntry.id]);

    const html = generateStaticPublicationHtml({
      publicationTitle: 'Selected Works',
      publicationDescription: 'Public edition',
      authorName: 'Archivist',
      mode: 'public',
      slug: 'public-edition',
      items: publicItems,
    });

    expect(html).toContain('Published Essay');
    expect(html).not.toContain('PRIVATE_SECRET_TOKEN_XYZ');
    expect(html).not.toContain('Deeply Secret Diary Entry');
    expect(html).not.toContain('Draft Letter');
  });

  it('exports and restores full universe JSON bundles and removes sample content cleanly', async () => {
    const seeded = await seedSampleUniverseIfEmpty();
    expect(seeded).toBe(true);
    expect(await db.journals.count()).toBeGreaterThan(0);

    const userJournal = await createValidatedJournal({
      name: 'User Own Journal',
      description: 'Must survive clearing examples',
      coverStyle: 'obsidian-linen',
      icon: 'feather',
      accentColor: '#C8A263',
      pinned: false,
      favorite: false,
      archived: false,
      isSample: false,
    });

    await clearSampleContent();
    expect(await db.journals.count()).toBe(1);
    expect((await db.journals.get(userJournal.id))?.name).toBe('User Own Journal');

    const bundle = await exportUniverseBundle();
    const json = JSON.stringify(bundle);
    await db.journals.clear();
    expect(await db.journals.count()).toBe(0);

    await importUniverseBundle(json, 'replace');
    expect(await db.journals.count()).toBe(1);
    expect((await db.journals.get(userJournal.id))?.name).toBe('User Own Journal');
  });

  it('persists user settings including theme and reduced motion', async () => {
    await getOrCreateSettings();
    const updated = await updateSettings({ theme: 'light', reducedMotion: true, displayName: 'Elena' });
    expect(updated.theme).toBe('light');
    expect(updated.reducedMotion).toBe(true);
    expect(updated.displayName).toBe('Elena');
  });
});
