'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, RefreshCw } from 'lucide-react';
import { SentinelMark } from '@/components/SentinelMark';
import { AlertBanner } from '@/components/ui/AlertBanner';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col bg-background px-6 py-8 text-foreground">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <SentinelMark className="h-8 w-auto" />
          <span className="font-serif text-[20px] font-semibold tracking-tight">Sentinel</span>
        </Link>
        <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
          Unexpected error
        </span>
      </header>

      <main className="flex flex-1 items-center justify-center py-12">
        <AlertBanner
          variant="error"
          icon={null}
          className="block w-full max-w-lg rounded-[20px] border border-border bg-card p-8 text-center text-foreground shadow-xs"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle aria-hidden="true" className="h-5 w-5" />
          </div>
          <h1 className="mt-5 font-serif text-[30px] leading-tight tracking-tight text-foreground">
            Something went off-script.
          </h1>
          <p className="mt-2 text-[13px] leading-6 text-muted-foreground">
            Sentinel hit an unexpected error. Your scan data is safe. Retry the view, or
            head back to the dashboard.
          </p>
          {error.digest ? (
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Ref: {error.digest}
            </p>
          ) : null}
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <button
              onClick={reset}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to dashboard
            </Link>
          </div>
        </AlertBanner>
      </main>
    </div>
  );
}
