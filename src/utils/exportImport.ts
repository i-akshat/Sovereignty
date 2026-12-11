import { CURRENT_SCHEMA_VERSION, db, getOrCreateSettings } from '../db/database';
import {
  ExportBundleSchema,
  type ExportBundle,
  type JournalEntry,
  type LibraryDoc,
  type VisibilityLevel,
} from '../types/sovereignty';
import {
  bytesToBase64,
  createSalt,
  decryptBackupText,
  deriveVaultKey,
  encryptBackupText,
  VAULT_ITERATIONS,
} from '../security/vaultCrypto';

export async function exportUniverseBundle(): Promise<ExportBundle> {
  const [journals, entries, collections, docs, projects, tasks, goals, links, settings] =
    await Promise.all([
      db.journals.toArray(),
      db.entries.toArray(),
      db.collections.toArray(),
      db.docs.toArray(),
      db.projects.toArray(),
      db.tasks.toArray(),
      db.goals.toArray(),
      db.links.toArray(),
      getOrCreateSettings(),
    ]);

  const bundle: ExportBundle = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    application: 'Sovereignty',
    journals,
    entries,
    collections,
    docs,
    projects,
    tasks,
    goals,
    links,
    settings: { ...settings, vault: null },
  };

  return ExportBundleSchema.parse(bundle);
}

export async function importUniverseBundle(
  rawJson: string,
  mode: 'merge' | 'replace' = 'merge',
): Promise<{ counts: Record<string, number> }> {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch {
    throw new Error('Selected file is not valid JSON.');
  }

  const result = ExportBundleSchema.safeParse(parsedJson);
  if (!result.success) {
    throw new Error(
      `Invalid Sovereignty backup format: ${result.error.issues[0]?.message ?? 'schema mismatch'}`,
    );
  }

  const data = result.data;
  const currentSettings = await getOrCreateSettings();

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
      db.settings,
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.journals.clear(),
          db.entries.clear(),
          db.collections.clear(),
          db.docs.clear(),
          db.projects.clear(),
          db.tasks.clear(),
          db.goals.clear(),
          db.links.clear(),
        ]);
      }

      if (data.journals.length) await db.journals.bulkPut(data.journals);
      if (data.entries.length) await db.entries.bulkPut(data.entries);
      if (data.collections.length) await db.collections.bulkPut(data.collections);
      if (data.docs.length) await db.docs.bulkPut(data.docs);
      if (data.projects.length) await db.projects.bulkPut(data.projects);
      if (data.tasks.length) await db.tasks.bulkPut(data.tasks);
      if (data.goals.length) await db.goals.bulkPut(data.goals);
      if (data.links.length) await db.links.bulkPut(data.links);
      if (data.settings && mode === 'replace') {
        await db.settings.put({ ...data.settings, vault: currentSettings.vault });
      }
    },
  );

  return {
    counts: {
      journals: data.journals.length,
      entries: data.entries.length,
      collections: data.collections.length,
      docs: data.docs.length,
      projects: data.projects.length,
      tasks: data.tasks.length,
      goals: data.goals.length,
    },
  };
}

export interface EncryptedBackupFile {
  format: 'sovereignty-encrypted-backup';
  schemaVersion: 1;
  application: 'Sovereignty';
  kdf: 'PBKDF2-SHA-256';
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
}

export async function createEncryptedBackupFile(bundle: ExportBundle, passphrase: string): Promise<EncryptedBackupFile> {
  if (passphrase.length < 12) throw new Error('The backup passphrase needs at least 12 characters.');
  const salt = createSalt();
  const key = await deriveVaultKey(passphrase, salt, VAULT_ITERATIONS);
  const envelope = await encryptBackupText(JSON.stringify(bundle), key);
  return {
    format: 'sovereignty-encrypted-backup',
    schemaVersion: 1,
    application: 'Sovereignty',
    kdf: 'PBKDF2-SHA-256',
    iterations: VAULT_ITERATIONS,
    salt: bytesToBase64(salt),
    iv: envelope.iv,
    ciphertext: envelope.ciphertext,
  };
}

export async function restoreEncryptedBackupFile(
  rawJson: string,
  passphrase: string,
  mode: 'merge' | 'replace' = 'merge',
): Promise<{ counts: Record<string, number> }> {
  let encrypted: unknown;
  try { encrypted = JSON.parse(rawJson); } catch { throw new Error('Selected file is not valid JSON.'); }
  if (!encrypted || typeof encrypted !== 'object') throw new Error('This is not a Sovereignty encrypted backup.');
  const backup = encrypted as Partial<EncryptedBackupFile>;
  if (backup.format !== 'sovereignty-encrypted-backup' || backup.application !== 'Sovereignty' || backup.kdf !== 'PBKDF2-SHA-256' || !backup.salt || !backup.iv || !backup.ciphertext || !backup.iterations) {
    throw new Error('This is not a supported encrypted Sovereignty backup.');
  }
  const key = await deriveVaultKey(passphrase, base64ToBytes(backup.salt), backup.iterations);
  let plaintext: string;
  try {
    plaintext = await decryptBackupText({ version: 1, iv: backup.iv, ciphertext: backup.ciphertext }, key);
  } catch {
    throw new Error('That backup passphrase did not open this file.');
  }
  return importUniverseBundle(plaintext, mode);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export interface PublishableItem {
  id: string;
  kind: 'entry' | 'doc';
  title: string;
  date: string;
  tags: string[];
  visibility: VisibilityLevel;
  contentHtml: string;
  excerpt: string;
}

/**
 * Strictly filters items for static publication.
 * Private, shared, and collaborative records are NEVER included automatically.
 * Only items explicitly marked 'public' or 'unlisted' AND selected by the user are emitted.
 */
export function filterPublishableItems(
  entries: JournalEntry[],
  docs: LibraryDoc[],
  selectedIds: Set<string>,
  targetMode: 'public' | 'unlisted',
): PublishableItem[] {
  const allowedVisibility: VisibilityLevel = targetMode;
  const items: PublishableItem[] = [];

  for (const entry of entries) {
    if (
      !entry.vaulted &&
      entry.visibility === allowedVisibility &&
      selectedIds.has(entry.id) &&
      !entry.archived
    ) {
      items.push({
        id: entry.id,
        kind: 'entry',
        title: entry.title,
        date: entry.entryDate,
        tags: entry.tags,
        visibility: entry.visibility,
        contentHtml: entry.contentHtml,
        excerpt: entry.excerpt,
      });
    }
  }

  for (const doc of docs) {
    if (doc.visibility === allowedVisibility && selectedIds.has(doc.id) && !doc.archived) {
      items.push({
        id: doc.id,
        kind: 'doc',
        title: doc.title,
        date: doc.updatedAt.slice(0, 10),
        tags: doc.tags,
        visibility: doc.visibility,
        contentHtml: doc.contentHtml,
        excerpt: doc.contentText.slice(0, 180),
      });
    }
  }

  return items.sort((a, b) => b.date.localeCompare(a.date));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateStaticPublicationHtml(options: {
  publicationTitle: string;
  publicationDescription: string;
  authorName: string;
  mode: 'public' | 'unlisted';
  slug: string;
  items: PublishableItem[];
}): string {
  const { publicationTitle, publicationDescription, authorName, mode, slug, items } = options;
  const notice =
    mode === 'unlisted'
      ? `<p class="notice">Unlisted static edition (${escapeHtml(slug)}). Note: An unlisted URL relies on obscurity and is not password-protected or server-enforced access control.</p>`
      : `<p class="notice">Public static edition published by ${escapeHtml(authorName)}.</p>`;

  const articles = items
    .map(
      (item) => `
      <article class="piece">
        <div class="meta">
          <span>${item.kind === 'entry' ? 'Journal Entry' : 'Library Note'}</span>
          <span>·</span>
          <time>${escapeHtml(item.date)}</time>
          ${item.tags.length ? `<span>· ${item.tags.map((t) => `#${escapeHtml(t)}`).join(' ')}</span>` : ''}
        </div>
        <h2>${escapeHtml(item.title)}</h2>
        <div class="prose">${item.contentHtml}</div>
      </article>`,
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(publicationTitle)} — ${escapeHtml(authorName)}</title>
  <style>
    :root { color-scheme: light dark; }
    body {
      margin: 0;
      padding: 3rem 1.25rem 5rem;
      background: #111114;
      color: #F2ECE1;
      font-family: Georgia, 'Times New Roman', serif;
      line-height: 1.75;
    }
    main { max-width: 700px; margin: 0 auto; }
    header { border-bottom: 1px solid rgba(242,236,225,0.12); padding-bottom: 2rem; margin-bottom: 3rem; }
    h1 { font-weight: 500; font-size: 2.3rem; margin: 0 0 0.5rem; letter-spacing: -0.02em; }
    .desc { color: #B4AB9C; font-family: system-ui, sans-serif; font-size: 0.98rem; margin: 0; }
    .notice { font-family: system-ui, sans-serif; font-size: 0.8rem; color: #bd8b6e; margin-top: 1rem; }
    .piece { padding: 2rem 0; border-bottom: 1px solid rgba(242,236,225,0.08); }
    .meta { font-family: system-ui, sans-serif; font-size: 0.78rem; color: #8A8275; text-transform: uppercase; letter-spacing: 0.08em; display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .piece h2 { font-size: 1.65rem; font-weight: 500; margin: 0.5rem 0 1.25rem; }
    .prose blockquote { border-left: 2px solid #bd8b6e; padding-left: 1rem; color: #b8beb4; font-style: italic; margin: 1.25rem 0; }
    .prose pre { background: #0B0B0E; padding: 1rem; border-radius: 8px; overflow-x: auto; font-size: 0.85rem; }
    footer { margin-top: 3.5rem; font-family: system-ui, sans-serif; font-size: 0.8rem; color: #7D766B; }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>${escapeHtml(publicationTitle)}</h1>
      <p class="desc">${escapeHtml(publicationDescription)}</p>
      ${notice}
    </header>
    ${articles || '<p>No items selected.</p>'}
    <footer>
      Published locally from Sovereignty · Only explicitly selected ${escapeHtml(mode)} pieces were included.
    </footer>
  </main>
</body>
</html>`;
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
