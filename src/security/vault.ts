import { db, DEFAULT_SETTINGS, encryptLegacyRecoveryDrafts } from '../db/database';
import type { VaultStageRecord } from '../db/database';
import type { UserSettings } from '../types/sovereignty';
import {
  createSalt,
  deriveVaultKey,
  encryptVerifier,
  makeEncryptedRecord,
  setActiveVaultKey,
  setVaultRequired,
  setVaultMigrationBypass,
  VAULT_ITERATIONS,
  verifyVaultKey,
} from './vaultCrypto';

const VAULT_TABLES = ['journals', 'entries', 'collections', 'docs', 'projects', 'tasks', 'goals', 'links', 'publications', 'settings'] as const;
type VaultTableName = (typeof VAULT_TABLES)[number];

function tableFor(name: VaultTableName) {
  return db.table(name) as typeof db.journals;
}

export async function readVaultConfiguration(): Promise<UserSettings['vault']> {
  await db.open();
  const settings = await db.settings.get('user-settings');
  const configuration = settings?.vault ?? null;
  setVaultRequired(Boolean(configuration));
  return configuration;
}

export async function createLocalVault(passphrase: string, onProgress?: (completed: number, total: number) => void): Promise<void> {
  if (passphrase.length < 12) throw new Error('Choose a passphrase with at least 12 characters.');
  await db.open();
  const existing = await db.settings.get('user-settings');
  if (existing?.vault) throw new Error('This journal already has a local key. Unlock it to continue.');
  setVaultRequired(false);

  const salt = createSalt();
  const key = await deriveVaultKey(passphrase, salt, VAULT_ITERATIONS);
  const verifier = await encryptVerifier(key);
  const vault: NonNullable<UserSettings['vault']> = {
    version: 1,
    salt: bytesToBase64(salt),
    iterations: VAULT_ITERATIONS,
    ...verifier,
  };
  const currentSettings = existing ?? DEFAULT_SETTINGS;
  const tables = VAULT_TABLES.map((name) => tableFor(name));

  // Stage ciphertext separately. If the tab closes or storage fills during conversion,
  // the original records remain untouched and the staging table can be safely discarded.
  await db.vaultStage.clear();
  setVaultMigrationBypass(true);
  try {
    for (let tableIndex = 0; tableIndex < VAULT_TABLES.length; tableIndex++) {
      const name = VAULT_TABLES[tableIndex];
      const table = tableFor(name);
      const total = await table.count();
      for (let offset = 0; offset < total; offset += 100) {
        const batch = await table.toCollection().offset(offset).limit(100).toArray();
        const staged: VaultStageRecord[] = [];
        for (const record of batch) {
          const source = name === 'settings' ? { ...record, vault: null } : record;
          const encrypted = await makeEncryptedRecord(name, source, key);
          const encryptedRecord = encrypted as Record<string, unknown>;
          const id = String(encryptedRecord.id ?? 'user-settings');
          staged.push({ key: `${name}:${id}`, tableName: name, record: encryptedRecord });
        }
        if (staged.length) await db.vaultStage.bulkPut(staged);
      }
      onProgress?.(tableIndex + 1, VAULT_TABLES.length);
    }

    const stagedByTable = new Map<VaultTableName, VaultStageRecord[]>();
    for (const name of VAULT_TABLES) {
      stagedByTable.set(name, await db.vaultStage.where('tableName').equals(name).toArray());
    }
    const settingRows = stagedByTable.get('settings') ?? [];
    if (settingRows.length === 0) {
      const encryptedSettings = (await makeEncryptedRecord('settings', { ...currentSettings, vault: null }, key)) as Record<string, unknown>;
      settingRows.push({ key: 'settings:user-settings', tableName: 'settings', record: encryptedSettings });
    }
    settingRows[0] = {
      ...settingRows[0],
      record: { ...settingRows[0].record, vault },
    };
    stagedByTable.set('settings', settingRows);

    await db.transaction('rw', [...tables, db.vaultStage], async () => {
      for (const name of VAULT_TABLES) {
        const table = tableFor(name);
        const rows = stagedByTable.get(name) ?? [];
        await table.clear();
        if (rows.length) await table.bulkPut(rows.map((row) => row.record) as never[]);
      }
      await db.vaultStage.clear();
    });
  } catch (error) {
    await db.vaultStage.clear().catch(() => {});
    throw error;
  } finally {
    setVaultMigrationBypass(false);
  }

  setVaultRequired(true);
  setActiveVaultKey(key);
  await encryptLegacyRecoveryDrafts(key);
}

export async function unlockLocalVault(passphrase: string): Promise<boolean> {
  const config = await readVaultConfiguration();
  if (!config) return false;
  const key = await deriveVaultKey(passphrase, base64ToBytes(config.salt), config.iterations);
  if (!(await verifyVaultKey(key, config.verifierIv, config.verifier))) return false;
  setVaultRequired(true);
  setActiveVaultKey(key);
  await encryptLegacyRecoveryDrafts(key);
  return true;
}

export function lockLocalVault(): void {
  setActiveVaultKey(null);
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
