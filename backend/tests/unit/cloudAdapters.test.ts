import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ProviderContext } from '../../src/providers/BaseCloudProvider.js';
import { DropboxProvider } from '../../src/providers/dropbox/DropboxProvider.js';
import { GoogleDriveProvider } from '../../src/providers/googleDrive/GoogleDriveProvider.js';
import { ICloudProvider } from '../../src/providers/icloud/ICloudProvider.js';
import { OneDriveProvider } from '../../src/providers/oneDrive/OneDriveProvider.js';

const CTX: ProviderContext = {
  userId: 'user-1',
  connectionId: 'conn-1',
  accessToken: 'mock-access-token',
};

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

describe('Phase 2 Cloud Provider Adapters', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('GoogleDriveProvider executes full file, folder, search, download, and quota lifecycle', async () => {
    const provider = new GoogleDriveProvider();
    const fetchMock = vi
      .fn()
      // getStorageQuota
      .mockResolvedValueOnce(
        jsonResponse({
          storageQuota: { limit: '16106127360', usage: '2147483648' },
          user: { emailAddress: 'alice@gmail.com', permissionId: 'perm-1' },
        })
      )
      // listFiles
      .mockResolvedValueOnce(
        jsonResponse({
          nextPageToken: 'next-tok',
          files: [{ id: 'f1', name: 'notes.pdf', mimeType: 'application/pdf', size: '1024' }],
        })
      )
      // searchFiles
      .mockResolvedValueOnce(
        jsonResponse({
          files: [{ id: 'f1', name: 'notes.pdf', mimeType: 'application/pdf', size: '1024' }],
        })
      )
      // createFolder
      .mockResolvedValueOnce(
        jsonResponse({
          id: 'fld-1',
          name: 'CloudX',
          mimeType: 'application/vnd.google-apps.folder',
        })
      )
      // uploadFile
      .mockResolvedValueOnce(
        jsonResponse({
          id: 'f2',
          name: 'upload.txt',
          mimeType: 'text/plain',
          size: '5',
        })
      )
      // downloadFile metadata + content
      .mockResolvedValueOnce(jsonResponse({ id: 'f2', name: 'upload.txt', mimeType: 'text/plain' }))
      .mockResolvedValueOnce(new Response('hello', { status: 200 }))
      // renameFile
      .mockResolvedValueOnce(
        jsonResponse({ id: 'f2', name: 'renamed.txt', mimeType: 'text/plain', size: '5' })
      )
      // deleteFile
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    vi.stubGlobal('fetch', fetchMock);

    const quota = await provider.getStorageQuota(CTX);
    expect(quota.reportingStatus).toBe('reported');
    expect(quota.usedBytes).toBe(2147483648);
    expect(quota.totalBytes).toBe(16106127360);
    expect(quota.accountEmail).toBe('alice@gmail.com');

    const listed = await provider.listFiles(CTX, { folderId: 'root' });
    expect(listed.items).toHaveLength(1);
    expect(listed.nextCursor).toBe('next-tok');

    const searched = await provider.searchFiles(CTX, { q: 'notes' });
    expect(searched.items[0].name).toBe('notes.pdf');

    const folder = await provider.createFolder(CTX, { name: 'CloudX' });
    expect(folder.isFolder).toBe(true);

    const uploaded = await provider.uploadFile(CTX, {
      name: 'upload.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('hello'),
    });
    expect(uploaded.id).toBe('f2');

    const downloaded = await provider.downloadFile(CTX, 'f2');
    expect(downloaded.buffer.toString('utf8')).toBe('hello');
    expect(downloaded.fileName).toBe('upload.txt');

    const renamed = await provider.renameFile(CTX, 'f2', 'renamed.txt');
    expect(renamed.name).toBe('renamed.txt');

    const deleted = await provider.deleteFile(CTX, 'f2');
    expect(deleted.deleted).toBe(true);
  });

  it('DropboxProvider maps quota, folder listing, search, upload, download, rename, and delete', async () => {
    const provider = new DropboxProvider();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ used: 1000, allocation: { '.tag': 'individual', allocated: 2147483648 } })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          entries: [{ '.tag': 'file', id: 'id:1', name: 'budget.xlsx', path_display: '/budget.xlsx', size: 2048 }],
          has_more: false,
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          matches: [
            { metadata: { metadata: { '.tag': 'file', id: 'id:1', name: 'budget.xlsx', size: 2048 } } },
          ],
          has_more: false,
        })
      )
      .mockResolvedValueOnce(jsonResponse({ metadata: { id: 'id:2', name: 'Work', path_display: '/Work' } }))
      .mockResolvedValueOnce(jsonResponse({ id: 'id:3', name: 'spec.md', path_display: '/spec.md', size: 4 }))
      .mockResolvedValueOnce(
        new Response('spec', {
          status: 200,
          headers: { 'dropbox-api-result': JSON.stringify({ name: 'spec.md' }) },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({ metadata: { '.tag': 'file', id: 'id:3', name: 'spec-v2.md', path_display: '/spec-v2.md' } })
      )
      .mockResolvedValueOnce(jsonResponse({ metadata: { name: 'spec-v2.md' } }));

    vi.stubGlobal('fetch', fetchMock);

    const quota = await provider.getStorageQuota(CTX);
    expect(quota.usedBytes).toBe(1000);
    expect(quota.totalBytes).toBe(2147483648);

    const listed = await provider.listFiles(CTX);
    expect(listed.items[0].name).toBe('budget.xlsx');

    const searched = await provider.searchFiles(CTX, { q: 'budget' });
    expect(searched.items).toHaveLength(1);

    const folder = await provider.createFolder(CTX, { name: 'Work' });
    expect(folder.isFolder).toBe(true);

    const uploaded = await provider.uploadFile(CTX, {
      name: 'spec.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from('spec'),
    });
    expect(uploaded.id).toBe('/spec.md');

    const dl = await provider.downloadFile(CTX, '/spec.md');
    expect(dl.buffer.toString('utf8')).toBe('spec');

    const renamed = await provider.renameFile(CTX, '/spec.md', 'spec-v2.md');
    expect(renamed.name).toBe('spec-v2.md');

    const deleted = await provider.deleteFile(CTX, '/spec-v2.md');
    expect(deleted.deleted).toBe(true);
  });

  it('OneDriveProvider maps quota, search, upload, download, rename, and delete cleanly', async () => {
    const provider = new OneDriveProvider();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          id: 'drive-1',
          owner: { user: { email: 'bob@outlook.com', id: 'od-1' } },
          quota: { used: 500, total: 5368709120, remaining: 5368708620 },
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({ value: [{ id: 'od-f1', name: 'Docs', folder: {} }] })
      )
      .mockResolvedValueOnce(
        jsonResponse({ value: [{ id: 'od-f2', name: 'report.docx', size: 120 }] })
      )
      .mockResolvedValueOnce(jsonResponse({ id: 'od-f3', name: 'Archive', folder: {} }))
      .mockResolvedValueOnce(jsonResponse({ id: 'od-f4', name: 'note.txt', size: 4 }))
      .mockResolvedValueOnce(jsonResponse({ id: 'od-f4', name: 'note.txt', file: { mimeType: 'text/plain' } }))
      .mockResolvedValueOnce(new Response('data', { status: 200 }))
      .mockResolvedValueOnce(jsonResponse({ id: 'od-f4', name: 'final.txt', size: 4 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    vi.stubGlobal('fetch', fetchMock);

    const quota = await provider.getStorageQuota(CTX);
    expect(quota.accountEmail).toBe('bob@outlook.com');
    expect(quota.totalBytes).toBe(5368709120);

    const listed = await provider.listFiles(CTX);
    expect(listed.items[0].isFolder).toBe(true);

    const searched = await provider.searchFiles(CTX, { q: 'report' });
    expect(searched.items[0].name).toBe('report.docx');

    const folder = await provider.createFolder(CTX, { name: 'Archive' });
    expect(folder.isFolder).toBe(true);

    const uploaded = await provider.uploadFile(CTX, {
      name: 'note.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('data'),
    });
    expect(uploaded.id).toBe('od-f4');

    const dl = await provider.downloadFile(CTX, 'od-f4');
    expect(dl.buffer.toString('utf8')).toBe('data');

    const renamed = await provider.renameFile(CTX, 'od-f4', 'final.txt');
    expect(renamed.name).toBe('final.txt');

    const deleted = await provider.deleteFile(CTX, 'od-f4');
    expect(deleted.deleted).toBe(true);
  });

  it('ICloudProvider reports unavailable quota and explicit capability restrictions', async () => {
    const provider = new ICloudProvider();
    const quota = await provider.getStorageQuota(CTX);
    expect(quota.reportingStatus).toBe('unavailable');
    expect(quota.totalBytes).toBeNull();

    await expect(provider.listFiles(CTX)).rejects.toMatchObject({
      code: 'ICLOUD_API_RESTRICTED',
      statusCode: 501,
    });
  });

  it('throws PROVIDER_TOKEN_EXPIRED when upstream returns HTTP 401', async () => {
    const provider = new GoogleDriveProvider();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('Unauthorized', { status: 401 })));

    await expect(provider.listFiles(CTX)).rejects.toMatchObject({
      statusCode: 401,
      code: 'PROVIDER_TOKEN_EXPIRED',
    });
  });
});
