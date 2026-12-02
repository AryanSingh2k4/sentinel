'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { User, ChevronDown, LogOut } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { SentinelMark } from '@/components/SentinelMark';
import { createClient } from '@/lib/supabase/client';

interface NavbarProps {
  activeTab?: 'dashboard' | 'github-scanner' | 'reports' | 'none';
}

export function Navbar({ activeTab }: NavbarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getUser();
        setUserEmail(data.user?.email || 'Operator');
      } catch {
        setUserEmail('Operator');
      }
    };
    fetchUser();
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (e) {
      console.error('Logout error:', e);
    }
    router.push('/login');
    router.refresh();
  };

  // Determine active item based on prop or pathname
  const currentTab =
    activeTab ||
    (pathname === '/'
      ? 'dashboard'
      : pathname.startsWith('/github-scanner')
      ? 'github-scanner'
      : pathname.startsWith('/reports')
      ? 'reports'
      : 'none');

  return (
    <nav className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md print:hidden">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between">
          {/* Brand & Navigation Links */}
          <div className="flex items-center space-x-8">
            <Link href="/" className="flex items-center space-x-2.5">
              <SentinelMark className="h-8 w-8 shrink-0 drop-shadow-[0_4px_10px_rgba(201,100,66,0.35)]" />
              <span className="font-serif text-[20px] font-semibold tracking-tight text-foreground">Sentinel</span>
            </Link>
            <div className="hidden items-center gap-7 text-[13px] font-medium md:flex">
              <Link
                href="/"
                className={`flex h-14 items-center border-b-2 transition-colors ${
                  currentTab === 'dashboard'
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                Dashboard
              </Link>
              <Link
                href="/github-scanner"
                className={`flex h-14 items-center border-b-2 transition-colors ${
                  currentTab === 'github-scanner'
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                GitHub
              </Link>
              <Link
                href="/reports"
                className={`flex h-14 items-center border-b-2 transition-colors ${
                  currentTab === 'reports'
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                Reports
              </Link>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center space-x-3">
            <ThemeToggle />

            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                aria-label="User menu"
                className="flex items-center space-x-2 p-1.5 rounded-full hover:bg-secondary border border-transparent hover:border-border transition-colors focus:outline-none cursor-pointer"
              >
                <div className="h-7 w-7 rounded-full bg-secondary flex items-center justify-center border border-border">
                  <User className="h-3.5 w-3.5 text-foreground" />
                </div>
                <ChevronDown className="h-3 w-3 text-muted-foreground" />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 z-50 mt-2 w-56 animate-in fade-in zoom-in-95 rounded-[12px] border border-border bg-popover py-1 shadow-[0_18px_50px_-30px_rgba(26,25,23,0.45)] duration-100">
                  <div className="border-b border-border px-4 py-3">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Signed in as</p>
                    <p className="mt-1 truncate text-[13px] font-medium text-foreground">{userEmail}</p>
                  </div>
                  <div className="border-t border-border py-1">
                    <button
                      onClick={handleLogout}
                      className="mx-1 flex w-[calc(100%-0.5rem)] cursor-pointer items-center rounded-[8px] px-3 py-2 text-left text-[13px] text-destructive transition-colors hover:bg-destructive/10"
                    >
                      <LogOut className="mr-2 h-3.5 w-3.5" />
                      Log out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
