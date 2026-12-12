import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  DEFAULT_SETTINGS,
  db,
  getOrCreateSettings,
  migrateEntryAtmosphereEncryption,
  requestPersistentStorage,
  updateSettings,
} from '../db/database';
import { createLocalVault, lockLocalVault, readVaultConfiguration, unlockLocalVault } from '../security/vault';
import { VaultEntryScreen } from '../security/VaultEntryScreen';
import type { UserSettings } from '../types/sovereignty';

export interface ToastMessage {
  id: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  title: string;
  description?: string;
}

interface UniverseContextValue {
  settings: UserSettings;
  ready: boolean;
  updateUserSettings: (patch: Partial<UserSettings>) => Promise<void>;
  quickCaptureOpen: boolean;
  setQuickCaptureOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  introOpen: boolean;
  introForceReplay: boolean;
  replayIntro: () => void;
  completeIntro: () => void;
  toasts: ToastMessage[];
  notify: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  vaultState: 'loading' | 'setup' | 'locked' | 'unlocked';
  beginVaultSetup: () => void;
  lockNow: () => void;
}

const UniverseContext = createContext<UniverseContextValue | null>(null);

export const UniverseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(true);
  const [introForceReplay, setIntroForceReplay] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [vaultState, setVaultState] = useState<UniverseContextValue['vaultState']>('loading');

  const liveSettings = useLiveQuery(() => db.settings.get('user-settings'), [vaultState]);
  // Settings can be momentarily metadata-only while the unlocked Dexie query reruns.
  // Merge defaults so global shell components remain safe during that transition and
  // when older local records predate newly added preferences.
  const settings: UserSettings = { ...DEFAULT_SETTINGS, ...liveSettings };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const settings = await getOrCreateSettings();
        const vault = await readVaultConfiguration();
        await requestPersistentStorage();
        // Opening a diary never requires a password. A key is only needed when
        // the person previously chose to encrypt this device's journal.
        if (mounted) {
          const requiresPassphrase = Boolean(vault || settings.vault);
          if (!requiresPassphrase) document.documentElement.dataset.vaultOpen = 'true';
          setVaultState(requiresPassphrase ? 'locked' : 'unlocked');
        }
      } catch (err) {
        console.error('Universe initialization failed:', err);
        // A storage diagnostic should not turn the diary into an authentication wall.
        if (mounted) {
          document.documentElement.dataset.vaultOpen = 'true';
          setVaultState('unlocked');
        }
      } finally {
        if (mounted) setReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const prepareUnlockedSession = useCallback(async () => {
    try {
      await migrateEntryAtmosphereEncryption();
    } catch (error) {
      console.error('Diary atmosphere encryption migration failed:', error);
    }
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.vaultOpen = 'true';
    }
    setVaultState('unlocked');
  }, []);

  const unlock = useCallback(async (passphrase: string) => {
    const valid = await unlockLocalVault(passphrase);
    if (!valid) return false;
    await prepareUnlockedSession();
    return true;
  }, [prepareUnlockedSession]);

  const createVault = useCallback(async (passphrase: string, onProgress?: (completed: number, total: number) => void) => {
    await createLocalVault(passphrase, onProgress);
    await prepareUnlockedSession();
  }, [prepareUnlockedSession]);

  const lockNow = useCallback(() => {
    lockLocalVault();
    if (typeof document !== 'undefined') delete document.documentElement.dataset.vaultOpen;
    setVaultState('locked');
  }, []);

  const beginVaultSetup = useCallback(() => {
    if (!settings.vault) setVaultState('setup');
  }, [settings.vault]);

  useEffect(() => {
    if (vaultState !== 'unlocked' || !settings.vault) return;
    let idleTimer = 0;
    const resetIdle = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(lockNow, 30 * 60 * 1000);
    };
    const events = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((event) => window.addEventListener(event, resetIdle, { passive: true }));
    resetIdle();
    return () => {
      window.clearTimeout(idleTimer);
      events.forEach((event) => window.removeEventListener(event, resetIdle));
    };
  }, [vaultState, settings.vault, lockNow]);

  // Apply theme, accent, typography scale, and reduced-motion tokens to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme);
    root.setAttribute('data-accent', settings.accentPalette);
    root.setAttribute('data-reduced-motion', settings.reducedMotion ? 'true' : 'false');

    const sizeMap: Record<UserSettings['fontSize'], string> = {
      compact: '15.5px',
      comfortable: '17px',
      editorial: '19px',
    };
    root.style.setProperty('--reading-size', sizeMap[settings.fontSize] ?? '17px');
  }, [settings.theme, settings.accentPalette, settings.fontSize, settings.reducedMotion]);

  // Global keyboard shortcuts: Cmd/Ctrl+K for search, Cmd/Ctrl+Shift+N for Quick Capture
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        setQuickCaptureOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `tst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const updateUserSettings = useCallback(async (patch: Partial<UserSettings>) => {
    await updateSettings(patch);
  }, []);

  const replayIntro = useCallback(() => {
    setIntroForceReplay(true);
    setIntroOpen(true);
  }, []);

  const completeIntro = useCallback(() => {
    setIntroOpen(false);
    setIntroForceReplay(false);
    if (!settings.introSeen) {
      updateSettings({ introSeen: true }).catch(() => {});
    }
  }, [settings.introSeen]);

  return (
    <UniverseContext.Provider
      value={{
        settings,
        ready,
        updateUserSettings,
        quickCaptureOpen,
        setQuickCaptureOpen,
        searchOpen,
        setSearchOpen,
        introOpen,
        introForceReplay,
        replayIntro,
        completeIntro,
        toasts,
        notify,
        dismissToast,
        vaultState,
        beginVaultSetup,
        lockNow,
      }}
    >
      {vaultState === 'unlocked' ? children : vaultState === 'loading' ? (
        <div className="vault-boot" role="status">Preparing your private pages…</div>
      ) : (
        <VaultEntryScreen mode={vaultState} onUnlock={unlock} onCreate={createVault} />
      )}
    </UniverseContext.Provider>
  );
};

export function useUniverse(): UniverseContextValue {
  const ctx = useContext(UniverseContext);
  if (!ctx) {
    throw new Error('useUniverse must be used inside UniverseProvider');
  }
  return ctx;
}
