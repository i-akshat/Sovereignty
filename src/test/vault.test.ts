import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { db, createValidatedEntry, createValidatedJournal } from '../db/database';
import { createLocalVault, lockLocalVault, unlockLocalVault } from '../security/vault';
import { setActiveVaultKey, setVaultRequired } from '../security/vaultCrypto';
import { exportUniverseBundle, createEncryptedBackupFile, restoreEncryptedBackupFile } from '../utils/exportImport';

describe('local journal vault', () => {
  beforeEach(async () => {
    setActiveVaultKey(null);
    setVaultRequired(false);
    await db.delete();
    await db.open();
  });

  afterEach(() => {
    lockLocalVault();
  });

  it('atomically migrates existing page text to ciphertext and gates data after locking', async () => {
    const journal = await createValidatedJournal({
      name: 'Private field notes', description: 'A personal place', coverStyle: 'obsidian-linen',
      icon: 'feather', accentColor: '#BD8B6E', pinned: false, favorite: false, archived: false, isSample: false,
    });
    const entry = await createValidatedEntry({
      journalId: journal.id, title: 'A confidential title',
      contentHtml: '<p>Words that should not remain readable on disk.</p>',
    });

    await createLocalVault('An intentionally long test phrase');

    const rawEntry = await readStoredEntry(entry.id);
    expect(rawEntry.title).toBeUndefined();
    expect(rawEntry.contentHtml).toBeUndefined();
    expect(rawEntry.__vaultCipher).toMatchObject({ version: 1 });
    expect(JSON.stringify(rawEntry)).not.toContain('Words that should not remain readable on disk.');
    expect((await db.entries.get(entry.id))?.contentHtml).toContain('Words that should not remain readable');
    expect((await db.entries.filter((item) => item.title.includes('confidential')).toArray()).map((item) => item.id)).toContain(entry.id);

    lockLocalVault();
    await expect(db.entries.toArray()).rejects.toThrow(/journal is locked/i);
    await expect(db.entries.put({ ...entry, title: 'This must stay locked' })).rejects.toThrow(/journal is locked/i);
    expect(await unlockLocalVault('a wrong phrase that fails')).toBe(false);
    expect(await unlockLocalVault('An intentionally long test phrase')).toBe(true);
    expect((await db.entries.get(entry.id))?.title).toBe('A confidential title');
  });

  it('persists no passphrase-derived key and retains the local verifier after closing/reopening IndexedDB', async () => {
    await createLocalVault('Another long private phrase');
    lockLocalVault();
    await db.close();
    await db.open();
    expect(await unlockLocalVault('Another long private phrase')).toBe(true);
    const settings = await db.settings.get('user-settings');
    expect(settings?.vault?.salt).toBeTruthy();
    expect(JSON.stringify(settings)).not.toContain('Another long private phrase');
  });

  it('creates a sealed backup that rejects a wrong passphrase and restores with the right one', async () => {
    const journal = await createValidatedJournal({
      name: 'Backup journal', description: '', coverStyle: 'obsidian-linen', icon: 'feather',
      accentColor: '#BD8B6E', pinned: false, favorite: false, archived: false, isSample: false,
    });
    const entry = await createValidatedEntry({
      journalId: journal.id, title: 'Encrypted export title', contentHtml: '<p>Encrypted export words.</p>',
    });
    await createLocalVault('Local vault phrase for backup');
    const encrypted = await createEncryptedBackupFile(await exportUniverseBundle(), 'Separate backup phrase');
    const serialized = JSON.stringify(encrypted);
    expect(serialized).not.toContain('Encrypted export title');
    expect(serialized).not.toContain('Encrypted export words.');
    await expect(restoreEncryptedBackupFile(serialized, 'Wrong separate phrase')).rejects.toThrow(/did not open/i);
    await db.entries.clear();
    await restoreEncryptedBackupFile(serialized, 'Separate backup phrase');
    expect((await db.entries.get(entry.id))?.contentHtml).toContain('Encrypted export words.');
  });
});

async function readStoredEntry(id: string): Promise<Record<string, unknown>> {
  const request = indexedDB.open(db.name);
  const rawDatabase = await new Promise<IDBDatabase>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    const read = rawDatabase.transaction('entries', 'readonly').objectStore('entries').get(id);
    return await new Promise<Record<string, unknown>>((resolve, reject) => {
      read.onsuccess = () => resolve(read.result as Record<string, unknown>);
      read.onerror = () => reject(read.error);
    });
  } finally {
    rawDatabase.close();
  }
}
