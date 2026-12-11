import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Sovereignty ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-void)] text-[var(--text-primary)]">
          <div className="max-w-md w-full rounded-[var(--radius-lg)] border border-[var(--border-medium)] bg-[var(--bg-surface)] p-6 text-center shadow-[var(--shadow-ambient)]">
            <div className="w-12 h-12 mx-auto rounded-full bg-[var(--status-danger)]/15 text-[var(--status-danger)] flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-editorial text-2xl font-medium">A quiet interruption</h1>
            <p className="text-sm text-[var(--text-secondary)] mt-2">
              Your local IndexedDB data remains safe on this device. Reload the view to continue.
            </p>
            <p className="text-xs font-mono-tech text-[var(--text-muted)] mt-3 bg-[var(--bg-void)] p-2.5 rounded-[var(--radius-xs)] break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-sm)] bg-[var(--accent)] text-[var(--accent-contrast)] text-sm font-medium cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Restore View
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
