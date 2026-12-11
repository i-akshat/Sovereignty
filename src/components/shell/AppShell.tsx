import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BookOpen,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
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
  X,
} from 'lucide-react';
import { useUniverse } from '../../context/UniverseContext';
import { SearchModal } from './SearchModal';
import { QuickCaptureModal } from './QuickCaptureModal';

interface NavItem {
  to: string;
  label: string;
  subtitle?: string;
  icon: React.ReactNode;
}

const PRIMARY_NAV: NavItem[] = [
  { to: '/', label: 'Home', subtitle: 'Personal sanctuary', icon: <Home className="w-4 h-4" /> },
  { to: '/journal', label: 'Journal', subtitle: 'Write & reflect', icon: <Feather className="w-4 h-4" /> },
  { to: '/library', label: 'Library', subtitle: 'Notes & collections', icon: <BookOpen className="w-4 h-4" /> },
  { to: '/atlas', label: 'Atlas', subtitle: 'Knowledge map', icon: <Network className="w-4 h-4" /> },
  { to: '/archive', label: 'Archive', subtitle: 'Memory & time', icon: <CalendarClock className="w-4 h-4" /> },
  { to: '/studio', label: 'Studio', subtitle: 'Projects & goals', icon: <Layers className="w-4 h-4" /> },
];

const SECONDARY_NAV: NavItem[] = [
  {
    to: '/observatory',
    label: 'Observatory 3D',
    subtitle: 'Spatial universe',
    icon: <Compass className="w-4 h-4" />,
  },
  {
    to: '/publish',
    label: 'Privacy & Publish',
    subtitle: 'Visibility & export',
    icon: <Globe className="w-4 h-4" />,
  },
  {
    to: '/settings',
    label: 'Preferences',
    subtitle: 'Theme, backup & data',
    icon: <Settings className="w-4 h-4" />,
  },
];

export const AppShell: React.FC = () => {
  const {
    settings,
    updateUserSettings,
    setQuickCaptureOpen,
    setSearchOpen,
    toasts,
    dismissToast,
  } = useUniverse();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const location = useLocation();

  const collapsed = settings.sidebarCollapsed;

  return (
    <div className="min-h-screen flex bg-[var(--bg-void)] text-[var(--text-primary)] paper-grain">
      {/* Desktop & Tablet Sidebar */}
      <aside
        aria-label="Primary universe navigation"
        className={`hidden md:flex flex-col shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] sticky top-0 h-screen transition-[width] duration-200 z-20 ${
          collapsed ? 'w-[74px]' : 'w-[252px]'
        }`}
      >
        {/* Crest */}
        <div className="flex items-center justify-between px-4 h-16 border-b border-[var(--border-subtle)]">
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-editorial text-lg font-medium tracking-wide text-[var(--text-primary)] truncate">
                SOVEREIGNTY
              </div>
              <div className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)] truncate">
                {settings.universeTitle}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => updateUserSettings({ sidebarCollapsed: !collapsed })}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-2 rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-interactive)] cursor-pointer mx-auto"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Search & Capture Triggers */}
        <div className="p-3 space-y-2 border-b border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setQuickCaptureOpen(true)}
            aria-label="Quick capture"
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-[var(--radius-sm)] bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-strong)] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Quick Capture</span>}
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search universe"
            className="w-full flex items-center justify-between gap-2 py-2 px-3 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 shrink-0" />
              {!collapsed && <span>Search...</span>}
            </span>
            {!collapsed && (
              <kbd className="text-[10px] font-mono-tech px-1.5 py-0.5 rounded bg-[var(--bg-interactive)] text-[var(--text-muted)]">
                Ctrl K
              </kbd>
            )}
          </button>
        </div>

        {/* Worlds */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
          <div>
            {!collapsed && (
              <div className="px-2.5 pb-1.5 text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                The Worlds
              </div>
            )}
            <ul className="space-y-1">
              {PRIMARY_NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    title={item.label}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-[var(--radius-sm)] text-sm transition-colors ${
                        isActive
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-interactive)]'
                      }`
                    }
                  >
                    <span className="shrink-0">{item.icon}</span>
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            {!collapsed && (
              <div className="px-2.5 pb-1.5 text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Observatory &amp; Craft
              </div>
            )}
            <ul className="space-y-1">
              {SECONDARY_NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    title={item.label}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-[var(--radius-sm)] text-sm transition-colors ${
                        isActive
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-strong)] font-medium'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-interactive)]'
                      }`
                    }
                  >
                    <span className="shrink-0">{item.icon}</span>
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        {/* Local-first status badge */}
        {!collapsed && (
          <div className="p-3 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--status-success)]" />
              <span>Local-First · On Device</span>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Header */}
        <header className="md:hidden sticky top-0 z-20 flex items-center justify-between gap-2 px-4 h-14 bg-[var(--bg-glass)] backdrop-blur-md border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 -ml-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-editorial text-lg font-medium tracking-wide truncate">
              SOVEREIGNTY
            </span>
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

        {/* Page Outlet */}
        <main className="flex-1 min-w-0 pb-24 md:pb-8">
          <Outlet key={location.pathname} />
        </main>

        {/* Mobile Bottom Thumb Navigation */}
        <nav
          aria-label="Mobile quick navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-20 bg-[var(--bg-glass)] backdrop-blur-md border-t border-[var(--border-subtle)] px-1 pb-[env(safe-area-inset-bottom)]"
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
                      isActive ? 'text-[var(--accent-strong)] font-medium' : 'text-[var(--text-secondary)]'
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
                <span>Worlds</span>
              </button>
            </li>
          </ul>
        </nav>
      </div>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileDrawerOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/60 flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false);
          }}
        >
          <div className="w-72 max-w-[85vw] bg-[var(--bg-surface)] h-full border-r border-[var(--border-medium)] flex flex-col p-4 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
              <div>
                <div className="font-editorial text-xl font-medium">SOVEREIGNTY</div>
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
                  The Five Worlds
                </div>
                <ul className="space-y-1">
                  {PRIMARY_NAV.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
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

              <div>
                <div className="px-2 pb-1.5 text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                  Observatory &amp; Governance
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
