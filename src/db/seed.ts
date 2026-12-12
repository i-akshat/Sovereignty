import { computeTextMetrics, db } from './database';
import type {
  Collection,
  Goal,
  Journal,
  JournalEntry,
  LibraryDoc,
  LinkEdge,
  Project,
  StudioTask,
} from '../types/sovereignty';

function formatDateWithYearOffset(yearsAgo: number, daysAgo = 0): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - yearsAgo);
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function seedSampleUniverseIfEmpty(): Promise<boolean> {
  const journalCount = await db.journals.count();
  const entryCount = await db.entries.count();
  const docCount = await db.docs.count();
  if (journalCount > 0 || entryCount > 0 || docCount > 0) {
    return false;
  }

  const now = new Date().toISOString();
  const today = formatDateWithYearOffset(0, 0);
  const yesterday = formatDateWithYearOffset(0, 1);
  const lastWeek = formatDateWithYearOffset(0, 6);
  const oneYearAgoToday = formatDateWithYearOffset(1, 0);
  const twoYearsAgoToday = formatDateWithYearOffset(2, 0);

  const journals: Journal[] = [
    {
      id: 'sample_jrn_observatory',
      name: 'Quiet Observatory',
      description: 'Daily inner weather, philosophical fragments, and late-night clarity.',
      coverStyle: 'obsidian-linen',
      icon: 'compass',
      accentColor: '#BD8B6E',
      pinned: true,
      favorite: true,
      archived: false,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_jrn_field',
      name: 'Field & Transit',
      description: 'Sensory dispatches from walks, museums, train rides, and architecture.',
      coverStyle: 'botanical-folio',
      icon: 'feather',
      accentColor: '#91A582',
      pinned: false,
      favorite: true,
      archived: false,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_jrn_craft',
      name: 'Atelier Logbook',
      description: 'Design notes, structural experiments, and creative breakthroughs.',
      coverStyle: 'parchment-gold',
      icon: 'book-open',
      accentColor: '#84A1B1',
      pinned: false,
      favorite: false,
      archived: false,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const rawEntries: Array<Omit<JournalEntry, 'contentText' | 'excerpt' | 'wordCount' | 'readingTimeMinutes'>> = [
    {
      id: 'sample_ent_1',
      journalId: 'sample_jrn_observatory',
      title: 'On Designing a Quiet Room for Thought',
      contentHtml: `<h2>Example Entry — Architecture of Attention</h2><p>Most digital tools treat silence as an error state to be filled with badges and urgency. A personal archive should work in the opposite direction: it ought to behave like a well-lit study at dusk, where every object on the desk earns its place.</p><blockquote><p>To keep a private world coherent over years, structure must serve memory rather than interrupt it.</p></blockquote><p>Notice how this entry connects to the <strong>Memory Palace Architecture</strong> note in the Library and the <strong>Personal Archive System</strong> project in the Studio.</p>`,
      entryDate: today,
      category: 'Reflection',
      weather: 'Quiet Dusk',
      location: 'Study Desk',
      timeOfDay: 'evening',
      tags: ['architecture', 'attention', 'example'],
      templateId: 'personal-reflections',
      pinned: true,
      favorite: true,
      archived: false,
      milestone: true,
      mood: 'hopeful',
      vaulted: false,
      visibility: 'public',
      linkedIds: ['sample_doc_1', 'sample_prj_1'],
      attachments: [],
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_ent_2',
      journalId: 'sample_jrn_field',
      title: 'Morning Rain Along the Stone Arcade',
      contentHtml: `<p>Example Field Note — Walked twenty minutes before the streets filled. Rain darkened the limestone columns along the north arcade, turning the wet pavement into a muted mirror of warm streetlamps.</p><ul><li><p>Notice the pacing of quiet mornings before opening any screen.</p></li><li><p>Sketch the proportion of tall arches and recessed shadow.</p></li></ul>`,
      entryDate: yesterday,
      category: 'Field Notes',
      weather: 'Morning Rain',
      location: 'North Arcade',
      timeOfDay: 'morning',
      tags: ['walk', 'light', 'example'],
      templateId: 'travel-journal',
      pinned: false,
      favorite: false,
      archived: false,
      milestone: false,
      mood: 'calm',
      vaulted: false,
      visibility: 'private',
      linkedIds: ['sample_doc_2'],
      attachments: [],
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_ent_3',
      journalId: 'sample_jrn_craft',
      title: 'Notes on Slow Typography & Long-Form Reading',
      contentHtml: `<p>Example Studio Log — Reading on glass becomes humane when measure stays between 60 and 68 characters, contrast is softened from harsh pure white to warm ivory, and headings carry classical proportion.</p><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Test editorial serif scale across mobile and desktop</p></li><li data-type="taskItem" data-checked="false"><p>Draft reading list on Swiss &amp; Renaissance book grids</p></li></ul>`,
      entryDate: lastWeek,
      category: 'Craft',
      weather: 'Overcast',
      location: 'Reading Table',
      timeOfDay: 'afternoon',
      tags: ['typography', 'design', 'example'],
      templateId: 'project-journal',
      pinned: false,
      favorite: true,
      archived: false,
      milestone: false,
      mood: 'bright',
      vaulted: false,
      visibility: 'private',
      linkedIds: ['sample_doc_2', 'sample_prj_1'],
      attachments: [],
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_ent_4',
      journalId: 'sample_jrn_observatory',
      title: 'First Meridian: One Year Ago Today',
      contentHtml: `<p>Example Memory — Looking back a year from today: the decision to keep a single, enduring ledger of ideas instead of scattering fragments across ephemeral apps.</p><blockquote><p>What survives across years is rarely the fastest tool; it is the one you trust enough to be honest inside.</p></blockquote>`,
      entryDate: oneYearAgoToday,
      category: 'Milestone',
      weather: 'Clear Night',
      location: 'Observatory Balcony',
      timeOfDay: 'midnight',
      tags: ['on-this-day', 'memory', 'example'],
      pinned: false,
      favorite: true,
      archived: false,
      milestone: true,
      mood: 'grateful',
      vaulted: false,
      visibility: 'private',
      linkedIds: ['sample_doc_1'],
      attachments: [],
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_ent_5',
      journalId: 'sample_jrn_field',
      title: 'Winter Solstice Notebook Sketch (Two Years Ago)',
      contentHtml: `<p>Example Archive Memory — Two years ago today, bought a linen-bound notebook with cream paper and began indexing every book passage beside personal questions.</p>`,
      entryDate: twoYearsAgoToday,
      category: 'Memory',
      weather: 'Crisp Winter',
      location: 'Bookshop Corner',
      timeOfDay: 'evening',
      tags: ['notebooks', 'archive', 'example'],
      pinned: false,
      favorite: false,
      archived: true,
      milestone: false,
      mood: 'tender',
      vaulted: false,
      visibility: 'private',
      linkedIds: [],
      attachments: [],
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const entries: JournalEntry[] = rawEntries.map((e) => ({
    ...e,
    ...computeTextMetrics(e.contentHtml),
  }));

  const collections: Collection[] = [
    {
      id: 'sample_col_principles',
      name: 'First Principles & Craft',
      description: 'Enduring ideas on writing, architecture, and personal knowledge.',
      parentId: null,
      icon: 'landmark',
      accentColor: '#BD8B6E',
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_col_reading',
      name: 'Reading Room',
      description: 'Books, essays, and annotated references.',
      parentId: null,
      icon: 'book',
      accentColor: '#84A1B1',
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_col_typography',
      name: 'Typography & Grids',
      description: 'Sub-collection under Reading Room for visual craft.',
      parentId: 'sample_col_reading',
      icon: 'layers',
      accentColor: '#91A582',
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const rawDocs: Array<Omit<LibraryDoc, 'contentText'>> = [
    {
      id: 'sample_doc_1',
      collectionId: 'sample_col_principles',
      parentDocId: null,
      title: 'Memory Palace Architecture',
      kind: 'research',
      contentHtml: `<h2>Example Note — Spatial Memory</h2><p>Classical memory systems relied on architecture: rooms, alcoves, and landmarks arranged in an order the mind could walk through effortlessly. When digital knowledge is arranged with clear rooms—Journal, Library, Atlas, Archive, Studio—recall becomes spatial rather than purely keyword-based.</p><h3>Core Tenets</h3><ul><li><p>Separate ephemeral capture from permanent synthesis.</p></li><li><p>Link entries to enduring notes instead of duplicating text.</p></li></ul>`,
      tags: ['memory', 'architecture', 'example'],
      properties: { Status: 'Evergreen', Domain: 'Knowledge Design' },
      pinned: true,
      favorite: true,
      archived: false,
      visibility: 'public',
      linkedIds: ['sample_ent_1', 'sample_ent_4', 'sample_doc_3'],
      attachments: [],
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_doc_2',
      collectionId: 'sample_col_typography',
      parentDocId: null,
      title: 'The Elements of Typographic Style — Reading Notes',
      kind: 'reading',
      contentHtml: `<p>Example Reading Note — Robert Bringhurst reminds us that typography exists to honor content. Like a crystal goblet, layout should reveal the voice of the prose without drawing attention to tricks.</p><blockquote><p>Typography is the craft of endowing human language with a durable visual form.</p></blockquote>`,
      tags: ['typography', 'reading', 'example'],
      properties: { Author: 'Robert Bringhurst', Progress: 'Completed' },
      pinned: false,
      favorite: true,
      archived: false,
      visibility: 'private',
      linkedIds: ['sample_ent_2', 'sample_ent_3'],
      attachments: [],
      sourceUrl: '',
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_doc_3',
      collectionId: 'sample_col_principles',
      parentDocId: 'sample_doc_1',
      title: 'Local-First Sovereignty Manifesto (Seed Idea)',
      kind: 'idea',
      contentHtml: `<p>Example Idea — Your private thoughts should reside in open, exportable formats on hardware you control. Cloud convenience should never be a precondition for thinking clearly.</p>`,
      tags: ['privacy', 'local-first', 'example'],
      properties: { Horizon: 'Evergreen' },
      pinned: false,
      favorite: false,
      archived: false,
      visibility: 'public',
      linkedIds: ['sample_doc_1', 'sample_prj_1'],
      attachments: [],
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const docs: LibraryDoc[] = rawDocs.map((d) => ({
    ...d,
    contentText: computeTextMetrics(d.contentHtml).contentText,
  }));

  const projects: Project[] = [
    {
      id: 'sample_prj_1',
      title: 'Personal Archive & Commonplace System',
      description: 'Example Project — Establish a weekly rhythm for reviewing journal entries, tagging enduring insights, and exporting monthly backups.',
      status: 'active',
      priority: 'high',
      goal: 'Create a sustainable 20-minute Sunday review ritual.',
      deadline: formatDateWithYearOffset(0, -21),
      accentColor: '#BD8B6E',
      tags: ['ritual', 'archive', 'example'],
      linkedIds: ['sample_ent_1', 'sample_ent_3', 'sample_doc_3'],
      notesHtml: `<p>Example project workspace notes: focus on simplicity so the habit lasts all year.</p>`,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_prj_2',
      title: 'Autumn Reading Canon',
      description: 'Example Project — Curate six foundational books across architecture, history, and craft.',
      status: 'envisioning',
      priority: 'medium',
      goal: 'Complete annotated reading notes for each volume.',
      deadline: formatDateWithYearOffset(0, -45),
      accentColor: '#91A582',
      tags: ['reading', 'example'],
      linkedIds: [],
      notesHtml: '',
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const tasks: StudioTask[] = [
    {
      id: 'sample_tsk_1',
      projectId: 'sample_prj_1',
      title: 'Export first local JSON universe backup',
      notes: 'Verify restore integrity from Settings > Backup & Export.',
      status: 'todo',
      priority: 'high',
      dueDate: formatDateWithYearOffset(0, -2),
      isMilestone: true,
      tags: ['backup', 'example'],
      completedAt: null,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_tsk_2',
      projectId: 'sample_prj_1',
      title: 'Write one genuine entry in Quiet Observatory',
      notes: 'Replace or archive sample entries whenever ready.',
      status: 'in_progress',
      priority: 'medium',
      dueDate: today,
      isMilestone: false,
      tags: ['writing', 'example'],
      completedAt: null,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_tsk_3',
      projectId: 'sample_prj_2',
      title: 'Organize Reading Room sub-collections',
      notes: '',
      status: 'done',
      priority: 'low',
      dueDate: yesterday,
      isMilestone: false,
      tags: ['library', 'example'],
      completedAt: now,
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const goals: Goal[] = [
    {
      id: 'sample_gol_1',
      title: 'Cultivate an unhurried daily writing practice',
      horizon: 'quarter',
      description: 'Example Goal — Ten honest minutes of reflection most days without chasing streaks.',
      progress: 45,
      completed: false,
      completedAt: null,
      linkedProjectIds: ['sample_prj_1'],
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sample_gol_2',
      title: 'Build a connected Library of 25 evergreen notes',
      horizon: 'year',
      description: 'Example Goal — Distill books and experiences into linked personal principles.',
      progress: 20,
      completed: false,
      completedAt: null,
      linkedProjectIds: ['sample_prj_2'],
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const links: LinkEdge[] = [
    {
      id: 'sample_lnk_1',
      sourceId: 'sample_ent_1',
      sourceType: 'entry',
      targetId: 'sample_doc_1',
      targetType: 'doc',
      label: 'explores',
      createdAt: now,
    },
    {
      id: 'sample_lnk_2',
      sourceId: 'sample_ent_1',
      sourceType: 'entry',
      targetId: 'sample_prj_1',
      targetType: 'project',
      label: 'shapes',
      createdAt: now,
    },
    {
      id: 'sample_lnk_3',
      sourceId: 'sample_ent_3',
      sourceType: 'entry',
      targetId: 'sample_doc_2',
      targetType: 'doc',
      label: 'references',
      createdAt: now,
    },
    {
      id: 'sample_lnk_4',
      sourceId: 'sample_doc_1',
      sourceType: 'doc',
      targetId: 'sample_doc_3',
      targetType: 'doc',
      label: 'inspires',
      createdAt: now,
    },
    {
      id: 'sample_lnk_5',
      sourceId: 'sample_doc_3',
      sourceType: 'doc',
      targetId: 'sample_prj_1',
      targetType: 'project',
      label: 'guides',
      createdAt: now,
    },
  ];

  await db.transaction(
    'rw',
    [db.journals, db.entries, db.collections, db.docs, db.projects, db.tasks, db.goals, db.links],
    async () => {
      await db.journals.bulkPut(journals);
      await db.entries.bulkPut(entries);
      await db.collections.bulkPut(collections);
      await db.docs.bulkPut(docs);
      await db.projects.bulkPut(projects);
      await db.tasks.bulkPut(tasks);
      await db.goals.bulkPut(goals);
      await db.links.bulkPut(links);
    },
  );

  return true;
}

export async function clearSampleContent(): Promise<number> {
  let removed = 0;
  await db.transaction(
    'rw',
    [db.journals, db.entries, db.collections, db.docs, db.projects, db.tasks, db.goals, db.links],
    async () => {
      const sampleJournalIds = (await db.journals.filter((j) => j.isSample).toArray()).map((j) => j.id);
      const sampleEntryIds = (await db.entries.filter((e) => e.isSample).toArray()).map((e) => e.id);
      const sampleColIds = (await db.collections.filter((c) => c.isSample).toArray()).map((c) => c.id);
      const sampleDocIds = (await db.docs.filter((d) => d.isSample).toArray()).map((d) => d.id);
      const samplePrjIds = (await db.projects.filter((p) => p.isSample).toArray()).map((p) => p.id);
      const sampleTaskIds = (await db.tasks.filter((t) => t.isSample).toArray()).map((t) => t.id);
      const sampleGoalIds = (await db.goals.filter((g) => g.isSample).toArray()).map((g) => g.id);

      const allRemovedIds = new Set([
        ...sampleEntryIds,
        ...sampleDocIds,
        ...samplePrjIds,
      ]);

      await db.journals.bulkDelete(sampleJournalIds);
      await db.entries.bulkDelete(sampleEntryIds);
      await db.collections.bulkDelete(sampleColIds);
      await db.docs.bulkDelete(sampleDocIds);
      await db.projects.bulkDelete(samplePrjIds);
      await db.tasks.bulkDelete(sampleTaskIds);
      await db.goals.bulkDelete(sampleGoalIds);

      const badLinkIds = (
        await db.links
          .filter((l) => allRemovedIds.has(l.sourceId) || allRemovedIds.has(l.targetId))
          .toArray()
      ).map((l) => l.id);
      await db.links.bulkDelete(badLinkIds);

      removed =
        sampleJournalIds.length +
        sampleEntryIds.length +
        sampleColIds.length +
        sampleDocIds.length +
        samplePrjIds.length +
        sampleTaskIds.length +
        sampleGoalIds.length;
    },
  );
  return removed;
}
