'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from '@/components/Sidebar';
import { CommandPalette } from '@/components/CommandPalette';
import { ToastProvider } from '@/components/Toast';

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAuthRoute = pathname === '/login' || pathname.startsWith('/auth/');

  if (isAuthRoute) {
    return <>{children}</>;
  }

  return (
    <ToastProvider>
      <div className="min-h-screen bg-background lg:flex">
        <Sidebar />
        <main id="main-content" tabIndex={-1} className="min-h-screen min-w-0 flex-1 focus:outline-none">
          {children}
        </main>
        <CommandPalette />
      </div>
    </ToastProvider>
  );
}
