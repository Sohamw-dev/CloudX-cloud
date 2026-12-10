import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { AnalyticsPage } from '../pages/AnalyticsPage';
import { cloudService } from '../services/cloudService';

describe('Phase 4 AnalyticsPage Dashboard', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders live reported quotas, file-type breakdown, largest files, and duplicate review groups', async () => {
    vi.spyOn(cloudService, 'getAnalyticsSummary').mockResolvedValue({
      quotas: [
        {
          providerKey: 'google_drive',
          displayName: 'Google Drive',
          usedBytes: 512 * 1024 * 1024,
          totalBytes: 15 * 1024 * 1024 * 1024,
          availableBytes: 14 * 1024 * 1024 * 1024,
          isEstimated: false,
          reportingStatus: 'reported',
          syncedAt: new Date().toISOString(),
        },
        {
          providerKey: 'icloud',
          displayName: 'iCloud',
          usedBytes: null,
          totalBytes: null,
          availableBytes: null,
          isEstimated: false,
          reportingStatus: 'unavailable',
          syncedAt: new Date().toISOString(),
          note: 'Apple CloudKit restriction',
        },
      ],
      pooled: false,
      totals: {
        connectedCount: 1,
        reportedQuotaCount: 1,
        unavailableQuotaCount: 1,
        reportedUsedBytes: 512 * 1024 * 1024,
        reportedQuotaBytes: 15 * 1024 * 1024 * 1024,
        totalFilesScanned: 4,
      },
      typeBreakdown: [
        { category: 'docs', count: 2, totalBytes: 2048 },
        { category: 'images', count: 1, totalBytes: 10240 },
      ],
      largestFiles: [
        {
          id: 'f1',
          name: 'design-master.png',
          mimeType: 'image/png',
          size: 10240,
          isFolder: false,
          modifiedAt: new Date().toISOString(),
          providerKey: 'google_drive',
          providerLabel: 'Google Drive',
          category: 'images',
        },
      ],
      duplicateGroups: [
        {
          groupKey: 'name:2048:invoice.pdf',
          matchType: 'name_and_size',
          size: 2048,
          files: [
            {
              id: 'gd-1',
              name: 'invoice.pdf',
              mimeType: 'application/pdf',
              size: 2048,
              isFolder: false,
              modifiedAt: new Date().toISOString(),
              providerKey: 'google_drive',
              providerLabel: 'Google Drive',
              category: 'docs',
            },
            {
              id: 'db-1',
              name: 'invoice.pdf',
              mimeType: 'application/pdf',
              size: 2048,
              isFolder: false,
              modifiedAt: new Date().toISOString(),
              providerKey: 'dropbox',
              providerLabel: 'Dropbox',
              category: 'docs',
            },
          ],
        },
      ],
      recentActivity: [
        {
          id: 'act-1',
          action: 'cloud.file.uploaded',
          provider: 'google_drive',
          fileName: 'design-master.png',
          size: 10240,
          status: 'success',
          timestamp: new Date().toISOString(),
        },
      ],
      providerErrors: [],
    });

    render(
      <ThemeProvider initialMode="light">
        <AuthProvider>
          <MemoryRouter initialEntries={['/analytics']}>
            <AnalyticsPage />
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('512 MB / 15 GB')).toBeInTheDocument();
      expect(screen.getAllByText('design-master.png').length).toBeGreaterThan(0);
      expect(screen.getByText(/invoice\.pdf \(2 copies\)/i)).toBeInTheDocument();
      expect(screen.getByText(/cloud\.file\.uploaded/i)).toBeInTheDocument();
    });
  });
});
