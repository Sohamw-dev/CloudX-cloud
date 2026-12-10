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
    credentialsConfigured: true,
    connected: true,
    missingEnvKeys: [],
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

describe('FilesPage Phase 3 Unified Explorer & Smart Upload', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('loads selected folder files, warns on duplicate, and uploads to connected Google Drive', async () => {
    vi.spyOn(cloudService, 'getConnections').mockResolvedValue(MOCK_CONNECTIONS);
    vi.spyOn(cloudService, 'listUnifiedFiles').mockResolvedValue({
      items: [],
      totalItems: 0,
      page: 1,
      pageSize: 15,
      totalPages: 1,
      connectedProviders: ['google_drive', 'dropbox'],
      providerErrors: [],
    });
    vi.spyOn(cloudService, 'getFileActivity').mockResolvedValue([]);
    vi.spyOn(cloudService, 'checkDuplicate').mockResolvedValue({
      checked: true,
      isDuplicate: true,
      matches: [
        {
          id: 'existing-1',
          name: 'lecture-notes.pdf',
          mimeType: 'application/pdf',
          size: 5,
          isFolder: false,
          modifiedAt: new Date().toISOString(),
        },
      ],
    });

    const uploadSpy = vi.spyOn(cloudService, 'uploadFileToCloud').mockResolvedValue({
      id: 'gd-1',
      name: 'lecture-notes.pdf',
      mimeType: 'application/pdf',
      size: 12,
      isFolder: false,
      modifiedAt: new Date().toISOString(),
    });

    const { container } = render(
      <ThemeProvider initialMode="light">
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
      expect(screen.getByText(/Duplicate notice: 'lecture-notes.pdf'/i)).toBeInTheDocument();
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

  it('renders Unified Cloud Explorer items across providers and supports Rename & Delete confirmation modals', async () => {
    vi.spyOn(cloudService, 'getConnections').mockResolvedValue(MOCK_CONNECTIONS);
    vi.spyOn(cloudService, 'getFileActivity').mockResolvedValue([]);
    vi.spyOn(cloudService, 'checkDuplicate').mockResolvedValue({
      checked: true,
      isDuplicate: false,
      matches: [],
    });

    vi.spyOn(cloudService, 'listUnifiedFiles').mockResolvedValue({
      items: [
        {
          id: 'gd-doc-1',
          name: 'quarterly-report.pdf',
          mimeType: 'application/pdf',
          size: 4096,
          isFolder: false,
          modifiedAt: '2026-12-10T10:00:00.000Z',
          providerKey: 'google_drive',
          providerLabel: 'Google Drive',
          category: 'docs',
        },
        {
          id: 'db-img-1',
          name: 'architecture-diagram.png',
          mimeType: 'image/png',
          size: 2048,
          isFolder: false,
          modifiedAt: '2026-12-09T10:00:00.000Z',
          providerKey: 'dropbox',
          providerLabel: 'Dropbox',
          category: 'images',
        },
      ],
      totalItems: 2,
      page: 1,
      pageSize: 15,
      totalPages: 1,
      connectedProviders: ['google_drive', 'dropbox'],
      providerErrors: [],
    });

    const renameSpy = vi.spyOn(cloudService, 'renameCloudFile').mockResolvedValue({
      id: 'gd-doc-1',
      name: 'q4-final-report.pdf',
      mimeType: 'application/pdf',
      size: 4096,
      isFolder: false,
      modifiedAt: new Date().toISOString(),
    });

    const deleteSpy = vi
      .spyOn(cloudService, 'deleteCloudFile')
      .mockResolvedValue({ deleted: true, id: 'db-img-1' });

    render(
      <ThemeProvider initialMode="light">
        <AuthProvider>
          <MemoryRouter initialEntries={['/files']}>
            <FilesPage />
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Unified Cloud Explorer \(2\)/i)).toBeInTheDocument();
      expect(screen.getByText('quarterly-report.pdf')).toBeInTheDocument();
      expect(screen.getByText('architecture-diagram.png')).toBeInTheDocument();
    });

    // Open Rename modal on first item
    const renameButtons = screen.getAllByRole('button', { name: /^Rename$/i });
    fireEvent.click(renameButtons[0]);

    const input = await screen.findByLabelText(/new file or folder name/i);
    fireEvent.change(input, { target: { value: 'q4-final-report.pdf' } });
    fireEvent.click(screen.getByRole('button', { name: /save name/i }));

    await waitFor(() => {
      expect(renameSpy).toHaveBeenCalledWith('google_drive', 'gd-doc-1', 'q4-final-report.pdf');
    });

    // Open Delete confirmation modal on second item
    const deleteButtons = screen.getAllByRole('button', { name: /^Delete$/i });
    fireEvent.click(deleteButtons[1]);

    expect(await screen.findByText(/Confirm Cloud File Deletion/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /delete file/i }));

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('dropbox', 'db-img-1');
    });
  });

  it('displays honest CloudKit/sync guidance when iCloud is selected as upload target', async () => {
    vi.spyOn(cloudService, 'getConnections').mockResolvedValue(MOCK_CONNECTIONS);
    vi.spyOn(cloudService, 'listUnifiedFiles').mockResolvedValue({
      items: [],
      totalItems: 0,
      page: 1,
      pageSize: 15,
      totalPages: 1,
      connectedProviders: [],
      providerErrors: [],
    });
    vi.spyOn(cloudService, 'getFileActivity').mockResolvedValue([]);

    render(
      <ThemeProvider initialMode="light">
        <AuthProvider>
          <MemoryRouter initialEntries={['/files?provider=icloud']}>
            <FilesPage />
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Authorize Cloud Sync Folder/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /open icloud web drive/i })).toHaveAttribute(
      'href',
      'https://www.icloud.com/iclouddrive/'
    );
  });
});
