import { SentinelMark } from '@/components/SentinelMark';
import { AlertBanner } from '@/components/ui/AlertBanner';

export default function Loading() {
  return (
    <AlertBanner
      variant="status"
      icon={null}
      aria-busy="true"
      className="flex min-h-screen flex-col items-center justify-center gap-6 rounded-none border-0 bg-background px-6 py-16"
    >
      <SentinelMark className="h-11 w-auto animate-pulse-soft" />
      <div className="text-center">
        <p className="font-serif text-[26px] tracking-tight text-foreground">
          Opening the console…
        </p>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          Loading scan telemetry
        </p>
      </div>
      <div className="w-full max-w-sm space-y-2" aria-hidden="true">
        <div className="h-2 animate-pulse rounded-full bg-secondary" />
        <div className="h-2 w-4/5 animate-pulse rounded-full bg-secondary" />
        <div className="h-2 w-3/5 animate-pulse rounded-full bg-secondary" />
      </div>
    </AlertBanner>
  );
}
