import { describe, expect, it } from 'vitest';
import { maxInlinePreviewBytes, resolvePreviewKind } from '../utils/filePreview';

describe('File preview capability resolution', () => {
  it('classifies by mime type first', () => {
    expect(resolvePreviewKind('image/png', 'shot.png')).toBe('image');
    expect(resolvePreviewKind('video/mp4', 'clip.mp4')).toBe('video');
    expect(resolvePreviewKind('audio/mpeg', 'track.mp3')).toBe('audio');
    expect(resolvePreviewKind('application/pdf', 'report.pdf')).toBe('pdf');
    expect(resolvePreviewKind('text/plain', 'notes.txt')).toBe('text');
    expect(resolvePreviewKind('application/zip', 'archive.zip')).toBe('none');
  });

  it('falls back to the file extension for octet-stream providers', () => {
    expect(resolvePreviewKind('application/octet-stream', 'movie.mp4')).toBe('video');
    expect(resolvePreviewKind('application/octet-stream', 'manual.PDF')).toBe('pdf');
    expect(resolvePreviewKind('application/octet-stream', 'README.md')).toBe('text');
    expect(resolvePreviewKind('', 'song.mp3')).toBe('audio');
  });

  it('keeps larger ceilings for media than for small documents', () => {
    expect(maxInlinePreviewBytes('video')).toBeGreaterThan(maxInlinePreviewBytes('image'));
    expect(maxInlinePreviewBytes('pdf')).toBeGreaterThan(maxInlinePreviewBytes('text'));
    expect(maxInlinePreviewBytes('none')).toBe(maxInlinePreviewBytes('image'));
  });
});
