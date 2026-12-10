export interface LocalFolderItem {
  id: string;
  name: string;
  relativePath: string;
  folderPath: string;
  size: number;
  mimeType: string;
  category: 'images' | 'video' | 'audio' | 'apps' | 'docs';
  lastModified: number;
  file: File;
}

export interface DirectoryHandleLike {
  kind: 'directory';
  name: string;
  values?: () => AsyncIterableIterator<DirectoryHandleLike | FileHandleLike>;
  getDirectoryHandle?: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<DirectoryHandleLike>;
  getFileHandle?: (name: string, options?: { create?: boolean }) => Promise<FileHandleLike>;
}

export interface FileHandleLike {
  kind: 'file';
  name: string;
  getFile: () => Promise<File>;
  createWritable?: () => Promise<{
    write: (data: File) => Promise<void>;
    close: () => Promise<void>;
  }>;
}

interface PickerWindow extends Window {
  showDirectoryPicker?: (options?: {
    id?: string;
    mode?: 'read' | 'readwrite';
  }) => Promise<DirectoryHandleLike>;
}

export function classifyFileCategory(fileName: string, mimeType: string): LocalFolderItem['category'] {
  const lower = fileName.toLowerCase();
  const mime = mimeType.toLowerCase();

  if (mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|heic|bmp|ico)$/.test(lower)) {
    return 'images';
  }
  if (mime.startsWith('video/') || /\.(mp4|mov|mkv|avi|webm|m4v)$/.test(lower)) {
    return 'video';
  }
  if (mime.startsWith('audio/') || /\.(mp3|wav|m4a|flac|aac|ogg)$/.test(lower)) {
    return 'audio';
  }
  if (/\.(zip|dmg|pkg|exe|apk|ipa|app|tar|gz|iso|deb)$/.test(lower)) {
    return 'apps';
  }
  return 'docs';
}

export function supportsDirectoryPicker(): boolean {
  return typeof (window as PickerWindow).showDirectoryPicker === 'function';
}

export async function walkDirectoryHandle(
  dirHandle: DirectoryHandleLike,
  prefix = ''
): Promise<LocalFolderItem[]> {
  if (!dirHandle.values) return [];
  const items: LocalFolderItem[] = [];

  for await (const entry of dirHandle.values()) {
    if (entry.name.startsWith('.')) continue;

    if (entry.kind === 'file') {
      const file = await entry.getFile();
      const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
      items.push({
        id: `${relativePath}:${file.size}:${file.lastModified}`,
        name: entry.name,
        relativePath,
        folderPath: prefix,
        size: file.size,
        mimeType: file.type || 'application/octet-stream',
        category: classifyFileCategory(entry.name, file.type || ''),
        lastModified: file.lastModified,
        file,
      });
    } else if (entry.kind === 'directory') {
      const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
      const nested = await walkDirectoryHandle(entry, nextPrefix);
      items.push(...nested);
    }
  }

  return items;
}

export async function requestReadDirectory(): Promise<{
  rootName: string;
  items: LocalFolderItem[];
} | null> {
  const picker = (window as PickerWindow).showDirectoryPicker;
  if (!picker) return null;

  const handle = await picker({ id: 'cloudx-source-folder', mode: 'read' });
  const items = await walkDirectoryHandle(handle);
  return { rootName: handle.name, items };
}

export async function requestDestinationDirectory(): Promise<DirectoryHandleLike | null> {
  const picker = (window as PickerWindow).showDirectoryPicker;
  if (!picker) return null;
  return picker({ id: 'cloudx-target-cloud-folder', mode: 'readwrite' });
}

export async function copyFilesToAuthorizedDirectory(
  targetDir: DirectoryHandleLike,
  items: LocalFolderItem[],
  subfolderName = ''
): Promise<number> {
  if (!targetDir.getFileHandle) {
    throw new Error('Browser directory write handle is unavailable.');
  }

  let destination = targetDir;
  if (subfolderName.trim() && targetDir.getDirectoryHandle) {
    destination = await targetDir.getDirectoryHandle(subfolderName.trim(), { create: true });
  }

  let copied = 0;
  for (const item of items) {
    if (!destination.getFileHandle) continue;
    const handle = await destination.getFileHandle(item.name, { create: true });
    if (!handle.createWritable) {
      throw new Error('Directory writable stream API is not enabled in this browser.');
    }
    const writable = await handle.createWritable();
    await writable.write(item.file);
    await writable.close();
    copied += 1;
  }

  return copied;
}

export function normalizeFileList(files: FileList | File[]): {
  rootName: string;
  items: LocalFolderItem[];
} {
  const list = Array.from(files);
  let detectedRoot = 'Selected Files';
  const items: LocalFolderItem[] = [];

  for (const file of list) {
    if (file.name.startsWith('.')) continue;
    const relRaw = (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
    let folderPath = '';
    if (relRaw.includes('/')) {
      const parts = relRaw.split('/');
      if (detectedRoot === 'Selected Files' && parts[0]) {
        detectedRoot = parts[0];
      }
      folderPath = parts.slice(1, -1).join('/');
    }

    items.push({
      id: `${relRaw || file.name}:${file.size}:${file.lastModified}`,
      name: file.name,
      relativePath: relRaw || file.name,
      folderPath,
      size: file.size,
      mimeType: file.type || 'application/octet-stream',
      category: classifyFileCategory(file.name, file.type || ''),
      lastModified: file.lastModified,
      file,
    });
  }

  return { rootName: detectedRoot, items };
}
