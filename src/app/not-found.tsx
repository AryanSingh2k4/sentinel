import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { SentinelMark } from '@/components/SentinelMark';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-16 text-center">
      <SentinelMark className="h-11 w-auto" />
      <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
        404 / Out of scope
      </p>
      <h1 className="mt-3 font-serif text-[36px] leading-tight tracking-tight text-foreground">
        This page isn’t in scope.
      </h1>
      <p className="mt-2 max-w-md text-[13px] leading-6 text-muted-foreground">
        The page may have moved, or the scan ID is no longer available. Head back to the
        dashboard to pick up where you left off.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>
    </div>
  );
}
