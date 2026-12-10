'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { 
  Shield, 
  ArrowLeft, 
  Download, 
  Printer, 
  AlertTriangle, 
  CheckCircle2, 
  Layers, 
  Globe, 
  Calendar, 
  Clock, 
  Activity,
  FileText,
  Lock,
  ExternalLink,
  Terminal,
  Code2,
  GitPullRequest,
  Copy,
  Check,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { MonacoDiffViewer, PatchItem } from '@/components/MonacoDiffViewer';
import { SentinelMark } from '@/components/SentinelMark';
import { useToast } from '@/components/Toast';
import { useAnnounce } from '@/components/LiveAnnouncer';
import { formatTargetDisplay } from '@/lib/utils/target-resolver';

interface ReportData {
  meta: {
    reportId: string | null;
    scanId: string;
    target: string;
    baseUrl: string;
    status: string;
    startedAt: string;
    completedAt: string | null;
    generatedAt: string;
  };
  summary: {
    title: string;
    executiveSummary: string;
    urlsMapped: number;
    technologiesFound: number;
    candidateFindingsCount: number;
    confirmedVulnerabilitiesCount: number;
    falsePositivesCount: number;
    severityBreakdown: {
      critical: number;
      high: number;
      medium: number;
      low: number;
    };
  };
  technologies: Array<{ id: string; technology: string; confidence: number }>;
  verifiedFindings: Array<{
    id: string;
    severity: string;
    confirmed: boolean;
    created_at: string;
    candidate_findings: {
      id: string;
      title: string;
      reasoning: string;
      confidence: number;
    };
  }>;
  falsePositives: Array<{
    id: string;
    severity: string;
    confirmed: boolean;
    created_at: string;
    candidate_findings: {
      id: string;
      title: string;
      reasoning: string;
      confidence: number;
    };
  }>;
  patches?: PatchItem[];
}

export default function ReportPage() {
  const params = useParams();
  const scanId = params?.scanId as string;

  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedCurls, setCopiedCurls] = useState<Record<string, boolean>>({});
  const { toast } = useToast();
  const { announce } = useAnnounce();
  const [expandedHttp, setExpandedHttp] = useState<Record<string, boolean>>({});

  const handleCopyCurl = (findingId: string, curlCmd: string) => {
    Promise.resolve(navigator.clipboard?.writeText(curlCmd))
      .then(() => {
        setCopiedCurls(prev => ({ ...prev, [findingId]: true }));
        announce('cURL proof of concept copied to clipboard', 'polite');
        setTimeout(() => {
          setCopiedCurls(prev => ({ ...prev, [findingId]: false }));
        }, 2000);
      })
      .catch(() => {});
  };

  const toggleHttpExpand = (findingId: string) => {
    setExpandedHttp(prev => ({ ...prev, [findingId]: !prev[findingId] }));
  };

  const parseFindingEvidence = (raw: string) => {
    let curlCommand: string | null = null;
    let httpRequest: string | null = null;
    let httpResponse: string | null = null;
    let cleanReasoning = raw;

    // Extract cURL PoC
    const curlMatch = raw.match(/cURL PoC:\r?\n([\s\S]*?)(?=(?:\r?\n\r?\n(?:HTTP Request|HTTP Response|Template|Matched at)|$))/i);
    if (curlMatch && curlMatch[1]) {
      curlCommand = curlMatch[1].trim();
    }

    // Extract HTTP Request
    const reqMatch = raw.match(/HTTP Request:\r?\n([\s\S]*?)(?=(?:\r?\n\r?\n(?:HTTP Response|cURL PoC|Template|Matched at)|$))/i);
    if (reqMatch && reqMatch[1]) {
      httpRequest = reqMatch[1].trim();
    }

    // Extract HTTP Response
    const resMatch = raw.match(/HTTP Response:\r?\n([\s\S]*?)(?=(?:\r?\n\r?\n(?:HTTP Request|cURL PoC|Template|Matched at)|$))/i);
    if (resMatch && resMatch[1]) {
      httpResponse = resMatch[1].trim();
    }

    // Clean reasoning for general evidence display
    cleanReasoning = cleanReasoning
      .replace(/cURL PoC:\r?\n[\s\S]*?(?=(?:\r?\n\r?\n(?:HTTP Request|HTTP Response)|$))/gi, '')
      .replace(/HTTP Request:\r?\n[\s\S]*?(?=(?:\r?\n\r?\n(?:HTTP Response|cURL PoC)|$))/gi, '')
      .replace(/HTTP Response:\r?\n[\s\S]*?(?=(?:\r?\n\r?\n(?:HTTP Request|cURL PoC)|$))/gi, '')
      .trim();

    if (!cleanReasoning) {
      cleanReasoning = raw;
    }

    return { curlCommand, httpRequest, httpResponse, cleanReasoning };
  };

  useEffect(() => {
    if (!scanId) return;

    async function fetchReport() {
      try {
        setLoading(true);
        const res = await fetch(`/api/reports/${scanId}`);
        if (!res.ok) {
          throw new Error(`Failed to load report (${res.status})`);
        }
        const data = await res.json();
        setReport(data);
      } catch (err: any) {
        setError(err.message || 'Error fetching report');
      } finally {
        setLoading(false);
      }
    }

    fetchReport();
  }, [scanId]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJSON = () => {
    window.open(`/api/reports/${scanId}?download=json`, '_blank');
    toast({
      title: 'Report export started',
      description: 'Your JSON audit is downloading.',
      variant: 'info',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center font-sans text-[14px]">
        <div className="flex items-center gap-3 rounded-[10px] border border-border bg-card px-5 py-3 font-mono text-[12px] text-muted-foreground shadow-xs">
          <Activity className="h-4 w-4 animate-spin text-primary" />
          <span>Generating Sentinel Report&hellip;</span>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen bg-background text-foreground p-8 font-sans">
        <div className="max-w-4xl mx-auto">
          <Link href="/" className="inline-flex items-center gap-2 text-[13px] text-muted-foreground hover:text-foreground mb-6 transition-colors">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
          <div className="rounded-xl border border-destructive/25 bg-card px-6 py-12 text-center shadow-xs">
            <AlertTriangle className="h-6 w-6 text-destructive mx-auto mb-3" />
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-destructive">
              Report unavailable
            </p>
            <h2 className="mt-2 text-[20px] font-serif font-medium tracking-tight text-foreground">Report Not Available</h2>
            <p className="mt-2 text-[14px] text-muted-foreground">{error || 'Could not find report for this scan.'}</p>
          </div>
        </div>
      </div>
    );
  }

  const { meta, summary, technologies, verifiedFindings, falsePositives } = report;
  const fpReductionRate = summary.candidateFindingsCount > 0 
    ? Math.round((summary.falsePositivesCount / summary.candidateFindingsCount) * 100)
    : 0;

  const hasPatches = Boolean(report.patches && report.patches.length > 0);
  const sectionNo = {
    summary: '01',
    severity: '02',
    technologies: '03',
    findings: '04',
    patches: '05',
    falsePositives: hasPatches ? '06' : '05',
  };

  const severitySegments = [
    { key: 'critical', value: summary.severityBreakdown.critical, bar: 'bg-destructive' },
    { key: 'high', value: summary.severityBreakdown.high, bar: 'bg-warning' },
    { key: 'medium', value: summary.severityBreakdown.medium, bar: 'bg-info' },
    { key: 'low', value: summary.severityBreakdown.low, bar: 'bg-muted-foreground/50' },
  ];
  const severityTotal = severitySegments.reduce((total, segment) => total + (Number(segment.value) || 0), 0);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans pb-20 transition-colors duration-150">

      {/* Top Action Bar (Hidden on print) */}
      <div className="border-b border-border bg-card sticky top-14 z-30 print:hidden lg:top-0">
        <div className="max-w-6xl mx-auto px-6 h-12 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/reports" className="flex items-center gap-2 text-[13px] text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="h-4 w-4" />
              <span>All Reports</span>
            </Link>
            <div className="h-4 w-px bg-border" />
            <div className="flex items-center gap-2">
              <SentinelMark className="h-4 w-auto" />
              <span className="text-[13px] font-medium text-foreground">Sentinel Audit Export</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleDownloadJSON}
              className="flex items-center gap-2 px-3.5 py-1.5 bg-card hover:bg-secondary text-foreground border border-border rounded-[8px] text-[12.5px] font-medium transition-colors cursor-pointer shadow-xs"
            >
              <Download className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Export JSON</span>
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-1.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-[8px] text-[12.5px] font-medium transition-colors cursor-pointer shadow-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Report Document Container */}
      <main className="max-w-6xl mx-auto px-6 pt-10">
        
        {/* Document Header Card */}
        <header className="relative mb-10 overflow-hidden rounded-xl border border-border bg-card p-7 md:p-8 shadow-xs print:break-inside-avoid">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-border">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <SentinelMark className="h-6 w-auto" />
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  Verified Security Assessment
                </span>
                <span className="font-mono text-[12px] tabular-nums text-muted-foreground">
                  Scan ID: {meta.scanId.slice(0, 8)}
                </span>
              </div>
              <h1 className="text-[28px] md:text-[34px] font-serif font-normal leading-[1.1] tracking-tight text-foreground">
                {formatTargetDisplay(meta.target)}
              </h1>
              <p className="mt-2 flex items-center gap-2 text-[13.5px] text-muted-foreground">
                <Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <a href={meta.baseUrl} target="_blank" rel="noopener noreferrer" className="truncate text-foreground hover:text-primary hover:underline transition-colors">
                  {meta.baseUrl}
                </a>
              </p>
            </div>

            <div className="flex flex-col gap-2 font-mono text-[12px] tabular-nums text-muted-foreground md:text-right">
              <div className="flex items-center md:justify-end gap-2">
                <Calendar className="h-3.5 w-3.5 text-foreground" />
                <span>Generated: {new Date(meta.generatedAt).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center md:justify-end gap-2">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Started: {new Date(meta.startedAt).toLocaleTimeString()}</span>
              </div>
            </div>
          </div>

          {/* Quick Metrics Strip */}
          <div className={`grid grid-cols-2 sm:grid-cols-4 ${report.patches && report.patches.length > 0 ? 'lg:grid-cols-5' : ''} gap-3 pt-6`}>
            <div className="rounded-xl border border-border bg-secondary/50 p-4">
              <div className="font-mono text-[12px] text-muted-foreground">URLs Crawled</div>
              <div className="mt-1.5 font-serif text-[26px] leading-none tabular-nums text-foreground">{summary.urlsMapped}</div>
            </div>
            <div className="rounded-xl border border-border bg-secondary/50 p-4">
              <div className="font-mono text-[12px] text-muted-foreground">Tech Stack Identified</div>
              <div className="mt-1.5 font-serif text-[26px] leading-none tabular-nums text-foreground">{summary.technologiesFound}</div>
            </div>
            <div className="rounded-xl border border-border bg-secondary/50 p-4">
              <div className="font-mono text-[12px] text-muted-foreground">Candidate Findings</div>
              <div className="mt-1.5 font-serif text-[26px] leading-none tabular-nums text-foreground">{summary.candidateFindingsCount}</div>
            </div>
            <div className="rounded-xl border border-success/20 bg-success/5 p-4">
              <div className="flex items-center gap-1.5 font-mono text-[12px] text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                AI Noise Reduction
              </div>
              <div className="mt-1.5 font-serif text-[26px] leading-none tabular-nums text-foreground">{fpReductionRate}%</div>
            </div>
            {report.patches && report.patches.length > 0 && (
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                <div className="flex items-center gap-1.5 font-mono text-[12px] text-muted-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Patches &amp; PRs
                </div>
                <div className="mt-1.5 font-serif text-[26px] leading-none tabular-nums text-foreground">{report.patches.length}</div>
              </div>
            )}
          </div>
        </header>

        {/* Executive Risk Summary */}
        <section className="mb-10 rounded-xl border border-border bg-card p-6 md:p-7 shadow-xs print:break-inside-avoid">
          <div className="mb-4 flex items-center gap-3">
            <span className="font-mono text-[10px] tracking-[0.18em] text-primary/80">{sectionNo.summary}</span>
            <span className="h-3.5 w-px bg-border" />
            <FileText className="h-3.5 w-3.5 text-primary" />
            <h2 className="text-[19px] font-serif font-medium tracking-tight text-foreground">
              Executive Risk Summary
            </h2>
          </div>
          <p className="max-w-[70ch] text-[14.5px] leading-[1.8] text-foreground/90 whitespace-pre-line">
            {summary.executiveSummary?.replace(/<thought>[\s\S]*?<\/thought>/gi, '').trim()}
          </p>
        </section>

        {/* Severity Breakdown Bar */}
        <section className="mb-10 print:break-inside-avoid">
          <div className="mb-4 flex items-center gap-3">
            <span className="font-mono text-[10px] tracking-[0.18em] text-primary/80">{sectionNo.severity}</span>
            <span className="h-3.5 w-px bg-border" />
            <h2 className="text-[19px] font-serif font-medium tracking-tight text-foreground">
              Vulnerability Severity Distribution
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-foreground/80">Critical</span>
                <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
              </div>
              <div className="mt-2 font-serif text-[28px] leading-none tabular-nums text-foreground">
                {summary.severityBreakdown.critical}
              </div>
            </div>
            <div className="rounded-xl border border-warning/20 bg-warning/5 p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-foreground/80">High</span>
                <span className="h-1.5 w-1.5 rounded-full bg-warning" />
              </div>
              <div className="mt-2 font-serif text-[28px] leading-none tabular-nums text-foreground">
                {summary.severityBreakdown.high}
              </div>
            </div>
            <div className="rounded-xl border border-info/20 bg-info/5 p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-foreground/80">Medium</span>
                <span className="h-1.5 w-1.5 rounded-full bg-info" />
              </div>
              <div className="mt-2 font-serif text-[28px] leading-none tabular-nums text-foreground">
                {summary.severityBreakdown.medium}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-secondary/60 p-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-foreground/80">Low</span>
                <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
              </div>
              <div className="mt-2 font-serif text-[28px] leading-none tabular-nums text-foreground">
                {summary.severityBreakdown.low}
              </div>
            </div>
          </div>
          <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-border" aria-hidden="true">
            {severityTotal > 0 && severitySegments.map(segment => (
              segment.value > 0 ? (
                <span
                  key={segment.key}
                  className={`${segment.bar} h-full`}
                  style={{ width: `${(segment.value / severityTotal) * 100}%` }}
                />
              ) : null
            ))}
          </div>
        </section>

        {/* Identified Technologies */}
        <section className="mb-10 rounded-xl border border-border bg-card p-6 md:p-7 shadow-xs print:break-inside-avoid">
          <div className="mb-4 flex items-center gap-3">
            <span className="font-mono text-[10px] tracking-[0.18em] text-primary/80">{sectionNo.technologies}</span>
            <span className="h-3.5 w-px bg-border" />
            <Layers className="h-3.5 w-3.5 text-primary" />
            <h2 className="text-[19px] font-serif font-medium tracking-tight text-foreground">
              Fingerprinted Attack Surface &amp; Tech Stack
            </h2>
          </div>
          {technologies.length === 0 ? (
            <p className="font-mono text-[12px] text-muted-foreground">No custom framework fingerprints detected.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {technologies.map(t => (
                <span 
                  key={t.id}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-border bg-secondary/60 px-2.5 py-1 font-mono text-[12px] text-foreground"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  {t.technology}
                </span>
              ))}
            </div>
          )}
        </section>

        {/* AI-Confirmed Vulnerabilities Section */}
        <section className="mb-10">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[10px] tracking-[0.18em] text-primary/80">{sectionNo.findings}</span>
              <span className="h-3.5 w-px bg-border" />
              <Shield className="h-3.5 w-3.5 text-destructive" fill="currentColor" />
              <h2 className="text-[19px] font-serif font-medium tracking-tight text-foreground">
                Confirmed High-Risk Vulnerabilities
              </h2>
            </div>
            <span className="font-mono text-[12px] tabular-nums text-muted-foreground">
              {verifiedFindings.length} Confirmed Issue{verifiedFindings.length === 1 ? '' : 's'}
            </span>
          </div>

          {verifiedFindings.length === 0 ? (
            <div className="rounded-xl border border-success/20 bg-success/5 px-6 py-10 text-center print:break-inside-avoid">
              <CheckCircle2 className="h-6 w-6 text-success mx-auto mb-2" />
              <h3 className="text-[16px] font-serif font-medium tracking-tight text-foreground">No Critical Flaws Confirmed</h3>
              <p className="mx-auto mt-1 max-w-[52ch] text-[13px] leading-relaxed text-muted-foreground">
                Sentinel verified all candidate alerts and filtered out noisy findings.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {verifiedFindings.map(finding => {
                const evidence = parseFindingEvidence(finding.candidate_findings?.reasoning || '');
                const relatedPatch = report.patches?.find(p => p.findingId === finding.id);

                return (
                  <article 
                    key={finding.id}
                    className="break-inside-avoid rounded-xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-primary/30 print:break-inside-avoid"
                  >
                    <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-foreground ${
                          finding.severity === 'critical' ? 'border-destructive/30 bg-destructive/10' :
                          finding.severity === 'high' ? 'border-warning/30 bg-warning/10' :
                          finding.severity === 'medium' ? 'border-info/30 bg-info/10' :
                          'border-border bg-secondary'
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${
                            finding.severity === 'critical' ? 'bg-destructive' :
                            finding.severity === 'high' ? 'bg-warning' :
                            finding.severity === 'medium' ? 'bg-info' :
                            'bg-muted-foreground'
                          }`} />
                          {finding.severity}
                        </span>
                        <h3 className="font-serif text-[17px] font-medium leading-snug tracking-tight text-foreground">
                          {finding.candidate_findings?.title || 'Vulnerability Finding'}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {relatedPatch && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-primary">
                            <GitPullRequest className="h-3 w-3" />
                            Auto-Patch Ready
                          </span>
                        )}
                        <span className="font-mono text-[12px] tabular-nums text-muted-foreground">
                          ID: {finding.id.slice(0, 8)}
                        </span>
                      </div>
                    </div>

                    {/* Technical Evidence */}
                    <div className="mt-5">
                      <h4 className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground">
                        Technical Evidence &amp; Extraction
                      </h4>
                      <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-border bg-muted/40 p-4 font-mono text-[12px] leading-relaxed text-foreground">
                        {evidence.cleanReasoning || 'No raw evidence payload available.'}
                      </pre>
                    </div>

                    {/* Deterministic cURL PoC Replay */}
                    {evidence.curlCommand && (
                      <div className="mt-4 overflow-hidden rounded-lg border border-border">
                        <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Terminal className="h-3.5 w-3.5 shrink-0 text-primary" />
                            <span className="truncate font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-foreground">
                              Reproducible cURL PoC
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyCurl(finding.id, evidence.curlCommand!)}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border border-border bg-card px-2.5 py-1 font-mono text-[12px] text-foreground transition-colors hover:bg-secondary cursor-pointer shadow-xs"
                          >
                            {copiedCurls[finding.id] ? (
                              <>
                                <Check className="h-3 w-3 text-success" />
                                <span className="text-success">Copied cURL</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy cURL PoC</span>
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="overflow-x-auto whitespace-pre-wrap bg-muted/30 p-4 font-mono text-[12px] leading-relaxed text-foreground select-all">
                          {evidence.curlCommand}
                        </pre>
                      </div>
                    )}

                    {/* Raw HTTP Interaction Stream (-irr) */}
                    {(evidence.httpRequest || evidence.httpResponse) && (
                      <div className="mt-4 overflow-hidden rounded-lg border border-border">
                        <button
                          onClick={() => toggleHttpExpand(finding.id)}
                          className="w-full px-4 py-2.5 bg-muted/30 hover:bg-muted/50 transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Code2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            <span className="truncate font-mono text-[10.5px] font-medium text-muted-foreground uppercase tracking-[0.12em]">
                              Raw HTTP Interaction Stream (-irr Evidence)
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                            <span>{expandedHttp[finding.id] ? 'Hide' : 'Inspect'} Stream</span>
                            {expandedHttp[finding.id] ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          </div>
                        </button>

                        {expandedHttp[finding.id] && (
                          <div className="space-y-4 border-t border-border bg-muted/20 p-4">
                            {evidence.httpRequest && (
                              <div>
                                <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground">
                                  Raw HTTP Request Sent
                                </div>
                                <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-border bg-card p-3 font-mono text-[12px] leading-relaxed text-foreground">
                                  {evidence.httpRequest}
                                </pre>
                              </div>
                            )}
                            {evidence.httpResponse && (
                              <div>
                                <div className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground">
                                  Raw HTTP Response Received
                                </div>
                                <pre className="max-h-[260px] overflow-x-auto whitespace-pre-wrap rounded-lg border border-border bg-card p-3 font-mono text-[12px] leading-relaxed text-muted-foreground">
                                  {evidence.httpResponse}
                                </pre>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Autonomous Code Fixes & GitHub Pull Requests */}
        {report.patches && report.patches.length > 0 && (
          <section className="mb-10">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] tracking-[0.18em] text-primary/80">{sectionNo.patches}</span>
                <span className="h-3.5 w-px bg-border" />
                <GitPullRequest className="h-3.5 w-3.5 text-primary" />
                <h2 className="text-[19px] font-serif font-medium tracking-tight text-foreground">
                  Autonomous Code Fixes &amp; Verified Patches
                  <span className="ml-2 font-mono text-[12px] font-normal tabular-nums text-muted-foreground">({report.patches.length})</span>
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  Self-Healing Sandbox Verified
                </span>
                <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                  AST Mapped &amp; Synced
                </span>
              </div>
            </div>

            <div className="space-y-4">
              {report.patches.map((patch, idx) => (
                <MonacoDiffViewer key={patch.findingId || idx} patch={patch} />
              ))}
            </div>
          </section>
        )}

        {/* False Positive AI Filtering Section */}
        <section className="mb-10">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[10px] tracking-[0.18em] text-primary/80">{sectionNo.falsePositives}</span>
              <span className="h-3.5 w-px bg-border" />
              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
              <h2 className="text-[19px] font-serif font-medium tracking-tight text-foreground">
                Triaged False Positives
                <span className="ml-2 font-sans text-[12px] font-normal text-muted-foreground">Filtered out by AI-assisted triage</span>
              </h2>
            </div>
            <span className="font-mono text-[12px] tabular-nums text-muted-foreground">
              {falsePositives.length} Eliminated
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs print:break-inside-avoid">
            <table className="w-full min-w-[560px] text-left text-[12px]">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="px-6 py-2.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Candidate Alert</th>
                  <th className="px-6 py-2.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Original Severity</th>
                  <th className="px-6 py-2.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">AI Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-foreground">
                {falsePositives.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-6 py-10 text-center">
                      <CheckCircle2 className="mx-auto mb-2 h-5 w-5 text-success" />
                      <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
                        No false positives detected
                      </span>
                    </td>
                  </tr>
                ) : (
                  falsePositives.map(fp => (
                    <tr key={fp.id} className="transition-colors hover:bg-muted/30">
                      <td className="px-6 py-3.5 font-medium text-foreground">
                        {fp.candidate_findings?.title || 'Unknown alert'}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                        {fp.severity}
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[12px] text-foreground">
                          <span className="h-1.5 w-1.5 rounded-full bg-success" />
                          Filtered (False Positive)
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Footer Note */}
        <footer className="flex flex-col items-center justify-between gap-2 border-t border-border pt-8 font-mono text-[12px] text-muted-foreground sm:flex-row print:break-inside-avoid">
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-foreground" />
            <span className="uppercase tracking-[0.12em]">Confidential Security Audit Report</span>
          </div>
          <div className="text-center sm:text-right">
            Powered by Sentinel Autonomous Security Engine
          </div>
        </footer>

      </main>
    </div>
  );
}
