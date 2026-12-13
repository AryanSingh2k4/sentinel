'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Shield, 
  Activity, 
  AlertTriangle, 
  Clock, 
  FileText, 
  Search, 
  Settings, 
  User, 
  LogOut, 
  ChevronDown,
  CheckCircle2,
  Plus
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { resolveScanTarget } from '@/lib/utils/target-resolver';
import { useToast } from '@/components/Toast';

interface ScanTarget {
  domain?: string;
  base_url?: string;
}

interface Scan {
  id: string;
  status: string;
  target?: string;
  target_raw?: string;
  target_type?: 'web' | 'git';
  targets?: ScanTarget | ScanTarget[] | null;
}

interface TechFinding {
  id: string;
  technology: string;
  confidence: number;
  created_at?: string;
}

interface Finding {
  id: string;
  title: string;
  severity: string;
  reasoning?: string;
  created_at?: string;
}

interface ConfirmedFinding {
  id: string;
  severity: string;
  confirmed: boolean;
  created_at?: string;
  candidate_findings?: {
    title?: string;
  } | null;
}

interface DashboardMetrics {
  activeScanCount: number;
  criticalConfirmedCount: number;
  pendingReviewCount: number;
  verifiedCount: number;
}

interface DashboardTotals {
  scansTotal: number;
  technologiesTotal: number;
  findingsTotal: number;
  confirmedFindingsTotal: number;
}

interface DashboardData {
  scans: Scan[];
  technologies: TechFinding[];
  findings: Finding[];
  confirmedFindings: ConfirmedFinding[];
  metrics: DashboardMetrics | null;
  totals: DashboardTotals | null;
}

let dashboardDataCache: { data: DashboardData; cachedAt: number } | null = null;

export default function Dashboard() {
  const initialData = dashboardDataCache?.data;

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [scans, setScans] = useState<Scan[]>(initialData?.scans ?? []);
  const [techFindings, setTechFindings] = useState<TechFinding[]>(
    initialData?.technologies ?? []
  );
  const [findings, setFindings] = useState<Finding[]>(initialData?.findings ?? []);
  const [confirmedFindings, setConfirmedFindings] = useState<ConfirmedFinding[]>(
    initialData?.confirmedFindings ?? []
  );
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(
    initialData?.metrics ?? null
  );
  const [totals, setTotals] = useState<DashboardTotals | null>(
    initialData?.totals ?? null
  );
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [scanTarget, setScanTarget] = useState('');
  const [scanType, setScanType] = useState<'web' | 'git'>('web');
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [showAllTech, setShowAllTech] = useState(false);
  const [isLoading, setIsLoading] = useState(!initialData);
  const { toast } = useToast();
  const router = useRouter();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const showAllTechRef = useRef(false);
  const fetchRequestIdRef = useRef(0);
  const dashboardFetchInFlight = useRef(false);

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      setUserEmail(data.user?.email || 'Operator');
    };
    fetchUser();
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchDashboardData = async (includeAllTechOverride?: boolean) => {
    if (includeAllTechOverride === undefined && dashboardFetchInFlight.current) {
      return;
    }

    const requestId = ++fetchRequestIdRef.current;
    const includeAllTech = includeAllTechOverride ?? showAllTechRef.current;
    const endpoint = includeAllTech ? '/api/dashboard?includeAllTech=true' : '/api/dashboard';

    dashboardFetchInFlight.current = true;
    try {
      const res = await fetch(endpoint);
      if (res.ok && requestId === fetchRequestIdRef.current) {
        const data = await res.json();
        const nextScans: Scan[] = data.scans || [];
        const nextTechnologies: TechFinding[] = data.technologies || [];
        const nextFindings: Finding[] = data.findings || [];
        const nextConfirmedFindings: ConfirmedFinding[] = data.confirmedFindings || [];
        const nextMetrics: DashboardMetrics | null = data.metrics ?? null;
        const nextTotals: DashboardTotals | null = data.totals ?? null;

        dashboardDataCache = {
          data: {
            scans: nextScans,
            technologies: nextTechnologies,
            findings: nextFindings,
            confirmedFindings: nextConfirmedFindings,
            metrics: nextMetrics,
            totals: nextTotals,
          },
          cachedAt: Date.now(),
        };

        if (data.scans) setScans(nextScans);
        if (data.technologies) setTechFindings(nextTechnologies);
        if (data.findings) setFindings(nextFindings);
        if (data.confirmedFindings) setConfirmedFindings(nextConfirmedFindings);
        if (data.metrics) setMetrics(nextMetrics);
        if (data.totals) setTotals(nextTotals);
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data', err);
    } finally {
      if (requestId === fetchRequestIdRef.current) {
        dashboardFetchInFlight.current = false;
        setIsLoading(false);
      }
    }
  };

  const handleToggleShowAllTech = () => {
    const nextShowAllTech = !showAllTech;
    showAllTechRef.current = nextShowAllTech;
    setShowAllTech(nextShowAllTech);
    fetchDashboardData(nextShowAllTech);
  };

  // Fetch real-time dashboard data
  useEffect(() => {
    fetchDashboardData();

    // Realtime handles most updates; keep a slower fallback poll.
    const interval = setInterval(() => {
      fetchDashboardData();
    }, 10_000);

    const debouncedFetch = () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      debounceTimeoutRef.current = setTimeout(() => {
        fetchDashboardData();
      }, 500);
    };

    // Supabase Realtime Subscription (fallback)
    const supabase = createClient();
    const channel = supabase.channel('dashboard_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scans' }, () => {
        debouncedFetch();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'discovered_technologies' }, () => {
        debouncedFetch();
      })
      .subscribe();

    return () => {
      clearInterval(interval);
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const openNewScan = () => {
      setScanTarget('');
      setScanError(null);
      setScanModalOpen(true);
    };

    window.addEventListener('sentinel:new-scan', openNewScan);
    return () => window.removeEventListener('sentinel:new-scan', openNewScan);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('new') === '1') {
      setScanTarget('');
      setScanError(null);
      setScanModalOpen(true);
      params.delete('new');
      const query = params.toString();
      window.history.replaceState(
        {},
        '',
        `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
      );
    }
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  const activeScanStatuses = new Set([
    'QUEUED',
    'RECON',
    'ATTACK',
    'SECRETS',
    'VALIDATION',
    'PATCHING',
    'PATCH',
    'REPORTING',
  ]);
  const fallbackActiveScanCount = scans.filter((scan) =>
    activeScanStatuses.has((scan.status || '').toUpperCase())
  ).length;
  const fallbackPendingReviewCount = Math.max(0, findings.length - confirmedFindings.length);
  const fallbackCriticalConfirmedCount = confirmedFindings.filter(
    (finding) => finding.confirmed && ['critical', 'high'].includes(finding.severity)
  ).length;
  const fallbackVerifiedCount = confirmedFindings.filter((finding) => finding.confirmed).length;

  const activeScanCount = metrics?.activeScanCount ?? fallbackActiveScanCount;
  const pendingReviewCount = metrics?.pendingReviewCount ?? fallbackPendingReviewCount;
  const criticalConfirmedCount = metrics?.criticalConfirmedCount ?? fallbackCriticalConfirmedCount;
  const verifiedCount = metrics?.verifiedCount ?? fallbackVerifiedCount;

  const scansTotal = totals?.scansTotal ?? scans.length;
  const technologiesTotal = totals?.technologiesTotal ?? techFindings.length;
  const findingsTotal = totals?.findingsTotal ?? findings.length;
  const confirmedFindingsTotal = totals?.confirmedFindingsTotal ?? confirmedFindings.length;

  return (
    <div className="min-h-screen w-full min-w-0 max-w-full overflow-x-hidden bg-background font-sans text-foreground transition-colors duration-150">

      {/* Main Content */}
      <main className="mx-auto w-full min-w-0 max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Sentinel / Command Center
            </p>
            <h1 className="font-serif text-[34px] font-normal leading-[1.1] tracking-tight text-foreground">Security Overview</h1>
            <p className="mt-2 text-[14px] text-muted-foreground">Autonomous security posture and threat intelligence monitoring.</p>
          </div>
          <button 
            onClick={() => {
              setScanTarget('');
              setScanError(null);
              setScanModalOpen(true);
            }}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 text-[14px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
            <span>New Scan</span>
          </button>
        </div>

        {/* Metrics Grid */}
        <div aria-busy={isLoading} className="grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-4">
          
          <div className="rounded-[16px] border border-border bg-card p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Active Scans</h3>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Activity className="h-4 w-4" strokeWidth={1.75} />
              </div>
            </div>
            {isLoading ? (
              <div className="h-9 w-16 animate-pulse rounded-[6px] bg-muted" />
            ) : (
              <div className="font-serif text-[34px] leading-none tracking-tight text-foreground tabular-nums">{activeScanCount}</div>
            )}
            <p className="mt-2 text-[12px] text-muted-foreground">Queued or in progress</p>
          </div>

          <div className="rounded-[16px] border border-border bg-card p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Critical Findings</h3>
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${criticalConfirmedCount > 0 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'}`}>
                <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
              </div>
            </div>
            {isLoading ? (
              <div className="h-9 w-16 animate-pulse rounded-[6px] bg-muted" />
            ) : (
              <div className="font-serif text-[34px] leading-none tracking-tight text-foreground tabular-nums">{criticalConfirmedCount}</div>
            )}
            <p className="mt-2 text-[12px] text-muted-foreground">Confirmed high &amp; critical</p>
          </div>

          <div className="rounded-[16px] border border-border bg-card p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Pending Reviews</h3>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-warning/10 text-warning">
                <Clock className="h-4 w-4" strokeWidth={1.75} />
              </div>
            </div>
            {isLoading ? (
              <div className="h-9 w-16 animate-pulse rounded-[6px] bg-muted" />
            ) : (
              <div className="font-serif text-[34px] leading-none tracking-tight text-foreground tabular-nums">{pendingReviewCount}</div>
            )}
            <p className="mt-2 text-[12px] text-muted-foreground">Awaiting validation</p>
          </div>

          <div className="rounded-[16px] border border-border bg-card p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-muted-foreground">Verified Issues</h3>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                <FileText className="h-4 w-4" strokeWidth={1.75} />
              </div>
            </div>
            {isLoading ? (
              <div className="h-9 w-16 animate-pulse rounded-[6px] bg-muted" />
            ) : (
              <div className="font-serif text-[34px] leading-none tracking-tight text-foreground tabular-nums">{verifiedCount}</div>
            )}
            <p className="mt-2 text-[12px] text-muted-foreground">Confirmed vulnerabilities</p>
          </div>
        </div>

        {/* Tables Section */}
        <div className="grid w-full min-w-0 gap-8 xl:grid-cols-2">
          
          {/* Active Scans Table */}
          <div className="min-w-0 max-w-full overflow-hidden rounded-[16px] border border-border bg-card">
            <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
              <h3 className="font-serif text-[18px] font-normal tracking-tight text-foreground">Recent Scans</h3>
              <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{scansTotal} total</span>
            </div>
            <div className="min-w-0 max-w-full overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="px-4 py-3 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Target</th>
                    <th className="w-[132px] px-3 py-3 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Status</th>
                    <th className="w-[92px] px-3 py-3 text-right font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-[13px] text-muted-foreground">
                  {scans.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-6 py-12">
                        <div className="flex flex-col items-center justify-center text-center">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                            <Activity className="h-4 w-4" strokeWidth={1.75} />
                          </div>
                          <p className="mt-3 text-[13px] font-medium text-foreground">No scans to display</p>
                          <p className="mt-1 max-w-[260px] text-[12px] leading-relaxed text-muted-foreground">Launch a scan to see live reconnaissance activity here.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                  {scans.map((scan) => {
                    const resolved = resolveScanTarget(scan);
                    const domainName = resolved.display;

                    return (
                      <tr key={scan.id} className="transition-colors hover:bg-accent/40">
                        <td className="px-4 py-3.5">
                          <div className="max-w-[240px] truncate font-medium text-foreground" title={domainName}>{domainName}</div>
                          <div className="mt-0.5 font-mono text-[10.5px] text-muted-foreground" title={scan.id}>{scan.id.substring(0, 8)}…</div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide ${
                            scan.status === 'FAILED' ? 'border-destructive/20 bg-destructive/10 text-destructive' :
                            scan.status === 'QUEUED' ? 'border-border bg-secondary text-muted-foreground' :
                            scan.status === 'COMPLETED' ? 'border-success/20 bg-success/10 text-success' :
                            scan.status === 'SECRETS' || scan.status === 'SECRET_SCAN' ? 'border-primary/20 bg-primary/10 text-primary' :
                            'border-warning/20 bg-warning/10 text-warning'
                          }`}>
                            <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                            {scan.status || 'QUEUED'}
                          </span>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/scans/${scan.id}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-border bg-card text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                              title="Live Scan Console"
                              aria-label="Live Scan Console"
                            >
                              <Activity className="h-3.5 w-3.5 text-primary" />
                            </Link>
                            <Link
                              href={`/reports/${scan.id}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                              title="Audit Report"
                              aria-label="Audit Report"
                            >
                              <FileText className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Discovered Technologies */}
          <div className="min-w-0 max-w-full overflow-hidden rounded-[16px] border border-border bg-card">
            <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
              <h3 className="font-serif text-[18px] font-normal tracking-tight text-foreground">Discovered Technologies</h3>
              <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{technologiesTotal} discovered</span>
            </div>
            <div className="min-w-0 max-w-full overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="px-6 py-3 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Tech ID</th>
                    <th className="px-6 py-3 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Technology</th>
                    <th className="px-6 py-3 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Confidence</th>
                    <th className="px-6 py-3 text-right font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Detected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-[13px] text-muted-foreground">
                  {techFindings.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-12">
                        <div className="flex flex-col items-center justify-center text-center">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                            <Search className="h-4 w-4" strokeWidth={1.75} />
                          </div>
                          <p className="mt-3 text-[13px] font-medium text-foreground">No technologies discovered</p>
                          <p className="mt-1 max-w-[260px] text-[12px] leading-relaxed text-muted-foreground">Fingerprint data will appear after your first scan completes.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                  {(showAllTech ? techFindings : techFindings.slice(0, 5)).map((finding) => (
                    <tr key={finding.id} className="transition-colors hover:bg-accent/40">
                      <td className="px-6 py-3.5 font-mono text-[12px] tabular-nums text-muted-foreground" title={finding.id}>{finding.id.toString().substring(0, 8)}...</td>
                      <td className="px-6 py-3.5 font-mono text-[12px] font-medium text-foreground">{finding.technology}</td>
                      <td className="px-6 py-3.5">
                        <span className="inline-flex items-center rounded-[6px] border border-border bg-secondary px-1.5 py-0.5 font-mono text-[12px] tabular-nums text-foreground">
                          {finding.confidence}%
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right text-[12px] tabular-nums text-muted-foreground">
                        {finding.created_at ? new Date(finding.created_at).toLocaleTimeString() : 'Just now'}
                      </td>
                    </tr>
                  ))}
                  {technologiesTotal > 5 && (
                    <tr>
                      <td colSpan={4} className="border-t border-border px-6 py-3 text-center">
                        <button 
                          onClick={handleToggleShowAllTech}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] px-2 py-1 text-[12px] font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                        >
                          {showAllTech ? 'Show Less' : `Show All (${technologiesTotal})`}
                          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAllTech ? 'rotate-180' : ''}`} />
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Candidate Findings Table */}
        <div className="min-w-0 max-w-full overflow-hidden rounded-[16px] border border-border bg-card">
          <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
            <h3 className="font-serif text-[18px] font-normal tracking-tight text-foreground">Candidate Findings (Nuclei Engine)</h3>
            <span className="shrink-0 font-mono text-[12px] tabular-nums text-muted-foreground">{findingsTotal} results</span>
          </div>
          <div className="min-w-0 max-w-full overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="px-6 py-3 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Finding ID</th>
                  <th className="px-6 py-3 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Vulnerability</th>
                  <th className="px-6 py-3 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Severity</th>
                  <th className="px-6 py-3 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Reasoning</th>
                  <th className="px-6 py-3 text-right font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Discovered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-[13px] text-muted-foreground">
                {findings.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12">
                      <div className="flex flex-col items-center justify-center text-center">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                          <FileText className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                        <p className="mt-3 text-[13px] font-medium text-foreground">No candidate findings</p>
                        <p className="mt-1 max-w-[300px] text-[12px] leading-relaxed text-muted-foreground">Nuclei results will appear here once a scan surfaces potential issues.</p>
                      </div>
                    </td>
                  </tr>
                )}
                {findings.map((finding) => (
                  <tr key={finding.id} className="transition-colors hover:bg-accent/40">
                    <td className="px-6 py-3.5 font-mono text-[12px] tabular-nums text-muted-foreground" title={finding.id}>{finding.id.toString().substring(0, 8)}...</td>
                    <td className="px-6 py-3.5 font-medium text-foreground">{finding.title}</td>
                    <td className="px-6 py-3.5">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[12px] font-medium uppercase tracking-wide ${
                        finding.severity === 'critical' ? 'border-destructive/20 bg-destructive/10 text-destructive' :
                        finding.severity === 'high' ? 'border-primary/20 bg-primary/10 text-primary' :
                        finding.severity === 'medium' ? 'border-warning/20 bg-warning/10 text-warning' :
                        finding.severity === 'low' ? 'border-info/20 bg-info/10 text-info' :
                        'border-border bg-secondary text-muted-foreground'
                      }`}>
                        {finding.severity.toUpperCase()}
                      </span>
                    </td>
                    <td className="max-w-[300px] truncate px-6 py-3.5 text-[12px] text-muted-foreground" title={finding.reasoning}>
                      {finding.reasoning}
                    </td>
                    <td className="px-6 py-3.5 text-right text-[12px] tabular-nums text-muted-foreground">
                      {finding.created_at ? new Date(finding.created_at).toLocaleTimeString() : 'Just now'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* AI Confirmed Findings Table */}
        <div className="min-w-0 max-w-full overflow-hidden rounded-[16px] border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Shield className="h-4 w-4" fill="currentColor" />
              </div>
              <h3 className="font-serif text-[18px] font-normal tracking-tight text-foreground">AI-assisted Verified Findings</h3>
            </div>
            <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{confirmedFindingsTotal} total · Validated by Sentinel Triage</span>
          </div>
          <div className="min-w-0 max-w-full overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="px-6 py-3 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Finding ID</th>
                  <th className="px-6 py-3 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Vulnerability</th>
                  <th className="px-6 py-3 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Severity</th>
                  <th className="px-6 py-3 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Status</th>
                  <th className="px-6 py-3 text-right font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Validated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-[13px] text-muted-foreground">
                {confirmedFindings.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12">
                      <div className="flex flex-col items-center justify-center text-center">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                          <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                        <p className="mt-3 text-[13px] font-medium text-foreground">No verified findings</p>
                        <p className="mt-1 max-w-[300px] text-[12px] leading-relaxed text-muted-foreground">Sentinel Triage will list validated vulnerabilities here.</p>
                      </div>
                    </td>
                  </tr>
                )}
                {confirmedFindings.map((finding) => (
                  <tr key={finding.id} className="transition-colors hover:bg-accent/40">
                    <td className="px-6 py-3.5 font-mono text-[12px] tabular-nums text-muted-foreground" title={finding.id}>{finding.id.toString().substring(0, 8)}...</td>
                    <td className="px-6 py-3.5 font-medium text-foreground">{finding.candidate_findings?.title || 'Unknown'}</td>
                    <td className="px-6 py-3.5">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[12px] font-medium uppercase tracking-wide ${
                        finding.severity === 'critical' ? 'border-destructive/20 bg-destructive/10 text-destructive' :
                        finding.severity === 'high' ? 'border-primary/20 bg-primary/10 text-primary' :
                        finding.severity === 'medium' ? 'border-warning/20 bg-warning/10 text-warning' :
                        finding.severity === 'low' ? 'border-info/20 bg-info/10 text-info' :
                        'border-border bg-secondary text-muted-foreground'
                      }`}>
                        {finding.severity.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      {finding.confirmed ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/20 bg-destructive/10 px-2 py-0.5 font-mono text-[12px] font-medium uppercase tracking-wide text-destructive">
                          <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                          Vulnerable
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-success/20 bg-success/10 px-2 py-0.5 font-mono text-[12px] font-medium uppercase tracking-wide text-success">
                          <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                          False Positive
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-right text-[12px] tabular-nums text-muted-foreground">
                      {finding.created_at ? new Date(finding.created_at).toLocaleTimeString() : 'Just now'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </main>

      {/* Custom Scan Modal */}
      {scanModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="relative max-h-[calc(100vh-2rem)] w-full max-w-[440px] overflow-y-auto rounded-[16px] border border-border bg-card p-6 shadow-2xl shadow-black/10">
            <button 
              onClick={() => setScanModalOpen(false)}
              className="absolute right-4 top-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12"/>
              </svg>
            </button>
            
            <h2 className="mb-1 pr-10 font-serif text-[20px] font-normal tracking-tight text-foreground">Initiate Security Assessment</h2>
            <p className="mb-5 text-[13px] leading-relaxed text-muted-foreground">
              {scanType === 'web' 
                ? 'Launch automated reconnaissance, fingerprinting, and vulnerability scanning.' 
                : 'Clone repository and execute TruffleHog to detect leaked API keys, tokens, and credentials.'}
            </p>

            {/* Target Type Selector */}
            <div className="mb-5 grid grid-cols-2 gap-1 rounded-[10px] border border-border bg-secondary p-1">
              <button
                type="button"
                onClick={() => setScanType('web')}
                className={`cursor-pointer rounded-[8px] py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
                  scanType === 'web'
                    ? 'border border-border bg-card text-foreground shadow-sm'
                    : 'border border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                Web Application
              </button>
              <button
                type="button"
                onClick={() => setScanType('git')}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-[8px] py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
                  scanType === 'git'
                    ? 'border border-border bg-card text-foreground shadow-sm'
                    : 'border border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>GitHub Repo</span>
                <span className="rounded-full border border-border bg-secondary px-1.5 py-0.5 font-mono text-[12px] leading-none text-muted-foreground">Secret</span>
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-foreground mb-1.5">
                  {scanType === 'web' ? 'Target Domain / URL' : 'Git Repository URL'}
                </label>
                <input 
                  autoFocus
                  type="text" 
                  value={scanTarget}
                  onChange={(e) => {
                    setScanTarget(e.target.value);
                    if (scanError) setScanError(null);
                  }}
                  placeholder={scanType === 'web' ? 'e.g. testphp.vulnweb.com or app.example.com' : 'e.g. https://github.com/org/repo.git'}
                  className="h-10 w-full rounded-[8px] border border-border bg-secondary/50 px-3 text-[14px] text-foreground transition-all placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && scanTarget.trim() && !scanLoading) {
                      document.getElementById('start-scan-btn')?.click();
                    }
                  }}
                />
              </div>

              {scanError && (
                <div className="flex items-center gap-2 rounded-[8px] border border-destructive/20 bg-destructive/10 p-3 text-[13px] text-destructive">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
                  <span>{scanError}</span>
                </div>
              )}
              
              <div className="flex justify-end space-x-3 pt-2">
                <button 
                  onClick={() => setScanModalOpen(false)}
                  disabled={scanLoading}
                  className="h-10 cursor-pointer rounded-full px-4 text-[14px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button 
                  id="start-scan-btn"
                  disabled={!scanTarget.trim() || scanLoading}
                  onClick={async () => {
                    setScanError(null);
                    setScanLoading(true);
                    try {
                      const res = await fetch('/api/scans', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ 
                          target: scanTarget.trim(),
                          targetType: scanType
                        })
                      });
                      if (res.ok) {
                        const data = await res.json();
                        setScanModalOpen(false);
                        toast({
                          title: 'Scan queued',
                          description: 'Sentinel is starting the pipeline.',
                          variant: 'success',
                        });
                        if (data.scanId) {
                          router.push(`/scans/${data.scanId}`);
                        } else {
                          fetchDashboardData();
                        }
                      } else {
                        const errData = await res.json().catch(() => null);
                        const message = errData?.error || "Failed to initiate scan.";
                        setScanError(message);
                        toast({
                          title: 'Could not start scan',
                          description: message,
                          variant: 'error',
                        });
                      }
                    } catch (e) {
                      console.error(e);
                      setScanError("Error initiating scan.");
                      toast({
                        title: 'Could not start scan',
                        description: 'An unexpected error occurred. Please try again.',
                        variant: 'error',
                      });
                    } finally {
                      setScanLoading(false);
                    }
                  }}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-primary px-5 text-[14px] font-medium text-primary-foreground shadow-none transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:opacity-50"
                >
                  {scanLoading ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-primary-foreground" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Starting...
                    </>
                  ) : scanType === 'git' ? 'Scan Repository Secrets' : 'Start Web Scan'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
