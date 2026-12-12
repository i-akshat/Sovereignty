import Dexie, { type DBCore, type DBCoreCursor } from 'dexie';
import type { VaultEnvelope } from '../types/sovereignty';

export type VaultKey = CryptoKey;

export const VAULT_ITERATIONS = 600_000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const CHECK_TEXT = 'Sovereignty local vault · v1';

const PROTECTED_FIELDS: Record<string, readonly string[]> = {
  journals: ['name', 'description', 'icon', 'accentColor'],
  entries: ['title', 'contentHtml', 'contentText', 'excerpt', 'category', 'mood', 'weather', 'location', 'timeOfDay', 'vaulted', 'tags', 'templateId', 'unlistedSlug', 'linkedIds', 'attachments'],
  collections: ['name', 'description', 'icon', 'accentColor'],
  docs: ['title', 'contentHtml', 'contentText', 'tags', 'properties', 'unlistedSlug', 'linkedIds', 'attachments', 'sourceUrl'],
  projects: ['title', 'description', 'goal', 'accentColor', 'tags', 'linkedIds', 'notesHtml'],
  tasks: ['title', 'notes', 'tags'],
  goals: ['title', 'description', 'linkedProjectIds'],
  links: ['label'],
  publications: ['title', 'description', 'slug', 'itemIds'],
  settings: ['displayName', 'universeTitle', 'recentSearches'],
};

let activeKey: VaultKey | null = null;
let bypassEncryption = false;
let vaultRequired = false;

export function setActiveVaultKey(key: VaultKey | null): void {
  activeKey = key;
}

export function getActiveVaultKey(): VaultKey | null {
  return activeKey;
}

export function setVaultRequired(required: boolean): void {
  vaultRequired = required;
}

export function setVaultMigrationBypass(enabled: boolean): void {
  bypassEncryption = enabled;
}

export function createSalt(): Uint8Array {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  return salt;
}

export async function deriveVaultKey(passphrase: string, salt: Uint8Array, iterations = VAULT_ITERATIONS): Promise<VaultKey> {
  const material = await crypto.subtle.importKey('raw', encoder.encode(passphrase.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: toArrayBuffer(salt), iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptVerifier(key: VaultKey): Promise<{ verifierIv: string; verifier: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(iv), additionalData: encoder.encode('sovereignty:vault-verifier:v1') },
    key,
    encoder.encode(CHECK_TEXT),
  );
  return { verifierIv: bytesToBase64(iv), verifier: bytesToBase64(new Uint8Array(ciphertext)) };
}

export async function verifyVaultKey(key: VaultKey, verifierIv: string, verifier: string): Promise<boolean> {
  try {
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(base64ToBytes(verifierIv)), additionalData: encoder.encode('sovereignty:vault-verifier:v1') },
      key,
      toArrayBuffer(base64ToBytes(verifier)),
    );
    return decoder.decode(plaintext) === CHECK_TEXT;
  } catch {
    return false;
  }
}

export async function encryptVaultFields(table: string, record: Record<string, unknown>, key: VaultKey): Promise<Record<string, unknown>> {
  if (record.__vaultCipher) return record;
  const fields = PROTECTED_FIELDS[table];
  if (!fields) return record;
  const payload: Record<string, unknown> = {};
  const safeRecord = { ...record };
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(safeRecord, field)) {
      payload[field] = safeRecord[field];
      delete safeRecord[field];
    }
  }
  if (Object.keys(payload).length === 0) return safeRecord;
  const id = String(record.id ?? 'user-settings');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv), additionalData: encoder.encode(`sovereignty:record:v1:${table}:${id}`) },
    key,
    encoder.encode(JSON.stringify(payload)),
  );
  safeRecord.__vaultCipher = {
    version: 1,
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
  } satisfies VaultEnvelope;
  return safeRecord;
}

export async function decryptVaultFields(table: string, value: unknown, key: VaultKey | null = activeKey): Promise<unknown> {
  if (!value || typeof value !== 'object') return value;
  const record = value as Record<string, unknown>;
  const envelope = record.__vaultCipher as VaultEnvelope | undefined;
  if (!envelope || !key) return value;
  const id = String(record.id ?? 'user-settings');
  const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(base64ToBytes(envelope.iv)), additionalData: encoder.encode(`sovereignty:record:v1:${table}:${id}`) },
    key,
    toArrayBuffer(base64ToBytes(envelope.ciphertext)),
  );
  const payload = JSON.parse(decoder.decode(plaintext)) as Record<string, unknown>;
  const restored = { ...record, ...payload };
  delete restored.__vaultCipher;
  return restored;
}

export async function makeEncryptedRecord(table: string, value: unknown, key: VaultKey): Promise<unknown> {
  if (!value || typeof value !== 'object') return value;
  return encryptVaultFields(table, value as Record<string, unknown>, key);
}

export function createVaultEncryptionMiddleware() {
  return {
    stack: 'dbcore' as const,
    name: 'sovereignty-vault-encryption',
    create(downlevelDatabase: DBCore): DBCore {
      return {
        ...downlevelDatabase,
        table(tableName: string) {
          const downlevelTable = downlevelDatabase.table(tableName);
          if (!PROTECTED_FIELDS[tableName]) return downlevelTable;
          const requireUnlockedKey = () => {
            if (vaultRequired && !activeKey && tableName !== 'settings') {
              throw new Error('This journal is locked. Unlock it before reading local pages.');
            }
          };
          return {
            ...downlevelTable,
            async mutate(request) {
              requireUnlockedKey();
              if (bypassEncryption || (request.type !== 'add' && request.type !== 'put')) {
                return downlevelTable.mutate(request);
              }
              if (!activeKey) {
                if (vaultRequired) throw new Error('This journal is locked. Unlock it before changing local records.');
                return downlevelTable.mutate(request);
              }
              const values = await Dexie.waitFor(Promise.all(request.values.map(async (value) => {
                const plain = await decryptVaultFields(tableName, value, activeKey);
                return encryptVaultFields(tableName, plain as Record<string, unknown>, activeKey!);
              })));
              return downlevelTable.mutate({ ...request, values });
            },
            async get(request) {
              requireUnlockedKey();
              const value = await downlevelTable.get(request);
              return decryptVaultFields(tableName, value);
            },
            async getMany(request) {
              requireUnlockedKey();
              const values = await downlevelTable.getMany(request);
              return Promise.all(values.map((value) => decryptVaultFields(tableName, value)));
            },
            async query(request) {
              requireUnlockedKey();
              const response = await downlevelTable.query(request);
              if (request.values === false) return response;
              return { ...response, result: await Promise.all(response.result.map((value) => decryptVaultFields(tableName, value))) };
            },
            async openCursor(request) {
              requireUnlockedKey();
              const cursor = await downlevelTable.openCursor(request);
              if (!cursor || request.values === false || !activeKey) return cursor;
              const wrappedCursor = Object.create(cursor) as DBCoreCursor;
              let plaintext: unknown;
              Object.defineProperty(wrappedCursor, 'value', {
                configurable: true,
                get: () => plaintext,
              });
              wrappedCursor.start = (onNext) => Dexie.waitFor(cursor.start(() => {
                void decryptVaultFields(tableName, cursor.value, activeKey).then((value) => {
                  plaintext = value;
                  onNext();
                }).catch((error) => cursor.fail(error));
              }));
              return wrappedCursor;
            },
          };
        },
      };
    },
  };
}

export async function encryptLocalText(value: string, key: VaultKey): Promise<VaultEnvelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: toArrayBuffer(iv), additionalData: encoder.encode('sovereignty:recovery-draft:v1') }, key, encoder.encode(value));
  return { version: 1, iv: bytesToBase64(iv), ciphertext: bytesToBase64(new Uint8Array(ciphertext)) };
}

export async function decryptLocalText(envelope: VaultEnvelope, key: VaultKey): Promise<string> {
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: toArrayBuffer(base64ToBytes(envelope.iv)), additionalData: encoder.encode('sovereignty:recovery-draft:v1') }, key, toArrayBuffer(base64ToBytes(envelope.ciphertext)));
  return decoder.decode(plaintext);
}

export async function encryptBackupText(value: string, key: VaultKey): Promise<VaultEnvelope> {
  return encryptTextWithAad(value, key, 'sovereignty:backup:v1');
}

export async function decryptBackupText(envelope: VaultEnvelope, key: VaultKey): Promise<string> {
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(base64ToBytes(envelope.iv)), additionalData: encoder.encode('sovereignty:backup:v1') },
    key,
    toArrayBuffer(base64ToBytes(envelope.ciphertext)),
  );
  return decoder.decode(plaintext);
}

async function encryptTextWithAad(value: string, key: VaultKey, aad: string): Promise<VaultEnvelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv), additionalData: encoder.encode(aad) },
    key,
    encoder.encode(value),
  );
  return { version: 1, iv: bytesToBase64(iv), ciphertext: bytesToBase64(new Uint8Array(ciphertext)) };
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}
