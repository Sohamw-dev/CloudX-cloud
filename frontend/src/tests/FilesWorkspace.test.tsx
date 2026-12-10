import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { FilesPage } from '../pages/FilesPage';
import { cloudService } from '../services/cloudService';

const MOCK_CONNECTIONS = [
  {
    providerKey: 'google_drive' as const,
    displayName: 'Google Drive',
    authProtocol: 'oauth2' as const,
    credentialsConfigured: true,
    connected: true,
    missingEnvKeys: [],
    developerConsoleUrl: 'https://console.cloud.google.com/apis/credentials',
    webPortalUrl: 'https://drive.google.com/drive/my-drive',
    supportsDirectOAuthUpload: true,
  },
  {
    providerKey: 'dropbox' as const,
    displayName: 'Dropbox',
    authProtocol: 'oauth2' as const,
    credentialsConfigured: false,
    connected: false,
    missingEnvKeys: ['DROPBOX_CLIENT_ID', 'DROPBOX_CLIENT_SECRET', 'DROPBOX_REDIRECT_URI'],
    developerConsoleUrl: 'https://www.dropbox.com/developers/apps',
    webPortalUrl: 'https://www.dropbox.com/home',
    supportsDirectOAuthUpload: true,
  },
  {
    providerKey: 'icloud' as const,
    displayName: 'iCloud',
    authProtocol: 'cloudkit' as const,
    credentialsConfigured: false,
    connected: false,
    missingEnvKeys: ['ICLOUD_CONTAINER_ID', 'ICLOUD_API_TOKEN'],
    developerConsoleUrl: 'https://developer.apple.com/icloud/cloudkit/',
    webPortalUrl: 'https://www.icloud.com/iclouddrive/',
    supportsDirectOAuthUpload: false,
    limitationsNote:
      'Use Authorized Destination Folder below to save straight into your synced macOS iCloud Drive folder.',
  },
];

describe('FilesPage Folder Access & Multi-Cloud Upload Workspace', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('loads selected folder files, navigates subfolders, and uploads to connected Google Drive', async () => {
    vi.spyOn(cloudService, 'getConnections').mockResolvedValue(MOCK_CONNECTIONS);
    vi.spyOn(cloudService, 'listCloudFiles').mockResolvedValue([]);
    const uploadSpy = vi.spyOn(cloudService, 'uploadFileToCloud').mockResolvedValue({
      id: 'gd-1',
      name: 'lecture-notes.pdf',
      mimeType: 'application/pdf',
      size: 12,
      isFolder: false,
      modifiedAt: new Date().toISOString(),
    });

    const { container } = render(
      <ThemeProvider initialMode="dark">
        <AuthProvider>
          <MemoryRouter initialEntries={['/files?provider=google_drive']}>
            <FilesPage />
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    );

    const folderInput = container.querySelector('input[webkitdirectory]') as HTMLInputElement;
    expect(folderInput).toBeTruthy();

    const fileA = new File(['notes'], 'lecture-notes.pdf', { type: 'application/pdf' });
    Object.defineProperty(fileA, 'webkitRelativePath', {
      value: 'Semester/Notes/lecture-notes.pdf',
    });

    fireEvent.change(folderInput, { target: { files: [fileA] } });

    await waitFor(() => {
      expect(screen.getByText(/Loaded folder 'Semester' \(1 file\)/i)).toBeInTheDocument();
    });

    // Click into child subfolder 'Notes'
    fireEvent.click(screen.getByRole('button', { name: /^Notes$/i }));
    expect(screen.getByText('lecture-notes.pdf')).toBeInTheDocument();

    // Trigger upload to connected Google Drive
    const uploadBtn = screen.getByRole('button', { name: /upload selected to google drive/i });
    fireEvent.click(uploadBtn);

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText(/Uploaded 1 file to Google Drive/i)).toBeInTheDocument();
    });
  });

  it('displays honest CloudKit/sync guidance when iCloud is selected as upload target', async () => {
    vi.spyOn(cloudService, 'getConnections').mockResolvedValue(MOCK_CONNECTIONS);
    vi.spyOn(cloudService, 'listCloudFiles').mockResolvedValue([]);

    render(
      <ThemeProvider initialMode="dark">
        <AuthProvider>
          <MemoryRouter initialEntries={['/files?provider=icloud']}>
            <FilesPage />
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Authorize Cloud Sync Folder/i)
      ).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /open icloud web drive/i })).toHaveAttribute(
      'href',
      'https://www.icloud.com/iclouddrive/'
    );
  });
});
