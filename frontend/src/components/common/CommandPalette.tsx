import { CornerDownLeft, FileText, LayoutGrid, Search, Sparkles } from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { cloudService } from '../../services/cloudService';
import type { UnifiedFileItem } from '../../types/cloudx';
import { formatBytes } from '../../utils/format';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

type CommandGroup = 'Pages' | 'Actions' | 'Files';
type CommandIcon = 'page' | 'file' | 'assistant';

interface PaletteCommand {
  id: string;
  group: CommandGroup;
  label: string;
  hint?: string;
  icon: CommandIcon;
  run: () => void;
}

const PAGES = [
  { label: 'Overview', path: '/', keywords: 'home dashboard overview summary storage' },
  { label: 'Files', path: '/files', keywords: 'files workspace documents browse upload' },
  { label: 'Clouds', path: '/clouds', keywords: 'clouds providers connect oauth accounts quota' },
  { label: 'Analytics', path: '/analytics', keywords: 'analytics storage duplicates largest report' },
  {
    label: 'Architecture',
    path: '/architecture',
    keywords: 'architecture system design phases security diagram',
  },
  {
    label: 'CloudX Intelligence',
    path: '/assistant',
    keywords: 'assistant ai intelligence ask search citations',
  },
];

const MIN_FILE_QUERY_LENGTH = 2;
const FILE_DEBOUNCE_MS = 220;

function renderIcon(icon: CommandIcon) {
  const className = 'h-4 w-4 shrink-0';
  if (icon === 'assistant') return <Sparkles className={`${className} text-violet-500`} aria-hidden="true" />;
  if (icon === 'file') return <FileText className={`${className} text-sky-500`} aria-hidden="true" />;
  return <LayoutGrid className={`${className} text-slate-400`} aria-hidden="true" />;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [files, setFiles] = useState<UnifiedFileItem[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const trimmed = query.trim();

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setFiles([]);
    setActiveIndex(0);
    setFilesLoading(false);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(focusTimer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (trimmed.length < MIN_FILE_QUERY_LENGTH) {
      setFiles([]);
      setFilesLoading(false);
      return;
    }

    let cancelled = false;
    setFilesLoading(true);
    const timer = window.setTimeout(() => {
      cloudService
        .listUnifiedFiles({ q: trimmed, pageSize: 5 })
        .then((result) => {
          if (!cancelled) setFiles(result.items);
        })
        .catch(() => {
          // Offline or unconnected providers: the palette still offers pages and actions
          if (!cancelled) setFiles([]);
        })
        .finally(() => {
          if (!cancelled) setFilesLoading(false);
        });
    }, FILE_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, trimmed]);

  const commands = useMemo<PaletteCommand[]>(() => {
    const lower = trimmed.toLowerCase();

    const pageMatches = PAGES.filter(
      (page) => !lower || `${page.label} ${page.keywords}`.toLowerCase().includes(lower)
    )
      .slice(0, 5)
      .map<PaletteCommand>((page) => ({
        id: `page:${page.path}`,
        group: 'Pages',
        label: page.label,
        hint: 'Jump to page',
        icon: 'page',
        run: () => {
          navigate(page.path);
          onClose();
        },
      }));

    const actionMatches: PaletteCommand[] = [];
    if (trimmed) {
      actionMatches.push({
        id: 'action:assistant',
        group: 'Actions',
        label: `Ask CloudX Intelligence about “${trimmed}”`,
        hint: 'Cited answer',
        icon: 'assistant',
        run: () => {
          navigate(`/assistant?q=${encodeURIComponent(trimmed)}`);
          onClose();
        },
      });
      actionMatches.push({
        id: 'action:files',
        group: 'Actions',
        label: `Search all files for “${trimmed}”`,
        hint: 'Open Files',
        icon: 'file',
        run: () => {
          navigate(`/files?q=${encodeURIComponent(trimmed)}`);
          onClose();
        },
      });
    }

    const fileMatches = files.map<PaletteCommand>((file) => ({
      id: `file:${file.providerKey}:${file.id}`,
      group: 'Files',
      label: file.name,
      hint: `${file.providerLabel} · ${formatBytes(file.size)}`,
      icon: 'file',
      run: () => {
        navigate(`/files?q=${encodeURIComponent(file.name)}`);
        onClose();
      },
    }));

    return [...pageMatches, ...actionMatches, ...fileMatches];
  }, [files, navigate, onClose, trimmed]);

  useEffect(() => {
    setActiveIndex(0);
  }, [trimmed]);

  useEffect(() => {
    setActiveIndex((current) => (commands.length === 0 ? 0 : Math.min(current, commands.length - 1)));
  }, [commands.length]);

  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-command-index="${activeIndex}"]`);
    node?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, open]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((current) =>
        commands.length === 0 ? 0 : (current + 1) % commands.length
      );
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((current) =>
        commands.length === 0 ? 0 : (current - 1 + commands.length) % commands.length
      );
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      commands[activeIndex]?.run();
      return;
    }
    if (event.key === 'Tab') {
      // Keep focus inside the palette dialog
      event.preventDefault();
    }
  };

  if (!open) return null;

  const activeCommand = commands[activeIndex];

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[10vh] sm:pt-[12vh]">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
        onMouseDown={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="CloudX command palette"
        onKeyDown={handleKeyDown}
        className="relative w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#12151b]"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-200/80 px-4 dark:border-white/[0.06]">
          <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            aria-controls="cloudx-command-list"
            aria-activedescendant={activeCommand?.id}
            aria-autocomplete="list"
            aria-label="Search files, pages, and actions"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search files, jump to a page, or ask CloudX…"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="w-full bg-transparent py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          {filesLoading && (
            <span className="shrink-0 text-[11px] text-slate-400" role="status">
              Searching…
            </span>
          )}
          <kbd className="hidden shrink-0 rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 sm:block dark:border-white/10">
            esc
          </kbd>
        </div>

        <ul
          id="cloudx-command-list"
          role="listbox"
          aria-label="Command results"
          ref={listRef}
          className="max-h-[52vh] overflow-y-auto py-1.5"
        >
          {commands.length === 0 && (
            <li role="presentation" className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No matches for “{trimmed}”. Try a file name or a page.
            </li>
          )}
          {commands.map((command, index) => {
            const showGroupHeader = index === 0 || commands[index - 1].group !== command.group;
            const selected = index === activeIndex;
            return (
              <Fragment key={command.id}>
                {showGroupHeader && (
                  <li
                    role="presentation"
                    className="px-4 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
                  >
                    {command.group}
                  </li>
                )}
                <li
                  id={command.id}
                  role="option"
                  aria-selected={selected}
                  data-command-index={index}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    command.run();
                  }}
                  className={`mx-1.5 flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm ${
                    selected
                      ? 'bg-sky-50 text-slate-900 dark:bg-sky-500/10 dark:text-white'
                      : 'text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {renderIcon(command.icon)}
                  <span className="min-w-0 flex-1 truncate">{command.label}</span>
                  {command.hint && (
                    <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">
                      {command.hint}
                    </span>
                  )}
                </li>
              </Fragment>
            );
          })}
        </ul>

        <div className="flex items-center justify-between border-t border-slate-200/80 px-4 py-2 text-[11px] text-slate-400 dark:border-white/[0.06] dark:text-slate-500">
          <span className="flex items-center gap-1.5">
            <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
            Open
            <span aria-hidden="true">·</span>
            <span aria-hidden="true">↑↓</span>
            Navigate
          </span>
          <span>
            {commands.length} result{commands.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>
    </div>
  );
}
