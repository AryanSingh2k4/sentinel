import type { ReactNode } from 'react';

interface StandaloneMainProps {
  children: ReactNode;
  className?: string;
}

export function StandaloneMain({ children, className }: StandaloneMainProps) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className={['focus:outline-none', className].filter(Boolean).join(' ')}
    >
      {children}
    </main>
  );
}
