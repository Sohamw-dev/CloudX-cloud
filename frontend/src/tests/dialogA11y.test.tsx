import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DeleteConfirmModal, FilePreviewDetailsModal } from '../components/files/FileActionModals';

describe('Dialog keyboard accessibility', () => {
  it('closes the preview dialog on Escape', () => {
    const onClose = vi.fn();
    render(
      <FilePreviewDetailsModal
        target={{
          id: 'file-1',
          name: 'report.pdf',
          size: 2048,
          mimeType: 'application/pdf',
          modifiedAt: new Date().toISOString(),
        }}
        onClose={onClose}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes the delete confirmation on Escape and keeps focus inside', () => {
    const onClose = vi.fn();
    render(
      <DeleteConfirmModal
        isOpen
        fileName="notes.txt"
        providerKey="google_drive"
        onClose={onClose}
        onConfirm={async () => {}}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
