import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommandPalette } from '../components/common/CommandPalette';
import { cloudService } from '../services/cloudService';
import type { UnifiedFileItem } from '../types/cloudx';

const MOCK_FILE: UnifiedFileItem = {
  id: 'db-f1',
  name: 'budget.xlsx',
  mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  size: 1500,
  isFolder: false,
  modifiedAt: '2026-12-08T10:00:00.000Z',
  providerKey: 'dropbox',
  providerLabel: 'Dropbox',
  category: 'docs',
};

function renderPalette(onClose = vi.fn()) {
  render(
    <MemoryRouter initialEntries={['/']}>
      <CommandPalette open onClose={onClose} />
      <Routes>
        <Route path="/" element={<div>overview route</div>} />
        <Route path="/analytics" element={<div>analytics route</div>} />
        <Route path="/files" element={<div>files route</div>} />
      </Routes>
    </MemoryRouter>
  );
  return onClose;
}

describe('CommandPalette', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('filters pages and navigates on Enter', async () => {
    vi.spyOn(cloudService, 'listUnifiedFiles').mockResolvedValue({
      items: [],
      totalItems: 0,
      page: 1,
      pageSize: 5,
      totalPages: 1,
      connectedProviders: [],
      providerErrors: [],
    });

    renderPalette();

    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'anal' } });

    expect(await screen.findByRole('option', { name: /analytics/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /ask cloudx intelligence/i })).toBeInTheDocument();

    fireEvent.keyDown(input, { key: 'Enter' });

    expect(await screen.findByText('analytics route')).toBeInTheDocument();
  });

  it('lists cross-provider file matches and opens them in Files', async () => {
    vi.spyOn(cloudService, 'listUnifiedFiles').mockResolvedValue({
      items: [MOCK_FILE],
      totalItems: 1,
      page: 1,
      pageSize: 5,
      totalPages: 1,
      connectedProviders: ['dropbox'],
      providerErrors: [],
    });

    const onClose = renderPalette();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'budget' } });

    const fileOption = await screen.findByRole('option', { name: /budget\.xlsx/i });
    expect(fileOption.textContent).toContain('Dropbox');

    fireEvent.mouseDown(fileOption);

    expect(await screen.findByText('files route')).toBeInTheDocument();
    expect(onClose).toHaveBeenCalled();
  });

  it('closes on Escape', () => {
    vi.spyOn(cloudService, 'listUnifiedFiles').mockResolvedValue({
      items: [],
      totalItems: 0,
      page: 1,
      pageSize: 5,
      totalPages: 1,
      connectedProviders: [],
      providerErrors: [],
    });

    const onClose = renderPalette();
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });

    expect(onClose).toHaveBeenCalled();
  });
});
