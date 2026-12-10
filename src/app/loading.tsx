import { SentinelMark } from '@/components/SentinelMark';

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6 py-16">
      <SentinelMark className="h-11 w-auto animate-pulse-soft" />
      <div className="text-center">
        <h1 className="font-serif text-[26px] tracking-tight text-foreground">
          Opening the console…
        </h1>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          Loading scan telemetry
        </p>
      </div>
      <div className="w-full max-w-sm space-y-2">
        <div className="h-2 animate-pulse rounded-full bg-secondary" />
        <div className="h-2 w-4/5 animate-pulse rounded-full bg-secondary" />
        <div className="h-2 w-3/5 animate-pulse rounded-full bg-secondary" />
      </div>
    </div>
  );
}
