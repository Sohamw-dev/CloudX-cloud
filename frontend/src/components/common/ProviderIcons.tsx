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
 * Authentic Dropbox geometric 5-diamond mark.
 */
export function DropboxIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M7.5 3.2L2 6.8l5.5 3.6L12 6.8 7.5 3.2z" fill="#0061FF" />
      <path d="M16.5 3.2L12 6.8l4.5 3.6L22 6.8l-5.5-3.6z" fill="#1D7AFC" />
      <path d="M2 14l5.5 3.6L12 14l-4.5-3.6L2 14z" fill="#0061FF" />
      <path d="M16.5 10.4L12 14l4.5 3.6L22 14l-5.5-3.6z" fill="#2563EB" />
      <path d="M12 15.3l-4.5 3.1-1.9-1.2v1.3L12 22l6.4-3.5v-1.3l-1.9 1.2-4.5-3.1z" fill="#3B82F6" />
    </svg>
  );
}

/**
 * Authentic multicolor Google Drive folded-ribbon emblem (Green, Yellow, Blue, Coral).
 */
export function GoogleDriveIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Right amber-yellow ribbon */}
      <path d="M9.1 3.5h5.8l7.3 12.6H16.4L9.1 3.5z" fill="#FFBA00" />
      {/* Left emerald-green ribbon */}
      <path d="M8.5 4.4L1.8 16l2.9 5 6.7-11.6L8.5 4.4z" fill="#00AC47" />
      {/* Bottom Google blue ribbon */}
      <path d="M7.8 16.5l-2.9 5h14.4l2.9-5H7.8z" fill="#2684FC" />
      {/* Fold shadow & corner accents matching authentic Drive mark */}
      <path d="M4.7 21l3.1-4.5h3.1L8 21H4.7z" fill="#00832D" />
      <path d="M16.4 16.1l2.9 5 2.9-5H16.4z" fill="#EA4335" />
      <path d="M9.1 3.5L12 8.5l2.9-5H9.1z" fill="#0066DA" />
    </svg>
  );
}

/**
 * Microsoft OneDrive layered 4-tone overlapping cloud emblem.
 */
export function OneDriveIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M9.7 7.2a5.1 5.1 0 0 1 9.4 1.6 3.5 3.5 0 0 1-.2 7H6.2a4.1 4.1 0 0 1-.8-8.1 5.1 5.1 0 0 1 4.3-.5z"
        fill="#0364B8"
      />
      <path
        d="M14.8 10.2a4.3 4.3 0 0 1 4.1 2.9 3.2 3.2 0 0 1 .1 6.3H8.1a3.4 3.4 0 0 1-.4-6.8 4.3 4.3 0 0 1 7.1-2.4z"
        fill="#28A8EA"
      />
      <path d="M6.2 15.8h12.7l3 2.5a3.2 3.2 0 0 1-2.9 1.1H8.1a3.4 3.4 0 0 1-1.9-3.6z" fill="#1490DF" />
    </svg>
  );
}

/**
 * Apple iCloud sleek luminous gradient cloud mark.
 */
export function ICloudIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cx-brand-icloud" x1="3" y1="6" x2="21" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="50%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <path
        d="M6.8 18.8h10.8a4.2 4.2 0 0 0 .8-8.3A5.8 5.8 0 0 0 7.1 8.8a4.6 4.6 0 0 0-.3 10z"
        fill="url(#cx-brand-icloud)"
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
