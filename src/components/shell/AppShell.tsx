import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BookOpen,
  BarChart3,
  CalendarClock,
  Compass,
  Feather,
  Globe,
  Home,
  Layers,
  Menu,
  Network,
  Plus,
  Search,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useUniverse } from '../../context/UniverseContext';
import { SearchModal } from './SearchModal';
import { QuickCaptureModal } from './QuickCaptureModal';
import { CinematicLoader } from './CinematicLoader';
import { useReducedMotion } from '../../utils/useReducedMotion';
import { scenePlaceForPath, useSceneStore } from '../../store/sceneStore';

gsap.registerPlugin(ScrollTrigger);

const LazyUniverseCanvas = React.lazy(() => import('../spatial/UniverseCanvas'));

interface NavItem {
  to: string;
  numeral?: string;
  label: string;
  icon: React.ReactNode;
}

const WORLDS_NAV: NavItem[] = [
  { to: '/journal', numeral: 'I', label: 'Journal', icon: <Feather className="w-4 h-4" /> },
  { to: '/library', numeral: 'II', label: 'Library', icon: <BookOpen className="w-4 h-4" /> },
  { to: '/atlas', numeral: 'III', label: 'Atlas', icon: <Network className="w-4 h-4" /> },
  { to: '/archive', numeral: 'IV', label: 'Archive', icon: <CalendarClock className="w-4 h-4" /> },
  { to: '/studio', numeral: 'V', label: 'Studio', icon: <Layers className="w-4 h-4" /> },
];

const SECONDARY_NAV: NavItem[] = [
  { to: '/observatory', label: 'Observatory', icon: <Compass className="w-4 h-4" /> },
  { to: '/insights', label: 'Insights', icon: <BarChart3 className="w-4 h-4" /> },
  { to: '/publish', label: 'Publish', icon: <Globe className="w-4 h-4" /> },
  { to: '/settings', label: 'Preferences', icon: <Settings className="w-4 h-4" /> },
];

export const AppShell: React.FC = () => {
  const {
    settings,
    ready,
    setQuickCaptureOpen,
    setSearchOpen,
    introOpen,
    introForceReplay,
    replayIntro,
    completeIntro,
    toasts,
    dismissToast,
  } = useUniverse();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [spatialCanvasActivated, setSpatialCanvasActivated] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const lenisRef = useRef<Lenis | null>(null);
  const eventSourceRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion(settings.reducedMotion);
  const location = useLocation();
  const scenePlace = scenePlaceForPath(location.pathname);
  const spatialRoute = scenePlace === 'home' || scenePlace === 'observatory' || scenePlace === 'archive' || scenePlace === 'insights';
  const rendererReady = useSceneStore((state) => state.rendererReady);

  useEffect(() => {
    let mounted = true;
    const fonts = document.fonts;
    if (!fonts) {
      setFontsReady(true);
      return;
    }
    void fonts.ready.then(() => { if (mounted) setFontsReady(true); }).catch(() => { if (mounted) setFontsReady(true); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const scene = useSceneStore.getState();
    scene.setPlace(scenePlace);
    if (scenePlace !== 'journal') scene.setTyping(false);
    scene.setSceneActive(spatialRoute && settings.enable3D);
    scene.setQualityPreference(settings.qualityTier);
    scene.setReducedMotion(reducedMotion);
    if (spatialRoute && settings.enable3D) setSpatialCanvasActivated(true);
  }, [scenePlace, spatialRoute, settings.enable3D, settings.qualityTier, reducedMotion]);

  // Lenis smooth scroll synced with GSAP ScrollTrigger (respects reducedMotion)
  useEffect(() => {
    if (reducedMotion || typeof ResizeObserver === 'undefined') return;
    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      if (lenisRef.current === lenis) lenisRef.current = null;
      gsap.ticker.lagSmoothing(500, 33);
    };
  }, [reducedMotion]);

  // Scroll to top cleanly on route change
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    if (typeof window.requestAnimationFrame !== 'function') {
      ScrollTrigger.refresh();
      return;
    }
    const refreshFrame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(refreshFrame);
  }, [location.pathname]);

  return (
    <div ref={eventSourceRef} className="app-shell-root min-h-screen flex flex-col bg-[var(--bg-void)] text-[var(--text-primary)] paper-grain">
      {spatialCanvasActivated && settings.enable3D && (
        <React.Suspense fallback={null}>
          <LazyUniverseCanvas
            eventSource={eventSourceRef}
            qualityPreference={settings.qualityTier}
            reducedMotion={reducedMotion}
            enabled
          />
        </React.Suspense>
      )}
      {introOpen && (
        <CinematicLoader
          ready={ready}
          fontsReady={fontsReady}
          rendererReady={rendererReady}
          requiresRenderer={settings.enable3D && spatialRoute}
          reducedMotion={reducedMotion}
          introSeen={settings.introSeen}
          forceReplay={introForceReplay}
          onComplete={completeIntro}
        />
      )}

      {/* Desktop & Tablet Architectural Top Navigation */}
      <header className="app-shell-header hidden md:flex sticky top-0 z-30 h-16 items-center justify-between gap-4 px-5 lg:px-8 bg-[var(--bg-glass)] backdrop-blur-md border-b border-[var(--border-subtle)]">
        {/* Crest / Home */}
        <div className="flex items-center gap-5 min-w-0">
          <NavLink
            to="/"
            end
            className="flex items-center gap-2.5 group shrink-0"
            title="Sovereignty home"
          >
            <span className="shell-monogram">S</span>
            <span className="shell-wordmark">Sovereignty <small>PRIVATE JOURNAL</small></span>
          </NavLink>

          {/* Primary workspace navigation */}
          <nav aria-label="Primary universe navigation" className="flex items-center gap-1">
            {WORLDS_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-2.5 lg:px-3 py-1.5 rounded-[var(--radius-sm)] text-xs tracking-wide transition-colors flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium border border-[var(--accent)]/30'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-interactive)] border border-transparent'
                  }`
                }
              >
                <span className="font-display text-[11px] opacity-65">{item.numeral}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Right Utility & Observatory Controls */}
        <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
          <nav aria-label="Observatory and governance" className="hidden xl:flex items-center gap-1">
            {SECONDARY_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                title={item.label}
                className={({ isActive }) =>
                  `px-2.5 py-1.5 rounded-[var(--radius-sm)] text-xs flex items-center gap-1.5 transition-colors ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-interactive)]'
                  }`
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Compact tablet icons for secondary routes */}
          <div className="header-secondary-compact flex xl:hidden items-center gap-1">
            {SECONDARY_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                aria-label={item.label}
                title={item.label}
                className={({ isActive }) =>
                  `p-2 rounded-[var(--radius-sm)] transition-colors ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                {item.icon}
              </NavLink>
            ))}
          </div>

          <button
            type="button"
            onClick={replayIntro}
            aria-label="Replay opening sequence"
            title="Replay opening sequence"
            className="p-2 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--accent-strong)] hover:bg-[var(--bg-interactive)] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search universe"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Search</span>
            <kbd className="hidden xl:inline text-[10px] font-mono-tech px-1 rounded bg-[var(--bg-interactive)] text-[var(--text-muted)]">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setQuickCaptureOpen(true)}
            aria-label="Quick capture"
            className="header-capture-desktop flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-strong)] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Quick Capture</span>
          </button>
        </div>
      </header>

      {/* Mobile Top Header */}
      <header className="app-shell-header md:hidden sticky top-0 z-30 flex items-center justify-between gap-2 px-4 h-14 bg-[var(--bg-glass)] backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 -ml-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <NavLink to="/" end className="shell-wordmark shell-wordmark-mobile">
            Sovereignty
          </NavLink>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search universe"
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] cursor-pointer"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setQuickCaptureOpen(true)}
            aria-label="Quick capture"
            className="px-3 min-h-[38px] flex items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Capture</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-24 md:pb-10">
        <React.Suspense fallback={<div className="min-h-[50vh] flex items-center justify-center text-sm text-[var(--text-muted)]">Opening world…</div>}>
          <Outlet key={location.pathname} />
        </React.Suspense>
      </main>

      {/* Mobile Bottom Thumb Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--bg-glass)] backdrop-blur-md border-t border-[var(--border-subtle)] px-1 pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid grid-cols-5">
          {[
            { to: '/', label: 'Home', icon: <Home className="w-4 h-4" /> },
            { to: '/journal', label: 'Journal', icon: <Feather className="w-4 h-4" /> },
            { to: '/library', label: 'Library', icon: <BookOpen className="w-4 h-4" /> },
            { to: '/studio', label: 'Studio', icon: <Layers className="w-4 h-4" /> },
          ].map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-2 min-h-[54px] text-[11px] gap-1 ${
                    isActive
                      ? 'text-[var(--accent-strong)] font-medium'
                      : 'text-[var(--text-secondary)]'
                  }`
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="w-full flex flex-col items-center justify-center py-2 min-h-[54px] text-[11px] gap-1 text-[var(--text-secondary)] cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>More</span>
            </button>
          </li>
        </ul>
      </nav>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileDrawerOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/65 flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false);
          }}
        >
          <div className="w-72 max-w-[85vw] bg-[var(--bg-surface)] h-full border-r border-[var(--border-medium)] flex flex-col p-4 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
              <div>
                <div className="font-display text-lg font-semibold tracking-[0.18em]">
                  SOVEREIGNTY
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">{settings.universeTitle}</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-5">
              <div>
                <div className="px-2 pb-1.5 text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                  Workspace
                </div>
                <ul className="space-y-1">
                  <li>
                    <NavLink
                      to="/"
                      end
                      onClick={() => setMobileDrawerOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-3 rounded-[var(--radius-sm)] text-sm ${
                          isActive
                            ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                            : 'text-[var(--text-secondary)]'
                        }`
                      }
                    >
                      <Home className="w-4 h-4" />
                      <span>Home</span>
                    </NavLink>
                  </li>
                  {WORLDS_NAV.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        onClick={() => setMobileDrawerOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3 py-3 rounded-[var(--radius-sm)] text-sm ${
                            isActive
                              ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                              : 'text-[var(--text-secondary)]'
                          }`
                        }
                      >
                        {item.icon}
                        <span>
                          {item.numeral} · {item.label}
                        </span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="px-2 pb-1.5 text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                  Explore &amp; Preferences
                </div>
                <ul className="space-y-1">
                  {SECONDARY_NAV.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        onClick={() => setMobileDrawerOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3 py-3 rounded-[var(--radius-sm)] text-sm ${
                            isActive
                              ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                              : 'text-[var(--text-secondary)]'
                          }`
                        }
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Modals */}
      <SearchModal />
      <QuickCaptureModal />

      {/* Live Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-auto pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 rounded-[var(--radius-md)] bg-[var(--bg-elevated)] border border-[var(--border-medium)] shadow-[var(--shadow-ambient)]"
          >
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">{t.title}</div>
              {t.description && (
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">{t.description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
