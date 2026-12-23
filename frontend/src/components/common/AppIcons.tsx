import type { ReactNode } from 'react';

type TileSize = 'xs' | 'sm' | 'md' | 'lg';
type TileVariant = 'nav' | 'tile';

const TILE_SIZES: Record<TileSize, string> = {
  xs: 'h-7 w-7 rounded-md',
  sm: 'h-9 w-9 rounded-lg',
  md: 'h-10 w-10 rounded-lg',
  lg: 'h-12 w-12 rounded-xl',
};

/**
 * Dropbox-inspired monochrome icon wrapper.
 * - `nav`: clean unboxed icon when inactive, soft warm pill (`#ebe8e2`) when active.
 * - `tile`: completely unboxed icon rendering cleanly on the card/surface background.
 */
export function AppIconTile({
  children,
  size = 'md',
  active = false,
  variant = 'tile',
  className = '',
}: {
  children: ReactNode;
  size?: TileSize;
  active?: boolean;
  variant?: TileVariant;
  className?: string;
}) {
  if (variant === 'tile') {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center text-[#1e1919] transition-colors dark:text-slate-100 ${className}`}
      >
        {children}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center transition-colors ${TILE_SIZES[size]} ${
        active
          ? 'bg-[#ebe8e2] text-[#1e1919] dark:bg-white/15 dark:text-white'
          : 'bg-transparent text-[#57534e] group-hover:text-[#1e1919] dark:text-slate-400 dark:group-hover:text-white'
      } ${className}`}
    >
      {children}
    </span>
  );
}

/** Dropbox Home icon (solid ink silhouette when active, clean outline when inactive) */
export function TileOverviewIcon({
  className = 'h-6 w-6',
  active = false,
}: {
  className?: string;
  active?: boolean;
}) {
  if (active) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M12 2.8 3 10.3a.8.8 0 0 0-.3.62V20.2a1 1 0 0 0 1 1h5.6v-5.7a.7.7 0 0 1 .7-.7h4a.7.7 0 0 1 .7.7v5.7h5.6a1 1 0 0 0 1-1v-9.28a.8.8 0 0 0-.3-.62L12 2.8Z"
          fill="currentColor"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 10.6 12 3.3l8.5 7.3V19.8a1 1 0 0 1-1 1h-4.7v-5.6a.6.6 0 0 0-.6-.6H9.8a.6.6 0 0 0-.6.6v5.6H4.5a1 1 0 0 1-1-1v-9.2Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Dropbox Spark / AI compass */
export function TileAiRadarIcon({
  className = 'h-6 w-6',
  active = false,
}: {
  className?: string;
  active?: boolean;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="8.8"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M12 6.8 13.5 10.5 17.2 12l-3.7 1.5L12 17.2l-1.5-3.7L6.8 12l3.7-1.5L12 6.8Z"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Exact Dropbox Folders icon with nested inner folder lines */
export function TileFolderIcon({
  className = 'h-6 w-6',
  active = false,
}: {
  className?: string;
  active?: boolean;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 6.8A1.6 1.6 0 0 1 5.1 5.2h4.1l1.7 2h8A1.6 1.6 0 0 1 20.5 8.8v9.4a1.6 1.6 0 0 1-1.6 1.6H5.1a1.6 1.6 0 0 1-1.6-1.6V6.8Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.14 : 0}
      />
      <path
        d="M6.8 19.6v-5.1a.9.9 0 0 1 .9-.9h8.6a.9.9 0 0 1 .9.9v5.1"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <rect x="9.6" y="16.4" width="4.8" height="3.2" rx="0.5" fill="currentColor" />
    </svg>
  );
}

/** Dropbox Cloud connection outline */
export function TileCloudIcon({
  className = 'h-6 w-6',
  active = false,
}: {
  className?: string;
  active?: boolean;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M7.3 18.6h9.9a4.1 4.1 0 0 0 .85-8.11A5.6 5.6 0 0 0 7.2 8.78 4.4 4.4 0 0 0 7.3 18.6Z"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.15 : 0}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Dropbox Shared with me (dual silhouettes / clean geometric lines) */
export function TileSharedUsersIcon({
  className = 'h-6 w-6',
  active = false,
}: {
  className?: string;
  active?: boolean;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle
        cx="9.5"
        cy="8.5"
        r="3.2"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M3.8 19.2c0-2.9 2.55-5 5.7-5s5.7 2.1 5.7 5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <circle cx="16.8" cy="9.6" r="2.3" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M16.5 14.5c2.2.3 4 1.9 4 4.2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Dropbox Recents clock icon */
export function TileRecentListIcon({
  className = 'h-6 w-6',
  active = false,
}: {
  className?: string;
  active?: boolean;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="8.8"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.14 : 0}
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M12 7.3V12l3.4 2.2"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Dropbox Starred crisp outline/solid star */
export function TileStarredIcon({
  className = 'h-6 w-6',
  active = false,
}: {
  className?: string;
  active?: boolean;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.3l2.65 5.45 6 .88-4.34 4.25 1.03 5.98L12 17.04l-5.34 2.82 1.03-5.98L3.35 9.63l6-.88L12 3.3Z"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Dropbox Analytics bar-metric icon */
export function TileAnalyticsBarIcon({
  className = 'h-6 w-6',
  active = false,
}: {
  className?: string;
  active?: boolean;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="4.2"
        y="12"
        width="3.8"
        height="7.5"
        rx="0.8"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.85"
      />
      <rect
        x="10.1"
        y="4.8"
        width="3.8"
        height="14.7"
        rx="0.8"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.85"
      />
      <rect
        x="16"
        y="8.4"
        width="3.8"
        height="11.1"
        rx="0.8"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.85"
      />
    </svg>
  );
}

/** Dropbox Paper / Docs sheet icon */
export function TileDocsNoteIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.2 3.5h8.1l4 4V19a1.5 1.5 0 0 1-1.5 1.5H6.2A1.5 1.5 0 0 1 4.7 19V5A1.5 1.5 0 0 1 6.2 3.5Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M14 3.6v4.1h4.1" stroke="currentColor" strokeWidth="1.85" strokeLinejoin="round" />
      <path
        d="M8.2 12h7.6M8.2 15.6h5.2"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Exact Dropbox Stacks / Architecture pulse & stacked layers */
export function TileArchitecturePulseIcon({
  className = 'h-6 w-6',
  active = false,
}: {
  className?: string;
  active?: boolean;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.8 4.4 7.8 12 11.8l7.6-4L12 3.8Z"
        fill={active ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinejoin="round"
      />
      <path
        d="M4.4 12 12 16l7.6-4"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.4 16.2 12 20.2l7.6-4"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Dropbox minimalist Photos / Image frame icon */
export function TileImagesPetalIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="3.6"
        y="4.4"
        width="16.8"
        height="15.2"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <circle cx="8.6" cy="9.2" r="1.55" fill="currentColor" />
      <path
        d="m4.2 16.6 4.6-4.4 3.4 3.2 2.9-2.7 4.7 4.4"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Dropbox crisp Video camera / media frame icon */
export function TileVideoDisplayIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="3.2"
        y="6"
        width="12.6"
        height="12"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M15.8 10.1 20.8 7.3v9.4l-5-2.8v-3.8Z"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Dropbox clean 2x2 Apps / Grid tile icon */
export function TileAppsGridIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="6.8" height="6.8" rx="1.4" stroke="currentColor" strokeWidth="1.9" />
      <rect x="13.2" y="4" width="6.8" height="6.8" rx="1.4" stroke="currentColor" strokeWidth="1.9" />
      <rect x="4" y="13.2" width="6.8" height="6.8" rx="1.4" stroke="currentColor" strokeWidth="1.9" />
      <rect x="13.2" y="13.2" width="6.8" height="6.8" rx="1.4" stroke="currentColor" strokeWidth="1.9" />
    </svg>
  );
}

/** Dropbox minimalist Audio waveform bars */
export function TileAudioWaveIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 10.2v3.6M8.3 7v10M12 4.4v15.2M15.7 7.8v8.4M19.5 10.5v3"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Dropbox Security padlock */
export function TileSecurityLockIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M8 10.4V7.6a4 4 0 0 1 8 0v2.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <rect x="4.8" y="10.4" width="14.4" height="10" rx="2" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="12" cy="15.4" r="1.4" fill="currentColor" />
    </svg>
  );
}

/** Dropbox Verified shield checkmark */
export function TileShieldCheckIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.2 4.6 6.4v5.3c0 4.6 3.15 8.4 7.4 9.5 4.25-1.1 7.4-4.9 7.4-9.5V6.4L12 3.2Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="m8.8 12.1 2.2 2.2 4.4-4.5"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Exact Dropbox Stacks icon alias */
export function TileLayersAdapterIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return <TileArchitecturePulseIcon className={className} />;
}

/** Dropbox Storage Pie / Donut icon */
export function TilePieStatIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M11 4.3A7.8 7.8 0 1 0 18.8 13H11V4.3Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 3.3v7.2h7.2a7.2 7.2 0 0 0-7.2-7.2Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Dropbox OAuth Key outline */
export function TileKeyOAuthIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="8.2" cy="12" r="4" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M12.2 12H20.5v2.8M17 12v2.4"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Crisp bold Dropbox "+" symbol */
export function TilePlusIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 4.5v15M4.5 12h15"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Clean Dropbox Search magnifier */
export function TileSearchLensIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="10.8" cy="10.8" r="6.3" stroke="currentColor" strokeWidth="1.95" />
      <path d="m15.6 15.6 4.4 4.4" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

/** Clean Dropbox Settings Gear */
export function TileSettingsGearIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.51 1.08H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Crisp dual refresh arrows */
export function TileRefreshIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.6 12a7.4 7.4 0 0 1 12.6-5.2L19.4 9M19.4 4.6V9H15"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.4 12a7.4 7.4 0 0 1-12.6 5.2L4.6 15m0 4.4V15H9"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Crisp Dropbox Upload arrow & tray */
export function TileUploadIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 15.5V4.5m0 0-4.3 4.3M12 4.5l4.3 4.3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TileGridIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return <TileAppsGridIcon className={className} />;
}

export function TileListIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M8.5 6.5h11.5M8.5 12h11.5M8.5 17.5h11.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="4.8" cy="6.5" r="1.2" fill="currentColor" />
      <circle cx="4.8" cy="12" r="1.2" fill="currentColor" />
      <circle cx="4.8" cy="17.5" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function TileSunIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="4.3" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M12 2.8v2.1M12 19.1v2.1M5.5 5.5l1.5 1.5M17 17l1.5 1.5M2.8 12h2.1M19.1 12h2.1M5.5 18.5 7 17M17 7l1.5-1.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TileMoonIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M19.4 14.3A7.8 7.8 0 0 1 9.7 4.6a7.6 7.6 0 1 0 9.7 9.7Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TileAlertIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M10.5 4.2 3.1 17.3A1.7 1.7 0 0 0 4.6 19.8h14.8a1.7 1.7 0 0 0 1.5-2.5L13.5 4.2a1.7 1.7 0 0 0-3 0Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M12 9.4v4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="16.7" r="1" fill="currentColor" />
    </svg>
  );
}

export function TileSignInIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M14 4.2h4.1A1.7 1.7 0 0 1 19.8 6v12a1.7 1.7 0 0 1-1.7 1.8H14"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
      />
      <path
        d="M10.2 16.3 14.5 12l-4.3-4.3M14.2 12H4.2"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TileSignOutIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M10 4.2H5.9A1.7 1.7 0 0 0 4.2 6v12a1.7 1.7 0 0 0 1.7 1.8H10"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
      />
      <path
        d="m14.8 16.3 4.4-4.3-4.4-4.3M19 12H9"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TileExternalLinkIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M14 4.5h5.5V10M19.2 4.8 11 13"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18 14v4.1a1.6 1.6 0 0 1-1.6 1.6H5.9a1.6 1.6 0 0 1-1.6-1.6V7.6A1.6 1.6 0 0 1 5.9 6H10"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}
