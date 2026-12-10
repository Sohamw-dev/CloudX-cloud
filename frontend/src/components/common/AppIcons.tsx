import type { ReactNode } from 'react';

type TileSize = 'xs' | 'sm' | 'md' | 'lg';

const TILE_SIZES: Record<TileSize, string> = {
  xs: 'h-6 w-6',
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-11 w-11',
};

/**
 * Glossy dark obsidian squircle/tile container matching the macOS dark icon set.
 */
export function AppIconTile({
  children,
  size = 'md',
  active = false,
  className = '',
}: {
  children: ReactNode;
  size?: TileSize;
  active?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-md border transition ${TILE_SIZES[size]} ${
        active
          ? 'border-[#00B8F4]/50 bg-gradient-to-b from-[#1a3357] to-[#0e1b30] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_8px_rgba(0,184,244,0.25)]'
          : 'border-slate-200 bg-gradient-to-b from-slate-50 to-slate-100 shadow-xs dark:border-white/[0.1] dark:bg-gradient-to-b dark:from-[#23262e] dark:to-[#111318] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_2px_6px_rgba(0,0,0,0.45)]'
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function TileOverviewIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3L3.5 10.2V20.5a1 1 0 0 0 1 1h5.2v-6.2h4.6v6.2h5.2a1 1 0 0 0 1-1V10.2L12 3z" fill="#2563eb" />
      <path d="M12 3L3.5 10.2h3.1L12 5.6l5.4 4.6h3.1L12 3z" fill="#00B8F4" />
      <rect x="10" y="14.5" width="4" height="7" rx="0.8" fill="#e0f2fe" />
    </svg>
  );
}

export function TileAiRadarIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#1d4ed8" opacity="0.45" />
      <circle cx="12" cy="12" r="6.5" fill="#2563eb" />
      <path d="M12 3a9 9 0 0 1 6.36 2.64L12 12V3z" fill="#00B8F4" opacity="0.7" />
      <circle cx="12" cy="12" r="3.6" fill="#ffffff" />
      <circle cx="12" cy="12" r="2" fill="#00B8F4" />
    </svg>
  );
}

export function TileFolderIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 6.2A1.7 1.7 0 0 1 4.7 4.5h4.2l1.8 2h8.6A1.7 1.7 0 0 1 21 8.2v2.5H3V6.2z"
        fill="#2563eb"
      />
      <rect x="3" y="8" width="18" height="11.5" rx="1.8" fill="#00B8F4" />
      <path d="M4.5 9h15" stroke="#e0f2fe" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export function TileCloudIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M7.2 18.5h10.2a4.1 4.1 0 0 0 .7-8.1A5.6 5.6 0 0 0 7.4 8.7a4.4 4.4 0 0 0-.2 9.8z"
        fill="#2563eb"
      />
      <path
        d="M8.5 18.5h8.9a4.1 4.1 0 0 0 3.4-6.3 4.8 4.8 0 0 0-7.6-1.1 3.6 3.6 0 0 0-4.7 7.4z"
        fill="#00B8F4"
      />
    </svg>
  );
}

export function TileSharedUsersIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="12" r="8" fill="#1e293b" />
      <circle cx="10" cy="9.2" r="2.6" fill="#e2e8f0" />
      <path d="M5.6 16.6a4.8 4.8 0 0 1 8.8 0" fill="#cbd5e1" />
      <rect x="19" y="5" width="2.2" height="4.2" rx="0.6" fill="#00B8F4" />
      <rect x="19" y="10" width="2.2" height="4.2" rx="0.6" fill="#2563eb" />
      <rect x="19" y="15" width="2.2" height="4.2" rx="0.6" fill="#60a5fa" />
    </svg>
  );
}

export function TileRecentListIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="5.5" cy="6.5" r="2" fill="#00B8F4" />
      <circle cx="5.5" cy="12" r="2" fill="#2563eb" />
      <circle cx="5.5" cy="17.5" r="2" fill="#93c5fd" />
      <rect x="9.5" y="5.7" width="11" height="1.6" rx="0.8" fill="#cbd5e1" />
      <rect x="9.5" y="11.2" width="11" height="1.6" rx="0.8" fill="#94a3b8" />
      <rect x="9.5" y="16.7" width="11" height="1.6" rx="0.8" fill="#64748b" />
    </svg>
  );
}

export function TileStarredIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.8l2.7 5.6 6.2.9-4.5 4.4 1.1 6.2L12 17l-5.5 2.9 1.1-6.2-4.5-4.4 6.2-.9L12 2.8z"
        fill="#2563eb"
      />
      <path d="M12 2.8l2.7 5.6 6.2.9-4.5 4.4 1.1 6.2L12 17V2.8z" fill="#00B8F4" />
    </svg>
  );
}

export function TileAnalyticsBarIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="11" width="4" height="6.5" rx="1" fill="#2563eb" />
      <rect x="10" y="5" width="4" height="12.5" rx="1" fill="#00B8F4" />
      <rect x="16" y="8" width="4" height="9.5" rx="1" fill="#60a5fa" />
      <rect x="3.5" y="19" width="17" height="1.8" rx="0.9" fill="#00B8F4" />
    </svg>
  );
}

export function TileDocsNoteIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="3.5" width="16" height="17" rx="2.2" fill="#1e293b" />
      <path d="M4 5.7A2.2 2.2 0 0 1 6.2 3.5h11.6A2.2 2.2 0 0 1 20 5.7V8H4V5.7z" fill="#00B8F4" />
      <rect x="6.5" y="11" width="11" height="1.4" rx="0.7" fill="#cbd5e1" />
      <rect x="6.5" y="14.2" width="11" height="1.4" rx="0.7" fill="#94a3b8" />
      <rect x="6.5" y="17.4" width="7.5" height="1.4" rx="0.7" fill="#64748b" />
    </svg>
  );
}

export function TileArchitecturePulseIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2.2" fill="#1e293b" opacity="0.6" />
      <path
        d="M4.5 13h3.2l2.1-5.2 3.8 8.4 2.4-4.7h3.5"
        stroke="#00B8F4"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19.5" cy="11.5" r="1.7" fill="#ffffff" />
    </svg>
  );
}

export function TileImagesPetalIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <ellipse cx="12" cy="6.2" rx="2.3" ry="3.8" fill="#00B8F4" />
      <ellipse cx="12" cy="17.8" rx="2.3" ry="3.8" fill="#2563eb" />
      <ellipse cx="6.2" cy="12" rx="3.8" ry="2.3" fill="#60a5fa" />
      <ellipse cx="17.8" cy="12" rx="3.8" ry="2.3" fill="#93c5fd" />
      <ellipse cx="7.9" cy="7.9" rx="2.2" ry="3.4" transform="rotate(-45 7.9 7.9)" fill="#38bdf8" />
      <ellipse cx="16.1" cy="16.1" rx="2.2" ry="3.4" transform="rotate(-45 16.1 16.1)" fill="#1d4ed8" />
      <ellipse cx="16.1" cy="7.9" rx="2.2" ry="3.4" transform="rotate(45 16.1 7.9)" fill="#e0f2fe" />
      <ellipse cx="7.9" cy="16.1" rx="2.2" ry="3.4" transform="rotate(45 7.9 16.1)" fill="#3b82f6" />
      <circle cx="12" cy="12" r="2.2" fill="#ffffff" />
    </svg>
  );
}

export function TileVideoDisplayIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="2.8" y="5.5" width="13.2" height="13" rx="2.2" fill="#2563eb" />
      <path d="M16 9.5l5.2-3.1v11.2L16 14.5v-5z" fill="#00B8F4" />
      <circle cx="9.2" cy="12" r="2.4" fill="#e0f2fe" />
    </svg>
  );
}

export function TileAppsGridIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.6" fill="#00B8F4" />
      <rect x="13" y="3.5" width="7.5" height="7.5" rx="1.6" fill="#2563eb" />
      <rect x="3.5" y="13" width="7.5" height="7.5" rx="1.6" fill="#93c5fd" />
      <rect x="13" y="13" width="7.5" height="7.5" rx="1.6" fill="#e0f2fe" />
    </svg>
  );
}

export function TileAudioWaveIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="10" width="2.8" height="7" rx="1.2" fill="#60a5fa" />
      <rect x="8.2" y="5.5" width="2.8" height="13.5" rx="1.2" fill="#00B8F4" />
      <rect x="13" y="8" width="2.8" height="10" rx="1.2" fill="#2563eb" />
      <rect x="17.7" y="4" width="2.8" height="15" rx="1.2" fill="#e0f2fe" />
    </svg>
  );
}

export function TileSecurityLockIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10"
        stroke="#93c5fd"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect x="4.5" y="10" width="15" height="11" rx="2.2" fill="#2563eb" />
      <rect x="4.5" y="10" width="15" height="4.2" rx="1.5" fill="#00B8F4" />
      <circle cx="12" cy="15.5" r="1.6" fill="#ffffff" />
    </svg>
  );
}

export function TileShieldCheckIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 2.8L4.2 6.2v5.6c0 4.9 3.3 8.9 7.8 10 4.5-1.1 7.8-5.1 7.8-10V6.2L12 2.8z" fill="#2563eb" />
      <path d="M12 2.8v19c4.5-1.1 7.8-5.1 7.8-10V6.2L12 2.8z" fill="#00B8F4" opacity="0.8" />
      <path
        d="M8.6 12.2l2.3 2.3 4.6-4.7"
        stroke="#ffffff"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TileLayersAdapterIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 14.5l-8.5-4.3L12 6l8.5 4.2-8.5 4.3z" fill="#2563eb" transform="translate(0 4)" />
      <path d="M12 12l-8.5-4.2L12 3.5l8.5 4.3L12 12z" fill="#00B8F4" transform="translate(0 2)" />
      <path d="M12 10.5L3.5 6.2 12 2l8.5 4.2-8.5 4.3z" fill="#e0f2fe" />
    </svg>
  );
}

export function TilePieStatIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M11 4.2A8.5 8.5 0 1 0 19.8 13H11V4.2z" fill="#2563eb" />
      <path d="M13 3v8.5h8.5A8.5 8.5 0 0 0 13 3z" fill="#00B8F4" />
    </svg>
  );
}

export function TileKeyOAuthIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="8" cy="12" r="4.5" fill="#00B8F4" />
      <circle cx="8" cy="12" r="1.8" fill="#080a0d" />
      <rect x="11.5" y="10.8" width="9.5" height="2.4" rx="1" fill="#2563eb" />
      <rect x="16.5" y="13" width="2" height="3" rx="0.6" fill="#60a5fa" />
      <rect x="19" y="13" width="2" height="2.2" rx="0.6" fill="#60a5fa" />
    </svg>
  );
}

export function TilePlusIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="10.7" y="4" width="2.6" height="16" rx="1.2" fill="#00B8F4" />
      <rect x="4" y="10.7" width="16" height="2.6" rx="1.2" fill="#2563eb" />
      <rect x="10.7" y="10.7" width="2.6" height="2.6" rx="0.6" fill="#e0f2fe" />
    </svg>
  );
}

export function TileSearchLensIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6" stroke="#00B8F4" strokeWidth="2.4" fill="#2563eb" fillOpacity="0.2" />
      <path d="M15.2 15.2l4.6 4.6" stroke="#60a5fa" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function TileSettingsGearIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5l1.9 2.2 2.9-.4.7 2.8 2.6 1.2-.8 2.8 1.5 2.4-2.1 2-.2 2.9-2.8.5-1.7 2.3-2.5-1.4-2.6 1.4-1.7-2.3-2.8-.5-.2-2.9-2.1-2 1.5-2.4-.8-2.8 2.6-1.2.7-2.8 2.9.4L12 2.5z"
        fill="#2563eb"
      />
      <circle cx="12" cy="12" r="4.2" fill="#00B8F4" />
      <circle cx="12" cy="12" r="2" fill="#0b0d11" />
    </svg>
  );
}

export function TileRefreshIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 12a7.5 7.5 0 0 1 12.8-5.3L19.5 9M19.5 4.5V9H15"
        stroke="#00B8F4"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 12a7.5 7.5 0 0 1-12.8 5.3L4.5 15m0 4.5V15H9"
        stroke="#2563eb"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TileUploadIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3.5l5.5 5.5H14v6.5h-4V9H6.5L12 3.5z" fill="#00B8F4" />
      <rect x="4" y="17.5" width="16" height="2.8" rx="1" fill="#2563eb" />
    </svg>
  );
}

export function TileGridIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return <TileAppsGridIcon className={className} />;
}

export function TileListIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return <TileRecentListIcon className={className} />;
}

export function TileSunIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-tile-sun" x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#00B8F4" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="4.8" fill="url(#cx-tile-sun)" />
      <path
        d="M12 2.5v2.2M12 19.3v2.2M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6"
        stroke="url(#cx-tile-sun)"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TileMoonIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-tile-moon" x1="5" y1="3" x2="19" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="55%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <path
        d="M19.5 14.5A8 8 0 0 1 9.5 4.5a7.8 7.8 0 1 0 10 10z"
        fill="url(#cx-tile-moon)"
      />
      <circle cx="17" cy="6.5" r="1.2" fill="#FFFFFF" fillOpacity="0.9" />
    </svg>
  );
}

export function TileAlertIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-tile-alert" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="55%" stopColor="#00B8F4" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
      <path
        d="M10.4 4.1 2.7 17.5A1.9 1.9 0 0 0 4.3 20.3h15.4a1.9 1.9 0 0 0 1.6-2.8L13.6 4.1a1.9 1.9 0 0 0-3.2 0z"
        fill="url(#cx-tile-alert)"
      />
      <rect x="11.1" y="9" width="1.8" height="5.5" rx="0.9" fill="#080A0D" />
      <circle cx="12" cy="17.1" r="1.05" fill="#080A0D" />
    </svg>
  );
}

export function TileSignInIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M14 4h4.2A1.8 1.8 0 0 1 20 5.8v12.4a1.8 1.8 0 0 1-1.8 1.8H14"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M10 16.5 14.5 12 10 7.5M14.2 12H4"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TileSignOutIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-tile-signout" x1="3" y1="4" x2="21" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>
      <path
        d="M10 4H5.8A1.8 1.8 0 0 0 4 5.8v12.4A1.8 1.8 0 0 0 5.8 20H10"
        stroke="url(#cx-tile-signout)"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M15 16.5 19.5 12 15 7.5M19 12H9"
        stroke="url(#cx-tile-signout)"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TileExternalLinkIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-tile-ext" x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>
      <rect x="3.5" y="6.5" width="14" height="14" rx="3" fill="url(#cx-tile-ext)" fillOpacity="0.22" stroke="url(#cx-tile-ext)" strokeWidth="1.6" />
      <path
        d="M13.5 4.5H19.5V10.5M19.2 4.8 10.5 13.5"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
