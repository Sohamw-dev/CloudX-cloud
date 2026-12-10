import type { ReactNode } from 'react';

type TileSize = 'xs' | 'sm' | 'md' | 'lg';

const TILE_SIZES: Record<TileSize, string> = {
  xs: 'h-6 w-6',
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-11 w-11',
};

/**
 * Glossy dark obsidian tile container matching the macOS dark-mode icon aesthetic.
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
          ? 'border-sky-300 bg-[#e8f0fe] shadow-xs dark:border-sky-400/60 dark:bg-gradient-to-b dark:from-[#232b3b] dark:to-[#11151d] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_10px_rgba(14,165,233,0.28)]'
          : 'border-slate-200/80 bg-[#f8fafd] shadow-xs dark:border-white/[0.11] dark:bg-gradient-to-b dark:from-[#262932] dark:to-[#111318] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_2px_6px_rgba(0,0,0,0.48)]'
      } ${className}`}
    >
      {children}
    </span>
  );
}

/** Royal azure home with warm sunset amber roof & cream doorway */
export function TileOverviewIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-c-home-body" x1="4" y1="9" x2="20" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="cx-c-home-roof" x1="3" y1="3" x2="21" y2="11" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <path d="M12 3.2L3.5 10.4V20a1.3 1.3 0 0 0 1.3 1.3h14.4a1.3 1.3 0 0 0 1.3-1.3v-9.6L12 3.2z" fill="url(#cx-c-home-body)" />
      <path d="M12 2.4L2.6 10.3a1 1 0 0 0 .65 1.75h2L12 6.2l6.75 5.85h2a1 1 0 0 0 .65-1.75L12 2.4z" fill="url(#cx-c-home-roof)" />
      <rect x="9.8" y="13.8" width="4.4" height="7.5" rx="1" fill="#FEF3C7" />
    </svg>
  );
}

/** Apple Find-My style luminous emerald green radar + cobalt center beacon */
export function TileAiRadarIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="cx-c-radar-bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#16A34A" />
          <stop offset="100%" stopColor="#14532D" />
        </radialGradient>
        <linearGradient id="cx-c-radar-sweep" x1="12" y1="2.5" x2="20" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#22C55E" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="9.3" fill="url(#cx-c-radar-bg)" />
      <circle cx="12" cy="12" r="6.4" fill="#22C55E" fillOpacity="0.58" />
      <path d="M12 2.7A9.3 9.3 0 0 1 20.8 9L12 12V2.7z" fill="url(#cx-c-radar-sweep)" />
      <circle cx="12" cy="12" r="3.9" fill="#FFFFFF" />
      <circle cx="12" cy="12" r="2.35" fill="#2563EB" />
    </svg>
  );
}

/** Glossy macOS Finder blue folder */
export function TileFolderIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-c-folder-front" x1="3" y1="8" x2="21" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="55%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <path d="M3 6.2A1.8 1.8 0 0 1 4.8 4.4h4.3l1.7 2h8.4A1.8 1.8 0 0 1 21 8.2v2.4H3V6.2z" fill="#1D4ED8" />
      <rect x="3" y="8" width="18" height="11.6" rx="2" fill="url(#cx-c-folder-front)" />
      <path d="M4.6 9.1h14.8" stroke="#E0F2FE" strokeWidth="1.1" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

/** Multi-tone vibrant sky-blue & violet cloud badge */
export function TileCloudIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-c-cloud" x1="4" y1="6" x2="20" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>
      <path
        d="M7.2 18.6h10.4a4 4 0 0 0 .75-7.93A5.6 5.6 0 0 0 7.4 8.85 4.4 4.4 0 0 0 7.2 18.6z"
        fill="url(#cx-c-cloud)"
      />
      <path
        d="M8.7 13.4c.55-1.55 2.05-2.65 3.85-2.65 1.85 0 3.4 1.25 3.85 2.95"
        stroke="#FFFFFF"
        strokeWidth="1.25"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

/** macOS Contacts-style metallic avatar + blue/orange/green right-side color tabs */
export function TileSharedUsersIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="10.2" cy="12" r="7.8" fill="#3F444E" />
      <circle cx="10.2" cy="9.2" r="2.7" fill="#E2E8F0" />
      <path d="M5.6 16.9a4.9 4.9 0 0 1 9.2 0" fill="#CBD5E1" />
      <rect x="19" y="4.5" width="2.4" height="4.4" rx="0.8" fill="#38BDF8" />
      <rect x="19" y="9.8" width="2.4" height="4.4" rx="0.8" fill="#F97316" />
      <rect x="19" y="15.1" width="2.4" height="4.4" rx="0.8" fill="#22C55E" />
    </svg>
  );
}

/** Apple Reminders-style blue, coral red, and orange dot list */
export function TileRecentListIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="5.5" cy="6.4" r="2.1" fill="#38BDF8" />
      <circle cx="5.5" cy="6.4" r="0.85" fill="#E0F2FE" />
      <circle cx="5.5" cy="12" r="2.1" fill="#EF4444" />
      <circle cx="5.5" cy="12" r="0.85" fill="#FEE2E2" />
      <circle cx="5.5" cy="17.6" r="2.1" fill="#F59E0B" />
      <circle cx="5.5" cy="17.6" r="0.85" fill="#FEF3C7" />
      <rect x="9.6" y="5.7" width="10.8" height="1.45" rx="0.7" fill="#CBD5E1" />
      <rect x="9.6" y="11.3" width="10.8" height="1.45" rx="0.7" fill="#94A3B8" />
      <rect x="9.6" y="16.9" width="10.8" height="1.45" rx="0.7" fill="#64748B" />
    </svg>
  );
}

/** Warm golden-amber glossy star */
export function TileStarredIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-c-star" x1="5" y1="3" x2="19" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.8l2.7 5.6 6.2.9-4.5 4.4 1.1 6.2L12 17l-5.5 2.9 1.1-6.2-4.5-4.4 6.2-.9L12 2.8z"
        fill="url(#cx-c-star)"
      />
    </svg>
  );
}

/** Vivid emerald-green bar chart matching macOS green chart icon */
export function TileAnalyticsBarIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-c-bar" x1="4" y1="4" x2="20" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
      </defs>
      <rect x="4" y="11" width="4.2" height="6.5" rx="1.1" fill="url(#cx-c-bar)" />
      <rect x="9.9" y="4.8" width="4.2" height="12.7" rx="1.1" fill="url(#cx-c-bar)" />
      <rect x="15.8" y="8" width="4.2" height="9.5" rx="1.1" fill="url(#cx-c-bar)" />
      <rect x="3.5" y="19" width="17" height="1.9" rx="0.95" fill="#86EFAC" />
    </svg>
  );
}

/** Apple Notes style golden yellow header + dark charcoal pad */
export function TileDocsNoteIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="3.5" width="16" height="17" rx="2.3" fill="#272A32" />
      <path d="M4 5.8A2.3 2.3 0 0 1 6.3 3.5h11.4A2.3 2.3 0 0 1 20 5.8v2.7H4V5.8z" fill="#FACC15" />
      <path d="M5.5 9.6h13" stroke="#71717A" strokeWidth="1" strokeDasharray="1.2 1.4" />
      <rect x="6.2" y="12" width="11.6" height="1.35" rx="0.65" fill="#A1A1AA" />
      <rect x="6.2" y="15.1" width="11.6" height="1.35" rx="0.65" fill="#71717A" />
      <rect x="6.2" y="18" width="7.2" height="1.25" rx="0.6" fill="#52525B" />
    </svg>
  );
}

/** Teal-mint & amber live system telemetry pulse */
export function TileArchitecturePulseIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2.4" fill="#1B2230" />
      <path
        d="M4.5 13h3.2l2.1-5.2 3.8 8.4 2.4-4.7h3.5"
        stroke="#2DD4BF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19.2" cy="11.5" r="1.8" fill="#FACC15" />
    </svg>
  );
}

/** Apple Photos 8-petal full spectrum rainbow pinwheel */
export function TileImagesPetalIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <ellipse cx="12" cy="6.1" rx="2.3" ry="3.8" fill="#F97316" fillOpacity="0.92" />
      <ellipse cx="16.1" cy="7.9" rx="2.2" ry="3.4" transform="rotate(45 16.1 7.9)" fill="#FACC15" fillOpacity="0.92" />
      <ellipse cx="17.9" cy="12" rx="3.8" ry="2.3" fill="#4ADE80" fillOpacity="0.92" />
      <ellipse cx="16.1" cy="16.1" rx="2.2" ry="3.4" transform="rotate(-45 16.1 16.1)" fill="#2DD4BF" fillOpacity="0.92" />
      <ellipse cx="12" cy="17.9" rx="2.3" ry="3.8" fill="#3B82F6" fillOpacity="0.92" />
      <ellipse cx="7.9" cy="16.1" rx="2.2" ry="3.4" transform="rotate(45 7.9 16.1)" fill="#A855F7" fillOpacity="0.92" />
      <ellipse cx="6.1" cy="12" rx="3.8" ry="2.3" fill="#EC4899" fillOpacity="0.92" />
      <ellipse cx="7.9" cy="7.9" rx="2.2" ry="3.4" transform="rotate(-45 7.9 7.9)" fill="#EF4444" fillOpacity="0.92" />
      <circle cx="12" cy="12" r="2.1" fill="#FFFFFF" />
    </svg>
  );
}

/** Vivid violet-magenta studio video camera */
export function TileVideoDisplayIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-c-vid" x1="3" y1="5" x2="17" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <rect x="2.8" y="5.5" width="13.2" height="13" rx="2.4" fill="url(#cx-c-vid)" />
      <path d="M16 9.5l5.2-3.1v11.2L16 14.5v-5z" fill="#EC4899" />
      <circle cx="9.2" cy="12" r="2.5" fill="#FDF4FF" />
    </svg>
  );
}

/** Four jewel-toned macOS App Grid tiles: coral, sky, emerald, violet */
export function TileAppsGridIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="3.5" width="7.6" height="7.6" rx="1.8" fill="#FB7185" />
      <rect x="12.9" y="3.5" width="7.6" height="7.6" rx="1.8" fill="#38BDF8" />
      <rect x="3.5" y="12.9" width="7.6" height="7.6" rx="1.8" fill="#4ADE80" />
      <rect x="12.9" y="12.9" width="7.6" height="7.6" rx="1.8" fill="#A855F7" />
    </svg>
  );
}

/** Apple Music-style coral-crimson to tangerine audio bars */
export function TileAudioWaveIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="10" width="2.9" height="7.5" rx="1.3" fill="#FB923C" />
      <rect x="8.2" y="5.5" width="2.9" height="13.5" rx="1.3" fill="#F43F5E" />
      <rect x="12.9" y="8" width="2.9" height="10" rx="1.3" fill="#EC4899" />
      <rect x="17.6" y="4" width="2.9" height="15" rx="1.3" fill="#F97316" />
    </svg>
  );
}

/** Warm gold/amber vault padlock */
export function TileSecurityLockIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="4.5" y="10" width="15" height="11" rx="2.3" fill="#D97706" />
      <rect x="4.5" y="10" width="15" height="4.4" rx="1.6" fill="#FBBF24" />
      <circle cx="12" cy="15.8" r="1.65" fill="#FEF3C7" />
    </svg>
  );
}

/** Emerald-teal verified shield */
export function TileShieldCheckIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-c-shield" x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      <path d="M12 2.8L4.2 6.2v5.6c0 4.9 3.3 8.9 7.8 10 4.5-1.1 7.8-5.1 7.8-10V6.2L12 2.8z" fill="url(#cx-c-shield)" />
      <path d="M8.6 12.2l2.3 2.3 4.6-4.7" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Multi-tier cyan, indigo, and amber isometric adapter layers */
export function TileLayersAdapterIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 14.5l-8.5-4.3L12 6l8.5 4.2-8.5 4.3z" fill="#F59E0B" transform="translate(0 4)" />
      <path d="M12 12l-8.5-4.2L12 3.5l8.5 4.3L12 12z" fill="#6366F1" transform="translate(0 2)" />
      <path d="M12 10.5L3.5 6.2 12 2l8.5 4.2-8.5 4.3z" fill="#38BDF8" />
    </svg>
  );
}

/** Multi-color pie stat glyph */
export function TilePieStatIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M11 4.2A8.5 8.5 0 1 0 19.8 13H11V4.2z" fill="#38BDF8" />
      <path d="M13 3v8.5h8.5A8.5 8.5 0 0 0 13 3z" fill="#4ADE80" />
      <path d="M11 13l-5.8 5.8A8.4 8.4 0 0 0 11 21.5V13z" fill="#F59E0B" />
    </svg>
  );
}

/** Amber-gold OAuth key */
export function TileKeyOAuthIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="8" cy="12" r="4.5" fill="#FACC15" />
      <circle cx="8" cy="12" r="1.8" fill="#18181B" />
      <rect x="11.5" y="10.8" width="9.5" height="2.4" rx="1" fill="#F59E0B" />
      <rect x="16.5" y="13" width="2" height="3" rx="0.6" fill="#FBBF24" />
      <rect x="19" y="13" width="2" height="2.2" rx="0.6" fill="#FBBF24" />
    </svg>
  );
}

/** Emerald-cyan "+ New" action symbol */
export function TilePlusIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="10.6" y="4" width="2.8" height="16" rx="1.2" fill="#4ADE80" />
      <rect x="4" y="10.6" width="16" height="2.8" rx="1.2" fill="#38BDF8" />
      <rect x="10.6" y="10.6" width="2.8" height="2.8" rx="0.6" fill="#FFFFFF" />
    </svg>
  );
}

/** Sky-indigo search magnifier */
export function TileSearchLensIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6" stroke="#38BDF8" strokeWidth="2.4" fill="#6366F1" fillOpacity="0.22" />
      <path d="M15.2 15.2l4.6 4.6" stroke="#A855F7" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/** Brushed steel gear with warm amber core */
export function TileSettingsGearIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5l1.9 2.2 2.9-.4.7 2.8 2.6 1.2-.8 2.8 1.5 2.4-2.1 2-.2 2.9-2.8.5-1.7 2.3-2.5-1.4-2.6 1.4-1.7-2.3-2.8-.5-.2-2.9-2.1-2 1.5-2.4-.8-2.8 2.6-1.2.7-2.8 2.9.4L12 2.5z"
        fill="#94A3B8"
      />
      <circle cx="12" cy="12" r="4.3" fill="#F59E0B" />
      <circle cx="12" cy="12" r="2" fill="#0B0D11" />
    </svg>
  );
}

/** Dual emerald-and-sky refresh arrows */
export function TileRefreshIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 12a7.5 7.5 0 0 1 12.8-5.3L19.5 9M19.5 4.5V9H15"
        stroke="#4ADE80"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 12a7.5 7.5 0 0 1-12.8 5.3L4.5 15m0 4.5V15H9"
        stroke="#38BDF8"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Vibrant emerald-to-cyan upload arrow + amber tray */
export function TileUploadIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3.2l5.8 5.6H14v6.6h-4V8.8H6.2L12 3.2z" fill="#4ADE80" />
      <rect x="4" y="17.6" width="16" height="2.8" rx="1" fill="#F59E0B" />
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
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F97316" />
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
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a7.8 7.8 0 1 0 10 10z" fill="url(#cx-tile-moon)" />
      <circle cx="17" cy="6.5" r="1.2" fill="#FDE047" />
    </svg>
  );
}

export function TileAlertIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-tile-alert" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#EF4444" />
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
      <path
        d="M10 4H5.8A1.8 1.8 0 0 0 4 5.8v12.4A1.8 1.8 0 0 0 5.8 20H10"
        stroke="#F97316"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M15 16.5 19.5 12 15 7.5M19 12H9"
        stroke="#FB7185"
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
      <rect
        x="3.5"
        y="6.5"
        width="14"
        height="14"
        rx="3"
        fill="#38BDF8"
        fillOpacity="0.22"
        stroke="#38BDF8"
        strokeWidth="1.6"
      />
      <path
        d="M13.5 4.5H19.5V10.5M19.2 4.8 10.5 13.5"
        stroke="#4ADE80"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
