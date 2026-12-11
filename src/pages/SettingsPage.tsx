import React, { useEffect, useRef, useState } from 'react';
import {
  Database,
  Download,
  HardDrive,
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
  importUniverseBundle,
  triggerFileDownload,
} from '../utils/exportImport';
import { formatBytes } from '../utils/attachments';
import { Badge, Button, Card, ConfirmDialog } from '../components/ui/Primitives';

const ACCENT_OPTIONS: Array<{
  id: UserSettings['accentPalette'];
  label: string;
  swatch: string;
}> = [
  { id: 'bronze', label: 'Antique Bronze', swatch: '#C8A263' },
  { id: 'sage', label: 'Botanical Sage', swatch: '#7DA689' },
  { id: 'slate', label: 'Observatory Slate', swatch: '#7899B2' },
  { id: 'terracotta', label: 'Sealing Wax', swatch: '#C87B64' },
  { id: 'plum', label: 'Archival Plum', swatch: '#B18EB7' },
];

export const SettingsPage: React.FC = () => {
  const { settings, updateUserSettings, notify } = useUniverse();
  const importInputRef = useRef<HTMLInputElement>(null);

  const [diag, setDiag] = useState<{
    persisted: boolean;
    usageBytes: number | null;
    quotaBytes: number | null;
  }>({ persisted: false, usageBytes: null, quotaBytes: null });
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [confirmClearSamples, setConfirmClearSamples] = useState(false);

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

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <div className="text-xs uppercase tracking-[0.16em] text-[var(--accent-strong)]">
          Personalization &amp; Vault
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-medium mt-1">
          Universe Preferences
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Shape the atmosphere, reading ergonomics, spatial settings, and local backup safety of your workspace.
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
              Your universe lives inside this browser profile&apos;s IndexedDB. Export regular JSON backups—especially before clearing browser data or switching devices.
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
            <span className="text-[var(--text-secondary)]">Last JSON backup:</span>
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
            Export Full Universe (.json)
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
