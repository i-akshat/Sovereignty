import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { UniverseProvider } from './context/UniverseContext';
import { ErrorBoundary } from './components/shell/ErrorBoundary';
import { AppShell } from './components/shell/AppShell';

const HomePage = React.lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage })),
);
const JournalPage = React.lazy(() =>
  import('./pages/JournalPage').then((m) => ({ default: m.JournalPage })),
);
const LibraryPage = React.lazy(() =>
  import('./pages/LibraryPage').then((m) => ({ default: m.LibraryPage })),
);
const AtlasPage = React.lazy(() =>
  import('./pages/AtlasPage').then((m) => ({ default: m.AtlasPage })),
);
const ArchivePage = React.lazy(() =>
  import('./pages/ArchivePage').then((m) => ({ default: m.ArchivePage })),
);
const StudioPage = React.lazy(() =>
  import('./pages/StudioPage').then((m) => ({ default: m.StudioPage })),
);
const ObservatoryPage = React.lazy(() =>
  import('./pages/ObservatoryPage').then((m) => ({ default: m.ObservatoryPage })),
);
const PublishPage = React.lazy(() =>
  import('./pages/PublishPage').then((m) => ({ default: m.PublishPage })),
);
const SettingsPage = React.lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const VaultPage = React.lazy(() =>
  import('./pages/VaultPage').then((m) => ({ default: m.VaultPage })),
);
const InsightsPage = React.lazy(() =>
  import('./pages/InsightsPage').then((m) => ({ default: m.InsightsPage })),
);
const PublicChroniclePage = React.lazy(() =>
  import('./pages/PublicChroniclePage').then((m) => ({ default: m.PublicChroniclePage })),
);

export function App() {
  const base = import.meta.env.BASE_URL || '/';

  return (
    <ErrorBoundary>
      <UniverseProvider>
        <BrowserRouter basename={base}>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/journal" element={<JournalPage />} />
              <Route path="/journal/:journalId" element={<JournalPage />} />
              <Route path="/library" element={<LibraryPage />} />
              <Route path="/atlas" element={<AtlasPage />} />
              <Route path="/archive" element={<ArchivePage />} />
              <Route path="/studio" element={<StudioPage />} />
              <Route path="/observatory" element={<ObservatoryPage />} />
              <Route path="/publish" element={<PublishPage />} />
              <Route path="/public" element={<PublicChroniclePage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/vault" element={<VaultPage />} />
              <Route path="/insights" element={<InsightsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </UniverseProvider>
    </ErrorBoundary>
  );
}

export default App;
