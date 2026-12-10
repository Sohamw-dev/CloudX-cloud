import type { ProviderCardKey } from '../../types/cloudx';

export function CloudXLogoMark({ className = 'h-16 w-16' }: { className?: string }) {
  return (
    <svg
      viewBox="4 2 56 60"
      fill="none"
      className={`${className} text-slate-900 dark:text-white`}
      aria-hidden="true"
    >
      <rect x="26.75" y="5.75" width="10.5" height="10.5" rx="2.8" transform="rotate(45 32 11)" fill="currentColor" />
      <rect x="26.75" y="26.75" width="10.5" height="10.5" rx="2.8" transform="rotate(45 32 32)" fill="currentColor" />
      <rect x="26.75" y="47.75" width="10.5" height="10.5" rx="2.8" transform="rotate(45 32 53)" fill="currentColor" />
      <rect x="8.5" y="17.25" width="20" height="10.5" rx="3" transform="rotate(-45 18.5 22.5)" fill="currentColor" />
      <rect x="35.5" y="17.25" width="20" height="10.5" rx="3" transform="rotate(45 45.5 22.5)" fill="currentColor" />
      <rect x="8.5" y="36.25" width="20" height="10.5" rx="3" transform="rotate(45 18.5 41.5)" fill="currentColor" />
      <rect x="35.5" y="36.25" width="20" height="10.5" rx="3" transform="rotate(-45 45.5 41.5)" fill="currentColor" />
    </svg>
  );
}

export function CloudXBrandLockup({
  iconClassName = 'h-12 w-12',
  textClassName = 'text-3xl',
}: {
  iconClassName?: string;
  textClassName?: string;
}) {
  return (
    <span className="inline-flex items-center gap-3 select-none">
      <CloudXLogoMark className={iconClassName} />
      <span className={`font-bold tracking-tight text-slate-900 dark:text-white ${textClassName}`}>
        Cloud<span className="text-[#00B8F4]">X</span>
      </span>
    </span>
  );
}

/**
 * Dropbox geometric 5-diamond mark styled in crisp blue & cyan.
 */
export function DropboxIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M7.5 3.2L2 6.8l5.5 3.6L12 6.8 7.5 3.2z" fill="#2563eb" />
      <path d="M16.5 3.2L12 6.8l4.5 3.6L22 6.8l-5.5-3.6z" fill="#00B8F4" />
      <path d="M2 14l5.5 3.6L12 14l-4.5-3.6L2 14z" fill="#00B8F4" />
      <path d="M16.5 10.4L12 14l4.5 3.6L22 14l-5.5-3.6z" fill="#2563eb" />
      <path d="M12 15.3l-4.5 3.1-1.9-1.2v1.3L12 22l6.4-3.5v-1.3l-1.9 1.2-4.5-3.1z" fill="#60a5fa" />
    </svg>
  );
}

/**
 * Google Drive folded-ribbon triangle mark in CloudX blue/cyan/ice tones.
 */
export function GoogleDriveIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Right ribbon */}
      <path d="M9.1 3.5h5.8l7.3 12.6H16.4L9.1 3.5z" fill="#00B8F4" />
      {/* Left ribbon */}
      <path d="M8.5 4.4L1.8 16l2.9 5 6.7-11.6L8.5 4.4z" fill="#2563eb" />
      {/* Bottom ribbon */}
      <path d="M7.8 16.5l-2.9 5h14.4l2.9-5H7.8z" fill="#93c5fd" />
      {/* Fold shadow facets */}
      <path d="M15 16.5h7.2l-2.9 5H15v-5z" fill="#3b82f6" />
    </svg>
  );
}

/**
 * Microsoft OneDrive layered overlapping dual-cloud mark in deep royal blue & cyan.
 */
export function OneDriveIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Rear left cloud */}
      <path
        d="M9.7 7.2a5.1 5.1 0 0 1 9.4 1.6 3.5 3.5 0 0 1-.2 7H6.2a4.1 4.1 0 0 1-.8-8.1 5.1 5.1 0 0 1 4.3-.5z"
        fill="#1d4ed8"
      />
      {/* Front right layered wave */}
      <path
        d="M14.8 10.2a4.3 4.3 0 0 1 4.1 2.9 3.2 3.2 0 0 1 .1 6.3H8.1a3.4 3.4 0 0 1-.4-6.8 4.3 4.3 0 0 1 7.1-2.4z"
        fill="#00B8F4"
      />
    </svg>
  );
}

/**
 * Apple iCloud sleek dual-tone cloud mark in CloudX blue & ice tones.
 */
export function ICloudIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.8 18.8h10.8a4.2 4.2 0 0 0 .8-8.3A5.8 5.8 0 0 0 7.1 8.8a4.6 4.6 0 0 0-.3 10z"
        fill="#00B8F4"
      />
      <path
        d="M8.1 18.8h9.5a4.2 4.2 0 0 0 3.7-6.1 4.6 4.6 0 0 0-7.2-1.2 3.8 3.8 0 0 0-6 7.3z"
        fill="#93c5fd"
        opacity="0.85"
      />
    </svg>
  );
}

export function ProviderBrandIcon({
  providerKey,
  className,
}: {
  providerKey: ProviderCardKey;
  className?: string;
}) {
  switch (providerKey) {
    case 'dropbox':
      return <DropboxIcon className={className} />;
    case 'google_drive':
      return <GoogleDriveIcon className={className} />;
    case 'onedrive':
      return <OneDriveIcon className={className} />;
    case 'icloud':
      return <ICloudIcon className={className} />;
  }
}
