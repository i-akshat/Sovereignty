import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  DEFAULT_SETTINGS,
  db,
  getOrCreateSettings,
  requestPersistentStorage,
  updateSettings,
} from '../db/database';
import { seedSampleUniverseIfEmpty } from '../db/seed';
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
}

const UniverseContext = createContext<UniverseContextValue | null>(null);

export const UniverseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(true);
  const [introForceReplay, setIntroForceReplay] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const liveSettings = useLiveQuery(() => db.settings.get('user-settings'), []);
  const settings = liveSettings ?? DEFAULT_SETTINGS;

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await getOrCreateSettings();
        await seedSampleUniverseIfEmpty();
        await requestPersistentStorage();
      } catch (err) {
        console.error('Universe initialization failed:', err);
      } finally {
        if (mounted) setReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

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
      }}
    >
      {children}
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
