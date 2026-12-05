'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  ChevronsLeft,
  ChevronsRight,
  FileText,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { SentinelMark } from '@/components/SentinelMark';
import { ThemeSegmentedControl } from '@/components/theme-toggle';
import { createClient } from '@/lib/supabase/client';

const NAV_ITEMS = [
  {
    href: '/',
    label: 'Dashboard',
    icon: LayoutDashboard,
    match: (pathname: string) => pathname === '/',
  },
  {
    href: '/github-scanner',
    label: 'GitHub Scanner',
    icon: GitBranch,
    match: (pathname: string) => pathname.startsWith('/github-scanner'),
  },
  {
    href: '/reports',
    label: 'Reports',
    icon: FileText,
    match: (pathname: string) => pathname.startsWith('/reports'),
  },
];

function SidebarContent({
  onNavigate,
  onClose,
  collapsed = false,
  onToggleCollapse,
}: {
  onNavigate?: () => void;
  onClose?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [userEmail, setUserEmail] = useState('');
  const [displayName, setDisplayName] = useState('Operator');

  useEffect(() => {
    const loadUser = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getUser();
        const user = data.user;
        const fullName = user?.user_metadata?.full_name || user?.user_metadata?.name;

        setUserEmail(user?.email || '');
        setDisplayName(
          fullName || (user?.email ? user.email.split('@')[0] : 'Operator')
        );
      } catch {
        setUserEmail('');
        setDisplayName('Operator');
      }
    };

    loadUser();
  }, []);

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Keep navigation predictable even if the session is already gone.
    }
    onNavigate?.();
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div
        className={`flex h-16 shrink-0 items-center ${
          collapsed ? 'justify-center px-3' : 'justify-between px-5'
        }`}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="group relative flex h-10 w-10 items-center justify-center rounded-[10px] transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <SentinelMark className="h-8 w-8 transition-opacity duration-150 group-hover:opacity-0" />
            <ChevronsRight className="absolute h-4 w-4 text-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
          </button>
        ) : (
          <>
            <Link
              href="/"
              onClick={onNavigate}
              className="flex items-center gap-2.5 rounded-[8px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              <SentinelMark className="h-8 w-8 shrink-0 drop-shadow-[0_4px_10px_rgba(201,100,66,0.3)]" />
              <span className="font-serif text-[20px] font-semibold tracking-tight text-foreground">
                Sentinel
              </span>
            </Link>
            {onToggleCollapse ? (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              >
                <ChevronsLeft className="h-4 w-4" />
              </button>
            ) : onClose ? (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation"
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          onNavigate?.();
          window.dispatchEvent(new Event('sentinel:command-palette'));
        }}
        title="Search (⌘K)"
        aria-label="Search"
        className={
          collapsed
            ? 'mx-auto mt-1 flex h-9 w-9 items-center justify-center rounded-[8px] border border-border bg-background/60 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground'
            : 'mx-3 mt-1 flex h-9 items-center gap-2 rounded-[8px] border border-border bg-background/60 px-3 text-[12px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground'
        }
      >
        <Search className="h-3.5 w-3.5" />
        {!collapsed ? (
          <>
            <span className="flex-1 text-left">Search</span>
            <kbd className="rounded-[4px] border border-border bg-card px-1 py-0.5 font-mono text-[8px] uppercase tracking-wider">
              ⌘K
            </kbd>
          </>
        ) : null}
      </button>

      {!collapsed ? (
        <div className="px-5 pt-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
            Workspace
          </p>
        </div>
      ) : null}

      <nav
        aria-label="Primary"
        className={`mt-2 flex-1 space-y-1 px-3 ${collapsed ? 'pt-2' : ''}`}
      >
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              title={item.label}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={`group flex items-center rounded-[10px] py-2.5 text-[13px] font-medium transition-colors ${
                collapsed ? 'justify-center px-0' : 'gap-3 px-3'
              } ${
                active
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}
            >
              <Icon
                className={`h-4 w-4 ${
                  active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                }`}
              />
              {!collapsed ? <span>{item.label}</span> : null}
            </Link>
          );
        })}
      </nav>

      {!collapsed ? (
        <div className="px-3 pb-3">
          <div className="border-t border-border pt-3">
            <div className="flex items-center justify-between px-2">
              <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground">
                Appearance
              </span>
              <ThemeSegmentedControl />
            </div>
          </div>
          <div className="mt-3 border-t border-border pt-3">
            <div className="px-2 text-left">
              <p className="break-words text-[12.5px] font-medium text-foreground">
                {displayName}
              </p>
              <p className="mt-0.5 break-all text-[10.5px] leading-4 text-muted-foreground">
                {userEmail || 'No email on session'}
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-3 flex items-center gap-1.5 rounded-[8px] px-1.5 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <LogOut className="h-3.5 w-3.5" />
                Log out
              </button>
            </div>
          </div>
          <p className="mt-3 px-2 font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground/70">
            Authorized testing only
          </p>
        </div>
      ) : (
        <div className="pb-3" />
      )}
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--sidebar-width',
      collapsed ? '76px' : '240px'
    );
  }, [collapsed]);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };

    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-4 lg:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <SentinelMark className="h-7 w-7" />
          <span className="font-serif text-[18px] font-semibold tracking-tight text-foreground">
            Sentinel
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          aria-expanded={mobileOpen}
          aria-controls="app-sidebar"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-accent"
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      <aside
        id="app-sidebar"
        aria-label="Navigation"
        className={`fixed inset-y-0 left-0 z-50 w-[280px] transform border-r border-border bg-card shadow-[18px_0_50px_-30px_rgba(26,25,23,0.5)] transition-transform duration-300 ease-out lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarContent
          onNavigate={() => setMobileOpen(false)}
          onClose={() => setMobileOpen(false)}
        />
      </aside>

      <aside
        aria-label="Navigation"
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-border bg-card transition-[width] duration-300 ease-out lg:flex lg:flex-col ${
          collapsed ? 'w-[76px]' : 'w-[240px]'
        }`}
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((value) => !value)}
        />
      </aside>
    </>
  );
}
