import type { ReactNode } from 'react';
import { cn } from '@manacommunityapp/ui-kit';

export type SportsIconName =
  | 'trophy'
  | 'scoreboard'
  | 'live'
  | 'gavel'
  | 'users'
  | 'shield'
  | 'calendar'
  | 'sparkles'
  | 'chevronRight'
  | 'refresh'
  | 'badge'
  | 'check'
  | 'share'
  | 'undo'
  | 'camera'
  | 'lock'
  | 'wellness'
  | 'verified'
  | 'userCheck';

export function SportsIcon({
  name,
  className = 'h-5 w-5',
}: {
  name: SportsIconName;
  className?: string;
}) {
  const baseProps = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: cn('shrink-0', className),
  };

  switch (name) {
    case 'trophy':
      return (
        <svg {...baseProps}>
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2z" />
        </svg>
      );
    case 'scoreboard':
      return (
        <svg {...baseProps}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <line x1="12" y1="4" x2="12" y2="20" />
          <path d="M7 10h2v4H7z" />
          <path d="M15 10h2v4h-2z" />
        </svg>
      );
    case 'live':
      return (
        <svg {...baseProps}>
          <polygon points="23 7 16 12 23 17 23 7" />
          <rect x="1" y="5" width="15" height="14" rx="2" />
        </svg>
      );
    case 'gavel':
      return (
        <svg {...baseProps}>
          <path d="m14 13-7.5 7.5c-.83.83-2.17.83-3 0 0 0 0 0 0 0a2.12 2.12 0 0 1 0-3L11 10" />
          <path d="m16 16 6-6" />
          <path d="m8 8 6-6" />
          <path d="m9 7 8 8" />
          <path d="m21 11-8-8" />
        </svg>
      );
    case 'users':
      return (
        <svg {...baseProps}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...baseProps}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...baseProps}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case 'sparkles':
      return (
        <svg {...baseProps}>
          <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z" />
        </svg>
      );
    case 'chevronRight':
      return (
        <svg {...baseProps}>
          <polyline points="9 18 15 12 9 6" />
        </svg>
      );
    case 'refresh':
      return (
        <svg {...baseProps}>
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <polyline points="21 3 21 9 15 9" />
        </svg>
      );
    case 'badge':
      return (
        <svg {...baseProps}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <circle cx="9" cy="12" r="2" />
          <line x1="14" y1="10" x2="18" y2="10" />
          <line x1="14" y1="14" x2="18" y2="14" />
        </svg>
      );
    case 'check':
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="9" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'share':
      return (
        <svg {...baseProps}>
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
        </svg>
      );
    case 'undo':
      return (
        <svg {...baseProps}>
          <path d="M3 7v6h6" />
          <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
        </svg>
      );
    case 'camera':
      return (
        <svg {...baseProps}>
          <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
          <circle cx="12" cy="13" r="3" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...baseProps}>
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case 'wellness':
      return (
        <svg {...baseProps}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="M12 8v8" />
          <path d="M8 12h8" />
        </svg>
      );
    case 'verified':
      return (
        <svg {...baseProps}>
          <path d="M12 2l2.4 2.4 3.4-.3 1 3.2 3 1.7-1.1 3.2 1.1 3.2-3 1.7-1 3.2-3.4-.3L12 22l-2.4-2.4-3.4.3-1-3.2-3-1.7 1.1-3.2L2.2 9l3-1.7 1-3.2 3.4.3L12 2z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'userCheck':
      return (
        <svg {...baseProps}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <polyline points="16 11 18 13 22 9" />
        </svg>
      );
  }
}

export type StatusPillTone = 'success' | 'warning' | 'neutral' | 'error' | 'primary';

const PILL_STYLES: Record<StatusPillTone, string> = {
  success: 'bg-[#E6FAF5] text-[#00513B]',
  warning: 'bg-[#FEF3C7] text-[#684000]',
  neutral: 'bg-[#EAEDFF] text-[#434655]',
  error: 'bg-[#FFDAD6] text-[#93000A]',
  primary: 'bg-[#004AC6] text-white',
};

/** Stitch-aligned semantic pill badge pairing tint and ink tokens. */
export function StatusPill({
  tone = 'neutral',
  children,
  className,
  dot = false,
}: {
  tone?: StatusPillTone;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        PILL_STYLES[tone],
        className,
      )}
    >
      {dot ? <span className="h-2 w-2 rounded-full bg-current" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

/** Stitch horizontal underline tab switcher from components/tabs.html. */
export function StitchTabs<T extends string>({
  tabs,
  activeId,
  onChange,
  ariaLabel,
  className,
}: {
  tabs: ReadonlyArray<{ id: T; label: string; count?: number }>;
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('flex flex-wrap items-center gap-1 border-b border-[var(--border)]', className)}
    >
      {tabs.map((tab) => {
        const selected = tab.id === activeId;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={cn(
              'inline-flex items-center gap-2 border-b-2 px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
              selected
                ? 'border-[var(--primary)] text-[var(--primary)]'
                : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]',
            )}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined ? (
              <span className="sports-mono rounded-full bg-[#EAEDFF] px-1.5 py-0.5 text-[11px] font-medium text-[#434655]">
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** Derives up to two uppercase initials for player/user avatars. */
export function initialsOf(name?: string | null): string {
  const parts = (name || 'M').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
