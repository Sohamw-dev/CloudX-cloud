import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AssistantPage } from '../pages/AssistantPage';
import { assistantService } from '../services/assistantService';
import type { AssistantAnswer } from '../types/cloudx';

const ANSWER: AssistantAnswer = {
  query: 'budget',
  intent: 'search',
  engine: 'local-metadata',
  answer: 'Found 1 file matching "budget" across Dropbox. Closest matches: "budget.xlsx".',
  citations: [
    {
      fileId: 'db-f1',
      fileName: 'budget.xlsx',
      provider: 'dropbox',
      providerLabel: 'Dropbox',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      size: 1500,
      modifiedAt: '2026-12-08T10:00:00.000Z',
      excerpt: 'Dropbox · spreadsheet · 1.5 KB · updated Dec 8, 2026',
      relevanceScore: 155,
    },
  ],
  matchedFileCount: 1,
  scannedProviders: ['dropbox'],
  providerErrors: [],
  suggestions: ['largest files'],
  groundedIn: 'filename_metadata',
  latencyMs: 12,
  generatedAt: '2026-12-11T00:00:00.000Z',
};

function renderAssistantPage(initialEntry = '/assistant') {
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AssistantPage />
    </MemoryRouter>
  );
}

describe('AssistantPage', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('submits a question and renders the cited answer', async () => {
    const querySpy = vi.spyOn(assistantService, 'query').mockResolvedValue(ANSWER);

    renderAssistantPage();

    fireEvent.change(screen.getByLabelText('Ask CloudX'), { target: { value: 'budget' } });
    fireEvent.click(screen.getByRole('button', { name: /^ask$/i }));

    expect(await screen.findByText(/Found 1 file matching/i)).toBeInTheDocument();
    expect(querySpy).toHaveBeenCalledWith({ query: 'budget' });
    expect(screen.getByText('budget.xlsx')).toBeInTheDocument();
    expect(screen.getByText(/Dropbox · spreadsheet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open in files/i })).toBeInTheDocument();
    expect(screen.getByText(/1 file matched/i)).toBeInTheDocument();
  });

  it('auto-runs a query passed through the URL', async () => {
    const querySpy = vi.spyOn(assistantService, 'query').mockResolvedValue(ANSWER);

    renderAssistantPage('/assistant?q=budget');

    expect(await screen.findByText(/Found 1 file matching/i)).toBeInTheDocument();
    expect(querySpy).toHaveBeenCalledWith({ query: 'budget' });
    expect(screen.getByLabelText('Ask CloudX')).toHaveValue('budget');
  });

  it('surfaces backend failures as an alert', async () => {
    vi.spyOn(assistantService, 'query').mockRejectedValue({
      statusCode: 0,
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the CloudX API server.',
      details: null,
    });

    renderAssistantPage();

    fireEvent.change(screen.getByLabelText('Ask CloudX'), { target: { value: 'budget' } });
    fireEvent.click(screen.getByRole('button', { name: /^ask$/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Unable to reach the CloudX API server.');
  });
});
