import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Database,
  Download,
  Gauge,
  HardDrive,
  LockKeyhole,
  Moon,
  ShieldAlert,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { getStorageDiagnostics, requestPersistentStorage } from '../db/database';
import { clearSampleContent } from '../db/seed';
import { useUniverse } from '../context/UniverseContext';
import type { UserSettings } from '../types/sovereignty';
import {
  exportUniverseBundle,
  createEncryptedBackupFile,
  importUniverseBundle,
  restoreEncryptedBackupFile,
  triggerFileDownload,
} from '../utils/exportImport';
import { formatBytes } from '../utils/attachments';
import { Badge, Button, Card, ConfirmDialog } from '../components/ui/Primitives';
import { useSceneStore } from '../store/sceneStore';

const ACCENT_OPTIONS: Array<{
  id: UserSettings['accentPalette'];
  label: string;
  swatch: string;
}> = [
  { id: 'bronze', label: 'Clay', swatch: '#BD8B6E' },
  { id: 'sage', label: 'Sage', swatch: '#91A582' },
  { id: 'slate', label: 'Slate', swatch: '#84A1B1' },
  { id: 'terracotta', label: 'Terracotta', swatch: '#C47F69' },
  { id: 'plum', label: 'Plum', swatch: '#AE91AD' },
];

const QUALITY_OPTIONS = [
  { id: 'auto', label: 'Automatic', detail: 'Adjusts to keep motion smooth.' },
  { id: 'high', label: 'High', detail: 'More detail and resolution.' },
  { id: 'medium', label: 'Balanced', detail: 'A steady middle ground.' },
  { id: 'low', label: 'Low', detail: 'Fewer objects for older devices.' },
] as const;

export const SettingsPage: React.FC = () => {
  const { settings, updateUserSettings, notify, lockNow, beginVaultSetup } = useUniverse();
  const fps = useSceneStore((state) => state.fps);
  const drawCalls = useSceneStore((state) => state.drawCalls);
  const triangles = useSceneStore((state) => state.triangles);
  const geometries = useSceneStore((state) => state.geometries);
  const textures = useSceneStore((state) => state.textures);
  const importInputRef = useRef<HTMLInputElement>(null);

  const [diag, setDiag] = useState<{
    persisted: boolean;
    usageBytes: number | null;
    quotaBytes: number | null;
  }>({ persisted: false, usageBytes: null, quotaBytes: null });
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [confirmClearSamples, setConfirmClearSamples] = useState(false);
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [pendingEncryptedBackup, setPendingEncryptedBackup] = useState<string | null>(null);
  const [restorePassphrase, setRestorePassphrase] = useState('');

  const refreshDiagnostics = async () => {
    const d = await getStorageDiagnostics();
    setDiag(d);
  };

  useEffect(() => {
    refreshDiagnostics();
  }, []);

  const handleExportAll = async () => {
    try {
      const bundle = await exportUniverseBundle();
      const dateStr = new Date().toISOString().slice(0, 10);
      triggerFileDownload(
        `sovereignty-universe-${dateStr}.json`,
        JSON.stringify(bundle, null, 2),
        'application/json',
      );
      await updateUserSettings({ lastBackupAt: new Date().toISOString() });
      notify({
        tone: 'success',
        title: 'Full universe backup exported',
        description: `Included ${bundle.journals.length} journals, ${bundle.entries.length} entries, ${bundle.docs.length} notes, and ${bundle.projects.length} projects.`,
      });
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Export failed',
        description: err instanceof Error ? err.message : 'Unable to export data.',
      });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const preview = JSON.parse(text) as { format?: string };
      if (preview.format === 'sovereignty-encrypted-backup') {
        setPendingEncryptedBackup(text);
        setRestorePassphrase('');
        return;
      }
      const res = await importUniverseBundle(text, importMode);
      notify({
        tone: 'success',
        title: `Universe restored (${importMode})`,
        description: `Loaded ${res.counts.journals} journals, ${res.counts.entries} entries, and ${res.counts.docs} notes.`,
      });
      await refreshDiagnostics();
    } catch (err) {
      notify({
        tone: 'error',
        title: 'Import rejected',
        description: err instanceof Error ? err.message : 'Invalid backup file.',
      });
    }
  };

  const handleExportEncrypted = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const bundle = await exportUniverseBundle();
      const encrypted = await createEncryptedBackupFile(bundle, backupPassphrase);
      triggerFileDownload(
        `sovereignty-sealed-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(encrypted),
        'application/json',
      );
      setBackupPassphrase('');
      await updateUserSettings({ lastBackupAt: new Date().toISOString() });
      notify({ tone: 'success', title: 'Encrypted backup saved', description: 'Keep its separate passphrase somewhere safe.' });
    } catch (err) {
      notify({ tone: 'error', title: 'Encrypted backup failed', description: err instanceof Error ? err.message : 'Unable to seal this backup.' });
    }
  };

  const handleRestoreEncrypted = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!pendingEncryptedBackup) return;
    try {
      const res = await restoreEncryptedBackupFile(pendingEncryptedBackup, restorePassphrase, importMode);
      setPendingEncryptedBackup(null);
      setRestorePassphrase('');
      notify({ tone: 'success', title: `Sealed backup restored (${importMode})`, description: `Loaded ${res.counts.entries} entries and ${res.counts.docs} notes.` });
      await refreshDiagnostics();
    } catch (err) {
      notify({ tone: 'error', title: 'Backup could not be opened', description: err instanceof Error ? err.message : 'Try the backup passphrase again.' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <div className="text-xs uppercase tracking-[0.16em] text-[var(--accent-strong)]">
          Your diary
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-medium mt-1">
          Diary preferences
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Set the feel of your pages, keep a copy of your writing, and choose what becomes public.
        </p>
      </div>

      {/* Identity */}
      <Card className="p-5 space-y-4">
        <h2 className="font-editorial text-xl font-medium">Personal Identity</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="display-name-input" className="block text-xs text-[var(--text-secondary)] mb-1">
              Your Name
            </label>
            <input
              id="display-name-input"
              type="text"
              value={settings.displayName}
              onChange={(e) => updateUserSettings({ displayName: e.target.value })}
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-medium)]"
            />
          </div>
          <div>
            <label htmlFor="universe-title-input" className="block text-xs text-[var(--text-secondary)] mb-1">
              Universe Name
            </label>
            <input
              id="universe-title-input"
              type="text"
              value={settings.universeTitle}
              onChange={(e) => updateUserSettings({ universeTitle: e.target.value })}
              className="w-full text-sm px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-medium)]"
            />
          </div>
        </div>
      </Card>

      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <LockKeyhole className="w-5 h-5 mt-0.5 text-[var(--accent)]" />
          <div>
            <h2 className="font-editorial text-xl font-medium">On-device privacy</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              {settings.vault
                ? 'Your local diary is encrypted. It stays open while you write and locks after 30 minutes of inactivity.'
                : 'No account or app password. Pages stay in this browser; public pages enter the local reader. Export a standalone HTML edition to share them. Local browser storage is not encrypted unless you enable encryption here.'}
            </p>
          </div>
        </div>
        {settings.vault ? (
          <Button variant="secondary" onClick={lockNow}>Lock encrypted diary</Button>
        ) : (
          <Button variant="secondary" onClick={beginVaultSetup}>Add optional encryption</Button>
        )}
      </Card>

      <Card className="vault-settings-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <LockKeyhole className="w-5 h-5 mt-0.5 text-[var(--accent)]" />
          <div>
            <h2 className="font-editorial text-xl font-medium">Keepsakes, held apart</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">A quiet room for pages you want outside your everyday search and timeline.</p>
          </div>
        </div>
        <Link to="/vault" className="vault-room-link">Enter the keepsake room <span aria-hidden="true">↗</span></Link>
      </Card>

      {/* Appearance & Reading */}
      <Card className="p-5 space-y-5">
        <h2 className="font-editorial text-xl font-medium">Atmosphere &amp; Typography</h2>

        <div className="space-y-2">
          <span className="block text-xs text-[var(--text-secondary)]">Theme</span>
          <div className="grid grid-cols-2 gap-3 max-w-sm">
            <button
              type="button"
              onClick={() => updateUserSettings({ theme: 'dark' })}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-[var(--radius-sm)] border text-xs font-medium cursor-pointer ${
                settings.theme === 'dark'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
              }`}
            >
              <Moon className="w-4 h-4" />
              Obsidian Dark
            </button>
            <button
              type="button"
              onClick={() => updateUserSettings({ theme: 'light' })}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-[var(--radius-sm)] border text-xs font-medium cursor-pointer ${
                settings.theme === 'light'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
              }`}
            >
              <Sun className="w-4 h-4" />
              Warm Parchment
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs text-[var(--text-secondary)]">Accent Palette</span>
          <div className="flex flex-wrap gap-2">
            {ACCENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateUserSettings({ accentPalette: opt.id })}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs cursor-pointer ${
                  settings.accentPalette === opt.id
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-medium'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: opt.swatch }}
                />
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs text-[var(--text-secondary)]">Reading Typography Scale</span>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['compact', 'Compact (15.5px)'],
                ['comfortable', 'Comfortable (17px)'],
                ['editorial', 'Editorial (19px)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => updateUserSettings({ fontSize: id })}
                className={`px-3 py-1.5 rounded-[var(--radius-sm)] border text-xs cursor-pointer ${
                  settings.fontSize === id
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 space-y-2.5 border-t border-[var(--border-subtle)]">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-sm font-medium">Reduced Motion</div>
              <div className="text-xs text-[var(--text-muted)]">
                Minimizes transitions and pauses orbital motion in the Observatory.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => updateUserSettings({ reducedMotion: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent)]"
            />
          </label>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-sm font-medium">3D Spatial Observatory</div>
              <div className="text-xs text-[var(--text-muted)]">
                Disable on older devices or to always use the 2D Spatial Index.
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.enable3D}
              onChange={(e) => updateUserSettings({ enable3D: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent)]"
            />
          </label>
        </div>

        <div className="pt-2 space-y-2 border-t border-[var(--border-subtle)]">
          <div>
            <h3 className="text-sm font-medium">3D scene quality</h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">Choose detail for this device. Automatic is recommended.</p>
          </div>
          <div role="group" aria-label="3D scene quality" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {QUALITY_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={settings.qualityTier === option.id}
                onClick={() => updateUserSettings({ qualityTier: option.id })}
                className={`min-h-[48px] px-3 py-2 rounded-[var(--radius-sm)] border text-left transition-colors cursor-pointer ${
                  settings.qualityTier === option.id
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-strong)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-interactive)]'
                }`}
              >
                <span className="block text-xs font-medium">{option.label}</span>
                <span className="block text-[10px] text-[var(--text-muted)] mt-0.5">{option.detail}</span>
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <Gauge className="w-5 h-5 text-[var(--accent)] mt-0.5" />
          <div>
            <h2 className="font-editorial text-xl font-medium">Scene performance</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">Recent renderer measurements from this device. Open Home or the Observatory to refresh them.</p>
          </div>
        </div>
        <dl className="grid grid-cols-2 sm:grid-cols-5 gap-px rounded-[var(--radius-sm)] overflow-hidden border border-[var(--border-subtle)] bg-[var(--border-subtle)]">
          {[
            ['Frame rate', fps ? `${fps} fps` : '—'],
            ['Draw calls', drawCalls.toLocaleString()],
            ['Triangles', triangles.toLocaleString()],
            ['Geometry', geometries.toLocaleString()],
            ['Textures', textures.toLocaleString()],
          ].map(([label, value]) => (
            <div key={label} className="bg-[var(--bg-surface)] px-3 py-3">
              <dt className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">{label}</dt>
              <dd className="font-mono-tech text-sm text-[var(--text-primary)] mt-1">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      {/* Local-First Storage & Backup */}
      <Card className="p-5 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-medium flex items-center gap-2">
              <Database className="w-4 h-4 text-[var(--accent)]" />
              Local Storage, Backup &amp; Restore
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Your universe lives inside this browser profile&apos;s IndexedDB. Plain JSON exports contain readable text; choose a sealed backup for an encrypted copy.
            </p>
          </div>
          <Badge tone={diag.persisted ? 'success' : 'warning'}>
            {diag.persisted ? 'Persistent Granted' : 'Best-Effort Storage'}
          </Badge>
        </div>

        <div className="p-3.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)] flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5" />
              Local storage used:
            </span>
            <span className="font-mono-tech">
              {diag.usageBytes !== null ? formatBytes(diag.usageBytes) : 'Unavailable'}
              {diag.quotaBytes !== null ? ` / ${formatBytes(diag.quotaBytes)}` : ''}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">Last backup:</span>
            <span>
              {settings.lastBackupAt
                ? new Date(settings.lastBackupAt).toLocaleString()
                : 'Not yet backed up'}
            </span>
          </div>
          {!diag.persisted && (
            <button
              type="button"
              onClick={async () => {
                await requestPersistentStorage();
                await refreshDiagnostics();
              }}
              className="text-[var(--accent-strong)] hover:underline pt-1 cursor-pointer"
            >
              Request persistent browser storage
            </button>
          )}
        </div>

        <div className="p-3.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] flex gap-2.5">
          <ShieldAlert className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
          <div>
            <strong>Honest Local-First Notice:</strong> Without a remote backend, changes on this browser do not automatically sync to another phone or computer. Browser storage can also be cleared by OS cleanup or manual site-data reset. Use Export &amp; Import below to move or safeguard your archive.
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" onClick={handleExportAll}>
            <Download className="w-4 h-4" />
            Export Readable JSON
          </Button>

          <div className="flex items-center gap-2">
            <select
              aria-label="Import restore mode"
              value={importMode}
              onChange={(e) => setImportMode(e.target.value as 'merge' | 'replace')}
              className="text-xs px-2.5 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-medium)]"
            >
              <option value="merge">Merge with existing</option>
              <option value="replace">Replace local universe</option>
            </select>
            <Button variant="secondary" onClick={() => importInputRef.current?.click()}>
              <Upload className="w-4 h-4" />
              Import Backup
            </Button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFile}
            />
          </div>

          <Button variant="ghost" onClick={() => setConfirmClearSamples(true)}>
            <Trash2 className="w-4 h-4" />
            Clear Example Items
          </Button>
        </div>

        <div className="grid gap-4 border-t border-[var(--border-subtle)] pt-5 md:grid-cols-2">
          <form onSubmit={handleExportEncrypted} className="space-y-2.5">
            <label htmlFor="encrypted-backup-passphrase" className="block text-sm font-medium">Sealed backup</label>
            <p className="text-xs text-[var(--text-secondary)]">Choose a separate 12+ character passphrase and store it somewhere safe. The file will not contain readable journal text.</p>
            <input
              id="encrypted-backup-passphrase"
              type="password"
              minLength={12}
              required
              value={backupPassphrase}
              onChange={(event) => setBackupPassphrase(event.target.value)}
              autoComplete="new-password"
              className="w-full min-h-11 px-3 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-medium)] text-sm"
            />
            <Button type="submit" variant="secondary"><LockKeyhole className="w-4 h-4" /> Export encrypted backup</Button>
          </form>

          {pendingEncryptedBackup && (
            <form onSubmit={handleRestoreEncrypted} className="space-y-2.5">
              <label htmlFor="encrypted-restore-passphrase" className="block text-sm font-medium">Open sealed backup</label>
              <p className="text-xs text-[var(--text-secondary)]">Enter the separate backup passphrase. This archive will merge or replace according to the selection above.</p>
              <input
                id="encrypted-restore-passphrase"
                type="password"
                required
                value={restorePassphrase}
                onChange={(event) => setRestorePassphrase(event.target.value)}
                autoComplete="current-password"
                className="w-full min-h-11 px-3 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-medium)] text-sm"
              />
              <div className="flex gap-2">
                <Button type="submit" variant="secondary"><LockKeyhole className="w-4 h-4" /> Open and restore</Button>
                <Button type="button" variant="ghost" onClick={() => setPendingEncryptedBackup(null)}>Cancel</Button>
              </div>
            </form>
          )}
        </div>
      </Card>

      <ConfirmDialog
        open={confirmClearSamples}
        onClose={() => setConfirmClearSamples(false)}
        onConfirm={async () => {
          const removed = await clearSampleContent();
          notify({
            tone: 'info',
            title: 'Examples cleared',
            description: `Removed ${removed} example items.`,
          });
        }}
        title="Clear Built-In Examples?"
        message="This removes all example journals, entries, notes, and sample projects while keeping your own writing intact."
        confirmLabel="Clear Examples"
      />
    </div>
  );
};
