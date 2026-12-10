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
