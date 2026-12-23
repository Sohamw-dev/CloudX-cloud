export type PreviewKind = 'image' | 'video' | 'audio' | 'pdf' | 'text' | 'none';

const TEXT_FILE_PATTERN = /\.(md|txt|json|csv|ts|tsx|js|jsx|py|log|xml|yml|yaml|html|css)$/i;
const PDF_FILE_PATTERN = /\.pdf$/i;
const IMAGE_FILE_PATTERN = /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i;
const VIDEO_FILE_PATTERN = /\.(mp4|m4v|webm|mov|ogv|mkv)$/i;
const AUDIO_FILE_PATTERN = /\.(mp3|wav|ogg|oga|m4a|aac|flac)$/i;

/**
 * Decides how a file can be rendered inline. The provider mime type is the
 * primary signal; the extension covers providers that report
 * `application/octet-stream` for common media and documents.
 */
export function resolvePreviewKind(mimeType: string, fileName: string): PreviewKind {
  const lower = (mimeType || '').toLowerCase();
  if (lower.startsWith('image/')) return 'image';
  if (lower.startsWith('video/')) return 'video';
  if (lower.startsWith('audio/')) return 'audio';
  if (lower === 'application/pdf') return 'pdf';
  if (lower.startsWith('text/') || lower === 'application/json') return 'text';

  // Providers frequently hand back `application/octet-stream`; trust the extension next.
  if (PDF_FILE_PATTERN.test(fileName)) return 'pdf';
  if (IMAGE_FILE_PATTERN.test(fileName)) return 'image';
  if (VIDEO_FILE_PATTERN.test(fileName)) return 'video';
  if (AUDIO_FILE_PATTERN.test(fileName)) return 'audio';
  if (TEXT_FILE_PATTERN.test(fileName)) return 'text';

  return 'none';
}

/** Inline previews download the whole file, so each kind gets a size ceiling. */
export function maxInlinePreviewBytes(kind: PreviewKind): number {
  if (kind === 'video') return 25 * 1024 * 1024;
  if (kind === 'pdf') return 15 * 1024 * 1024;
  if (kind === 'audio') return 15 * 1024 * 1024;
  return 5 * 1024 * 1024;
}
