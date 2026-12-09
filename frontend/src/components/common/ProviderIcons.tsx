import type { ProviderCardKey } from '../../types/cloudx';

export function CloudXLogoMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <span className="inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-400 p-1.5 text-white shadow-[0_6px_20px_-4px_rgba(79,70,229,0.6)]">
      <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
        <rect x="14" y="3" width="4.5" height="4.5" rx="1" transform="rotate(45 14 3)" fill="currentColor" />
        <rect x="9" y="8" width="4.5" height="4.5" rx="1" transform="rotate(45 9 8)" fill="currentColor" />
        <rect x="19" y="8" width="4.5" height="4.5" rx="1" transform="rotate(45 19 8)" fill="currentColor" />
        <rect x="4" y="13" width="4.5" height="4.5" rx="1" transform="rotate(45 4 13)" fill="currentColor" />
        <rect x="14" y="13" width="4.5" height="4.5" rx="1" transform="rotate(45 14 13)" fill="currentColor" />
        <rect x="24" y="13" width="4.5" height="4.5" rx="1" transform="rotate(45 24 13)" fill="currentColor" />
        <rect x="9" y="18" width="4.5" height="4.5" rx="1" transform="rotate(45 9 18)" fill="currentColor" />
        <rect x="19" y="18" width="4.5" height="4.5" rx="1" transform="rotate(45 19 18)" fill="currentColor" />
        <rect x="14" y="23" width="4.5" height="4.5" rx="1" transform="rotate(45 14 23)" fill="currentColor" />
      </svg>
    </span>
  );
}

export function DropboxIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M7.5 3.5L2 7l5.5 3.5L12 7 7.5 3.5zm9 0L12 7l4.5 3.5L22 7l-5.5-3.5zM2 14l5.5 3.5L12 14l-4.5-3.5L2 14zm14.5-3.5L12 14l4.5 3.5L22 14l-5.5-3.5zM12 15.2l-4.5 3.3L5.6 17.3v1.4L12 22.5l6.4-3.8v-1.4l-1.9 1.2L12 15.2z" />
    </svg>
  );
}

export function GoogleDriveIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M8.7 3.5h6.6l6.2 10.7H15L8.7 3.5zM7.6 5.4L1.5 16l3.3 5.7 6.1-10.6L7.6 5.4zm2.6 10.6l-3.3 5.7h12.3l3.3-5.7H10.2z" />
    </svg>
  );
}

export function OneDriveIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M10.3 7.5a5.2 5.2 0 0 1 9.8 1.9 3.8 3.8 0 0 1-.4 7.6H6.5a4.5 4.5 0 0 1-.9-8.9A5.2 5.2 0 0 1 10.3 7.5z" />
    </svg>
  );
}

export function CloudCoreIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M6.8 18.5h10.8a4.2 4.2 0 0 0 .8-8.3A5.8 5.8 0 0 0 7.1 8.5a4.6 4.6 0 0 0-.3 10z" />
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
    default:
      return <CloudCoreIcon className={className} />;
  }
}
