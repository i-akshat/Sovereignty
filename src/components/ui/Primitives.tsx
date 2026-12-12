import React, { useEffect } from 'react';
import {
  BookOpen,
  Compass,
  Feather,
  Globe,
  Link2,
  Lock,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { JournalCoverStyle, VisibilityLevel } from '../../types/sovereignty';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...rest
}) => {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium transition-colors rounded-[var(--radius-sm)] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed select-none';
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-strong)] shadow-sm',
    secondary:
      'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-medium)] hover:bg-[var(--bg-interactive)]',
    ghost:
      'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-interactive)]',
    danger:
      'bg-[var(--status-danger)]/15 text-[var(--status-danger)] border border-[var(--status-danger)]/35 hover:bg-[var(--status-danger)]/25',
  };
  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'text-xs px-2.5 py-1.5 min-h-[32px]',
    md: 'text-sm px-3.5 py-2 min-h-[38px]',
    lg: 'text-sm px-5 py-2.5 min-h-[44px]',
  };

  return (
    <button className={`folio-button ${base} ${variants[variant]} ${sizes[size]} ${className}`} {...rest}>
      {children}
    </button>
  );
};

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className = '', onClick }) => {
  const Interactive = onClick ? 'button' : 'div';
  return (
    <Interactive
      onClick={onClick}
      className={`folio-card text-left w-full rounded-[var(--radius-md)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shadow-[var(--shadow-card)] transition-all ${
        onClick
          ? 'cursor-pointer hover:border-[var(--border-strong)] hover:-translate-y-0.5'
          : ''
      } ${className}`}
    >
      {children}
    </Interactive>
  );
};

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger';
  className?: string;
}> = ({ children, tone = 'neutral', className = '' }) => {
  const tones = {
    neutral: 'bg-[var(--bg-interactive)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
    accent: 'bg-[var(--accent-soft)] text-[var(--accent-strong)] border-[var(--accent)]/25',
    success: 'bg-[var(--status-success)]/12 text-[var(--status-success)] border-[var(--status-success)]/25',
    warning: 'bg-[var(--status-warning)]/12 text-[var(--status-warning)] border-[var(--status-warning)]/25',
    danger: 'bg-[var(--status-danger)]/12 text-[var(--status-danger)] border-[var(--status-danger)]/25',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-full border ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export const VisibilityBadge: React.FC<{ visibility: VisibilityLevel }> = ({ visibility }) => {
  const map: Record<
    VisibilityLevel,
    { label: string; icon: React.ReactNode; tone: 'neutral' | 'accent' | 'warning' }
  > = {
    private: { label: 'Private (Local)', icon: <Lock className="w-3 h-3" />, tone: 'neutral' },
    public: { label: 'Public Export Ready', icon: <Globe className="w-3 h-3" />, tone: 'accent' },
    unlisted: { label: 'Unlisted Slug', icon: <Link2 className="w-3 h-3" />, tone: 'warning' },
    shared: { label: 'Shared (Future)', icon: <Users className="w-3 h-3" />, tone: 'neutral' },
    collaborative: {
      label: 'Collaborative (Future)',
      icon: <Users className="w-3 h-3" />,
      tone: 'neutral',
    },
  };
  const cfg = map[visibility];
  return (
    <Badge tone={cfg.tone}>
      {cfg.icon}
      {cfg.label}
    </Badge>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  ariaLabel?: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, ariaLabel, subtitle, maxWidth = 'max-w-xl', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel ?? title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col bg-[var(--bg-surface)] border border-[var(--border-medium)] rounded-t-[var(--radius-xl)] sm:rounded-[var(--radius-lg)] shadow-[var(--shadow-ambient)] overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="font-editorial text-xl font-medium text-[var(--text-primary)]">
              {title}
            </h2>
            {subtitle && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-interactive)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = true,
}) => (
  <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{message}</p>
    <div className="mt-6 flex justify-end gap-2.5">
      <Button variant="ghost" onClick={onClose}>
        Cancel
      </Button>
      <Button
        variant={danger ? 'danger' : 'primary'}
        onClick={() => {
          onConfirm();
          onClose();
        }}
      >
        {confirmLabel}
      </Button>
    </div>
  </Modal>
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="folio-empty flex flex-col items-center justify-center text-center px-6 py-12 rounded-[var(--radius-lg)] border border-dashed border-[var(--border-medium)] bg-[var(--bg-elevated)]/50">
    <div className="folio-empty-mark w-11 h-11 rounded-full bg-[var(--accent-soft)] text-[var(--accent-strong)] flex items-center justify-center mb-3.5">
      {icon ?? <Sparkles className="w-5 h-5" />}
    </div>
    <h3 className="font-editorial text-xl font-medium text-[var(--text-primary)]">{title}</h3>
    <p className="text-sm text-[var(--text-secondary)] max-w-md mt-1.5 leading-relaxed">
      {description}
    </p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

const COVER_STYLES: Record<JournalCoverStyle, { bg: string; spine: string; text: string }> = {
  'obsidian-linen': {
    bg: 'linear-gradient(145deg, #344438 0%, #202a23 100%)',
    spine: '#bd8b6e',
    text: '#f1ede4',
  },
  'parchment-gold': {
    bg: 'linear-gradient(145deg, #e5dfd0 0%, #cfc7b5 100%)',
    spine: '#995e49',
    text: '#292c26',
  },
  'botanical-folio': {
    bg: 'linear-gradient(145deg, #394438 0%, #252d25 100%)',
    spine: '#91a582',
    text: '#edf0e7',
  },
  'midnight-atlas': {
    bg: 'linear-gradient(145deg, #35424a 0%, #232d32 100%)',
    spine: '#84a1b1',
    text: '#edf0ec',
  },
  'terracotta-seal': {
    bg: 'linear-gradient(145deg, #50352e 0%, #35251f 100%)',
    spine: '#c47f69',
    text: '#f3ebe5',
  },
  'slate-observatory': {
    bg: 'linear-gradient(145deg, #413942 0%, #2a272d 100%)',
    spine: '#ae91ad',
    text: '#f1edf0',
  },
};

export function renderJournalIcon(icon: string, className = 'w-4 h-4') {
  switch (icon) {
    case 'compass':
      return <Compass className={className} />;
    case 'feather':
      return <Feather className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    default:
      return <BookOpen className={className} />;
  }
}

export const JournalCover: React.FC<{
  name: string;
  coverStyle: JournalCoverStyle;
  icon: string;
  accentColor: string;
  entryCount?: number;
  compact?: boolean;
}> = ({ name, coverStyle, icon, accentColor, entryCount, compact = false }) => {
  const palette = COVER_STYLES[coverStyle] ?? COVER_STYLES['obsidian-linen'];
  return (
    <div
      className={`journal-cover relative rounded-[var(--radius-md)] overflow-hidden border border-white/12 shadow-[var(--shadow-card)] flex flex-col justify-between ${
        compact ? 'p-4 min-h-[114px]' : 'p-6 min-h-[172px]'
      }`}
      style={{ background: palette.bg, color: palette.text }}
    >
      {/* Book spine binding and fine cover rule */}
      <div
        className="absolute left-0 top-0 bottom-0 w-2.5"
        style={{ backgroundColor: accentColor || palette.spine }}
      />
      <div className="absolute left-3.5 top-0 bottom-0 w-px bg-white/15" />
      {/* Inset embossed border */}
      <div className="absolute inset-2.5 left-5 rounded-[6px] border border-white/10 pointer-events-none" />

      <div className="pl-4 flex items-center justify-between relative z-10">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-white/15 bg-white/8">
          {renderJournalIcon(icon, 'w-4 h-4')}
        </span>
        {typeof entryCount === 'number' && (
          <span className="text-[10px] font-mono-tech uppercase tracking-[0.16em] opacity-75">
            {entryCount} {entryCount === 1 ? 'entry' : 'entries'}
          </span>
        )}
      </div>
      <div className="pl-4 mt-4 relative z-10">
        <div className={`font-display font-medium leading-tight tracking-wide ${compact ? 'text-lg' : 'text-2xl'}`}>
          {name}
        </div>
      </div>
    </div>
  );
};
