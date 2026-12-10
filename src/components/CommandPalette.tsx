'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  FileText,
  GitBranch,
  Laptop,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Sun,
  type LucideIcon,
} from 'lucide-react';

interface Command {
  id: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  run: () => void;
}

export function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const { setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const commands = useMemo<Command[]>(
    () => [
      {
        id: 'dashboard',
        label: 'Dashboard',
        hint: 'Navigate',
        icon: LayoutDashboard,
        run: () => router.push('/'),
      },
      {
        id: 'github',
        label: 'GitHub Scanner',
        hint: 'Navigate',
        icon: GitBranch,
        run: () => router.push('/github-scanner'),
      },
      {
        id: 'reports',
        label: 'Reports',
        hint: 'Navigate',
        icon: FileText,
        run: () => router.push('/reports'),
      },
      {
        id: 'new-scan',
        label: 'New Scan',
        hint: 'Action',
        icon: Plus,
        run: () => {
          if (pathname === '/') {
            window.dispatchEvent(new Event('sentinel:new-scan'));
          } else {
            router.push('/?new=1');
          }
        },
      },
      {
        id: 'theme-light',
        label: 'Theme: Light',
        hint: 'Appearance',
        icon: Sun,
        run: () => setTheme('light'),
      },
      {
        id: 'theme-dark',
        label: 'Theme: Dark',
        hint: 'Appearance',
        icon: Moon,
        run: () => setTheme('dark'),
      },
      {
        id: 'theme-system',
        label: 'Theme: System',
        hint: 'Appearance',
        icon: Laptop,
        run: () => setTheme('system'),
      },
    ],
    [pathname, router, setTheme]
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return commands;
    return commands.filter((command) =>
      `${command.label} ${command.hint}`.toLowerCase().includes(needle)
    );
  }, [commands, query]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    setActiveIndex(0);
  }, []);

  const openPalette = useCallback(() => {
    setOpen(true);
    setQuery('');
    setActiveIndex(0);
  }, []);

  const runCommand = useCallback(
    (command: Command | undefined) => {
      if (!command) return;
      close();
      command.run();
    },
    [close]
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((current) => {
          if (current) return false;
          setQuery('');
          setActiveIndex(0);
          return true;
        });
      }
    };

    const handleOpenEvent = () => openPalette();

    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('sentinel:command-palette', handleOpenEvent);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('sentinel:command-palette', handleOpenEvent);
    };
  }, [openPalette]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((current) =>
          filtered.length === 0 ? 0 : (current + 1) % filtered.length
        );
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((current) =>
          filtered.length === 0 ? 0 : (current - 1 + filtered.length) % filtered.length
        );
      } else if (event.key === 'Enter') {
        event.preventDefault();
        runCommand(filtered[activeIndex]);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, close, filtered, open, runCommand]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/40 px-4 pt-[12vh]"
      onClick={close}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-xl animate-in overflow-hidden rounded-[16px] border border-border bg-popover shadow-[0_30px_90px_-40px_rgba(0,0,0,0.65)] fade-in zoom-in-95"
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search Sentinel…"
            aria-label="Search commands"
            className="h-10 my-1 flex-1 rounded-[6px] bg-transparent px-2 text-[14px] text-foreground placeholder:text-muted-foreground focus-ring-inset"
          />
          <kbd className="rounded-[5px] border border-border bg-secondary px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
            Esc
          </kbd>
        </div>

        <div className="max-h-[320px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-8 text-center text-[12px] text-muted-foreground">
              No commands found.
            </p>
          ) : (
            filtered.map((command, index) => {
              const Icon = command.icon;
              const active = index === activeIndex;

              return (
                <button
                  key={command.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => runCommand(command)}
                  className={`flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-left transition-colors focus-ring-inset ${
                    active
                      ? 'bg-accent text-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-primary' : ''}`} />
                  <span className="flex-1 text-[13px] font-medium">{command.label}</span>
                  <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                    {command.hint}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border px-4 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
          <span>↑ ↓ navigate · ↵ select</span>
          <span>⌘K to open</span>
        </div>
      </div>
    </div>
  );
}
