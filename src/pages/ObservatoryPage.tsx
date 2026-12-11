import React, { Suspense, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Compass, EyeOff } from 'lucide-react';
import { db } from '../db/database';
import { useUniverse } from '../context/UniverseContext';
import { Badge, Button, Card } from '../components/ui/Primitives';
import type { SpatialSelection } from '../components/spatial/ObservatoryScene';

const LazyObservatoryScene = React.lazy(
  () => import('../components/spatial/ObservatoryScene'),
);

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('webgl2')),
    );
  } catch {
    return false;
  }
}

export const ObservatoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { settings, updateUserSettings } = useUniverse();

  const journals = useLiveQuery(() => db.journals.filter((j) => !j.archived).toArray(), []) ?? [];
  const entries = useLiveQuery(() => db.entries.filter((e) => !e.archived).toArray(), []) ?? [];
  const docs = useLiveQuery(() => db.docs.filter((d) => !d.archived).toArray(), []) ?? [];
  const projects =
    useLiveQuery(() => db.projects.filter((p) => p.status !== 'archived').toArray(), []) ?? [];

  const [selected, setSelected] = useState<SpatialSelection | null>(null);
  const webglAvailable = useMemo(() => hasWebGL(), []);

  const entryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const e of entries) {
      counts[e.journalId] = (counts[e.journalId] ?? 0) + 1;
    }
    return counts;
  }, [entries]);

  const show3D = settings.enable3D && webglAvailable;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <div className="text-xs uppercase tracking-[0.16em] text-[var(--accent-strong)]">
            Spatial Observatory
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium mt-1">
            The Architectural Orrery
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Orbit your living journal volumes, library crystals, and studio projects. Click any object to inspect and enter it.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => updateUserSettings({ enable3D: !settings.enable3D })}
        >
          {settings.enable3D ? (
            <>
              <EyeOff className="w-3.5 h-3.5" />
              Switch to 2D Index
            </>
          ) : (
            <>
              <Compass className="w-3.5 h-3.5" />
              Enable 3D Scene
            </>
          )}
        </Button>
      </div>

      {show3D ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 h-[420px] sm:h-[520px] rounded-[var(--radius-lg)] border border-[var(--border-medium)] overflow-hidden relative bg-[var(--bg-void)]">
            <Suspense
              fallback={
                <div className="w-full h-full flex flex-col items-center justify-center text-sm text-[var(--text-secondary)] gap-2">
                  <Compass className="w-6 h-6 text-[var(--accent)] animate-spin" />
                  <span>Illuminating observatory...</span>
                </div>
              }
            >
              <LazyObservatoryScene
                journals={journals}
                docs={docs}
                projects={projects}
                entryCounts={entryCounts}
                reducedMotion={settings.reducedMotion}
                theme={settings.theme}
                onSelect={setSelected}
              />
            </Suspense>

            <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-full bg-[var(--bg-glass)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] pointer-events-none">
              Drag to orbit · Scroll or pinch to zoom · Click any volume or crystal
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <Card className="p-5">
              {selected ? (
                <div className="space-y-3">
                  <Badge tone="accent">{selected.subtitle}</Badge>
                  <h2 className="font-editorial text-2xl font-medium">{selected.title}</h2>
                  <Button
                    variant="primary"
                    className="w-full"
                    onClick={() => navigate(selected.route)}
                  >
                    Open in World <ArrowUpRight className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <div className="space-y-2 py-4 text-center">
                  <Compass className="w-6 h-6 mx-auto text-[var(--accent)]" />
                  <h2 className="font-editorial text-xl font-medium">Spatial Inspector</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Select any orbiting journal volume or knowledge node in the 3D scene, or pick directly below.
                  </p>
                </div>
              )}
            </Card>

            <Card className="p-4 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Quick World Jump
              </div>
              {journals.map((j) => (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => navigate(`/journal/${j.id}`)}
                  className="w-full text-left px-3 py-2 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] hover:bg-[var(--bg-interactive)] text-xs flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: j.accentColor }}
                    />
                    {j.name}
                  </span>
                  <span className="text-[var(--text-muted)]">{entryCounts[j.id] ?? 0}</span>
                </button>
              ))}
            </Card>
          </aside>
        </div>
      ) : (
        /* Graceful Non-3D / WebGL Unavailable Fallback */
        <div className="space-y-4">
          <div className="p-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)]">
            {!webglAvailable
              ? 'WebGL is unavailable on this device or browser context. Showing the accessible 2D Spatial Index.'
              : '3D Spatial Scene is disabled in your preferences. Showing the accessible 2D Spatial Index.'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {journals.map((j) => (
              <Card
                key={j.id}
                onClick={() => navigate(`/journal/${j.id}`)}
                className="p-4"
              >
                <Badge tone="accent">Journal Volume</Badge>
                <div className="font-editorial text-xl font-medium mt-2">{j.name}</div>
                <div className="text-xs text-[var(--text-muted)] mt-1">
                  {entryCounts[j.id] ?? 0} entries
                </div>
              </Card>
            ))}
            {docs.slice(0, 6).map((d) => (
              <Card
                key={d.id}
                onClick={() => navigate(`/library?doc=${d.id}`)}
                className="p-4"
              >
                <Badge>Library · {d.kind}</Badge>
                <div className="font-editorial text-lg font-medium mt-2">{d.title}</div>
              </Card>
            ))}
            {projects.slice(0, 3).map((p) => (
              <Card
                key={p.id}
                onClick={() => navigate(`/studio?project=${p.id}`)}
                className="p-4"
              >
                <Badge tone="success">Project · {p.status}</Badge>
                <div className="font-editorial text-lg font-medium mt-2">{p.title}</div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
