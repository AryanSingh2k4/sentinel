'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  FileText, 
  Download, 
  ExternalLink, 
  Calendar, 
  Globe, 
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { resolveScanTarget } from '@/lib/utils/target-resolver';
import { AlertBanner } from '@/components/ui/AlertBanner';

interface ReportListItem {
  id: string;
  scan_id: string;
  title: string;
  summary: string;
  target?: string;
  target_raw?: string;
  target_type?: 'web' | 'git';
  created_at: string;
  scans: {
    id: string;
    status: string;
    target?: string;
    started_at: string;
    completed_at: string;
    targets: {
      domain: string;
      base_url: string;
    } | Array<{ domain: string; base_url: string }> | null;
  } | null;
}

let reportsCache: ReportListItem[] | null = null;

export default function ReportsListPage() {
  const [reports, setReports] = useState<ReportListItem[]>(reportsCache ?? []);
  const [loading, setLoading] = useState(!reportsCache);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchReports() {
      const hadCache = Boolean(reportsCache);

      try {
        if (!hadCache) setLoading(true);
        const res = await fetch('/api/reports', { cache: 'no-store' });
        if (!res.ok) throw new Error('Failed to fetch reports');
        const data = await res.json();
        const nextReports: ReportListItem[] = data.reports || [];
        reportsCache = nextReports;
        setReports(nextReports);
        setError(null);
      } catch (err: any) {
        if (!hadCache) {
          setError(err.message || 'Error loading reports');
        }
      } finally {
        setLoading(false);
      }
    }

    fetchReports();
  }, []);

  return (
    <div className="min-h-screen bg-background font-sans text-foreground pb-20 transition-colors duration-150">

      {/* Main Content */}
      <main className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8 pt-10 pb-16">
        <header className="mb-10 border-b border-border pb-8">
          <div className="flex items-center gap-2">
            <FileText className="h-3.5 w-3.5 text-primary" />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Sentinel &middot; Report Archive
            </span>
          </div>
          <h1 className="mt-3 font-serif text-[30px] sm:text-[34px] font-normal leading-[1.1] tracking-tight text-foreground">
            Security Assessment Reports
          </h1>
          <p className="mt-3 max-w-[64ch] text-[14px] leading-relaxed text-muted-foreground">
            Automated audit reports synthesized by Sentinel with executive risk summaries and vulnerability breakdowns.
          </p>
        </header>

        {loading ? (
          <div role="status" aria-busy="true" className="space-y-4">
            <span className="sr-only">Loading security assessment reports…</span>
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                aria-hidden="true"
                className="animate-pulse rounded-xl border border-border bg-card p-6"
              >
                <div className="h-5 w-32 rounded-full bg-muted" />
                <div className="mt-4 h-5 w-2/3 rounded bg-muted" />
                <div className="mt-3 h-3 w-1/2 rounded bg-muted" />
                <div className="mt-6 flex gap-3">
                  <div className="h-9 w-20 rounded-[8px] bg-muted" />
                  <div className="h-9 w-28 rounded-[8px] bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <AlertBanner
            variant="error"
            icon={null}
            className="block rounded-xl border border-destructive/25 bg-card px-6 py-12 text-center shadow-xs"
          >
            <AlertTriangle aria-hidden="true" className="h-5 w-5 text-destructive mx-auto mb-3" />
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-destructive">
              Unable to load reports
            </p>
            <p className="mt-2 text-[14px] text-foreground">{error}</p>
          </AlertBanner>
        ) : reports.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-secondary">
              <FileText className="h-5 w-5 text-muted-foreground" />
            </div>
            <h2 className="mt-4 font-serif text-[20px] font-medium tracking-tight text-foreground">
              No Reports Generated Yet
            </h2>
            <p className="mx-auto mt-2 max-w-[46ch] text-[13.5px] leading-relaxed text-muted-foreground">
              Run a scan from the dashboard. Once the scan completes, the Report Agent will automatically publish the audit here.
            </p>
            <Link 
              href="/"
              className="mt-6 inline-flex items-center gap-2 rounded-[10px] bg-primary px-4 py-2 text-[13px] font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary-hover"
            >
              <ArrowLeft className="h-3.5 w-3.5 rotate-180" />
              <span>Start New Scan</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {reports.map((r) => {
              const resolved = resolveScanTarget(r.scans || r, r.title);
              const domainName = resolved.display;

              // Sanitize any thought block in summary
              const cleanSummary = (r.summary || 'Security assessment completed.')
                .replace(/<thought>[\s\S]*?<\/thought>/gi, '')
                .trim();

              return (
                <article 
                  key={r.id}
                  className="group flex flex-col gap-5 rounded-xl border border-border bg-card p-6 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-sm md:flex-row md:items-center md:justify-between md:gap-8 print:break-inside-avoid"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-foreground">
                        <span className="h-1.5 w-1.5 rounded-full bg-success" />
                        AI Verified Audit
                      </span>
                    </div>

                    <h2 className="mt-3 truncate font-serif text-[20px] font-medium leading-snug tracking-tight text-foreground">
                      {domainName}
                    </h2>
                    
                    <p className="mt-2 line-clamp-1 text-[13.5px] leading-relaxed text-muted-foreground">
                      {cleanSummary}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[12px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Calendar className="h-3 w-3" />
                        {new Date(r.created_at).toLocaleDateString()} &middot; {new Date(r.created_at).toLocaleTimeString()}
                      </span>
                      <span className="hidden h-3 w-px bg-border sm:block" />
                      <span className="inline-flex items-center gap-1.5">
                        <Globe className="h-3 w-3" />
                        {resolved.targetType === 'git' ? 'Repository' : 'Web application'}
                      </span>
                      <span className="hidden h-3 w-px bg-border sm:block" />
                      <span className="tabular-nums">
                        SCAN {r.scan_id?.slice(0, 8)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center md:shrink-0">
                    <a
                      href={`/api/reports/${r.scan_id}?download=json`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-border bg-card px-3.5 text-[12.5px] font-medium text-foreground shadow-xs transition-colors hover:bg-secondary"
                    >
                      <Download className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>JSON</span>
                    </a>
                    
                    <Link
                      href={`/reports/${r.scan_id}`}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] bg-primary px-4 font-sans text-[12.5px] font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary-hover"
                    >
                      <span>View Full Report</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
