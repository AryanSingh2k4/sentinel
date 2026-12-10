'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Shield, 
  Key, 
  Lock, 
  GitBranch, 
  Terminal, 
  AlertTriangle, 
  CheckCircle2, 
  ExternalLink,
  Copy,
  Check,
  Search,
  RefreshCw,
  Eye,
  EyeOff,
  FileCode,
  User,
  Clock,
  Activity,
  Sparkles,
  ShieldAlert,
  ChevronDown,
  LogOut,
  Settings,
  GitCommit,
  Flame,
  ArrowRight,
  Filter,
  X,
  AlertOctagon,
  FileText,
  Loader2
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { CustomDropdown } from '@/components/CustomDropdown';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogPopup,
  DialogPortal,
  DialogTitle,
  DialogViewport,
} from '@/components/ui/dialog';
import { formatTargetDisplay } from '@/lib/utils/target-resolver';

interface SecretItem {
  id: string;
  scanId: string;
  title: string;
  severity: string;
  confidence: number;
  reasoning: string;
  detector: string;
  fileLocation: string;
  commit: string | null;
  author: string | null;
  secretSnippet: string | null;
  verifiedLive: boolean;
  triageStatus: 'CONFIRMED' | 'FALSE_POSITIVE' | 'PENDING';
  confirmed: boolean | null;
  isFalsePositive: boolean;
  repoTarget: string;
  createdAt: string;
}

interface ScanItem {
  id: string;
  target: string;
  status: string;
  started_at: string | null;
  completed_at: string | null;
  duration: string;
  secretsCount: number;
  verifiedCount: number;
}

interface Metrics {
  totalRepositoriesAudited: number;
  verifiedActiveKeysCount: number;
  totalSecretsCount: number;
  falsePositivesFilteredCount: number;
  detectorBreakdown: Record<string, number>;
}

export default function GitHubScannerPage() {
  const router = useRouter();
  
  // Data States
  const [metrics, setMetrics] = useState<Metrics>({
    totalRepositoriesAudited: 0,
    verifiedActiveKeysCount: 0,
    totalSecretsCount: 0,
    falsePositivesFilteredCount: 0,
    detectorBreakdown: {},
  });
  const [secrets, setSecrets] = useState<SecretItem[]>([]);
  const [scans, setScans] = useState<ScanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Scan Launcher State
  const [repoUrl, setRepoUrl] = useState('');
  const [startingScan, setStartingScan] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  // Filter & Navigation States
  const [activeTab, setActiveTab] = useState<'inventory' | 'history'>('inventory');
  const [selectedDetector, setSelectedDetector] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified' | 'pattern' | 'fp'>('all');
  
  // UI Helpers
  const [selectedSecret, setSelectedSecret] = useState<SecretItem | null>(null);
  const secretTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch current user
  useEffect(() => {
    async function loadUser() {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      setUserEmail(data.user?.email || 'SecOps Operator');
    }
    loadUser();
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch all Secret Telemetry from API
  const fetchData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    try {
      const res = await fetch('/api/secrets');
      if (res.ok) {
        const data = await res.json();
        setMetrics(data.metrics || {
          totalRepositoriesAudited: 0,
          verifiedActiveKeysCount: 0,
          totalSecretsCount: 0,
          falsePositivesFilteredCount: 0,
          detectorBreakdown: {},
        });
        setSecrets(data.secrets || []);
        setScans(data.scans || []);
      }
    } catch (err: any) {
      console.error('Failed to fetch secret scanner telemetry:', err?.message || err);
    } finally {
      setLoading(false);
      if (isManualRefresh) setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();

    // Auto-refresh every 5s for active scan updates
    const interval = setInterval(() => {
      fetchData();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Start Secret Scan Handler
  const handleStartScan = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = repoUrl.trim();
    if (!target) return;

    setStartingScan(true);
    setScanError(null);

    try {
      const res = await fetch('/api/scans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target,
          targetType: 'git',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.scanId) {
          router.push(`/scans/${data.scanId}`);
        } else {
          setRepoUrl('');
          fetchData();
        }
      } else {
        const err = await res.json().catch(() => ({}));
        setScanError(err.error || 'Failed to initiate secret scan.');
      }
    } catch (err: any) {
      setScanError(err?.message || 'Network error initiating secret scan.');
    } finally {
      setStartingScan(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const toggleReveal = (id: string) => {
    setRevealedSecrets(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  // Filtered Secrets List
  const filteredSecrets = useMemo(() => {
    return secrets.filter(secret => {
      // Detector Filter
      if (selectedDetector !== 'all' && secret.detector.toLowerCase() !== selectedDetector.toLowerCase()) {
        return false;
      }

      // Status Filter
      if (statusFilter === 'verified' && !secret.verifiedLive) return false;
      if (statusFilter === 'pattern' && (secret.verifiedLive || secret.isFalsePositive)) return false;
      if (statusFilter === 'fp' && !secret.isFalsePositive) return false;

      // Search Query
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesFile = secret.fileLocation.toLowerCase().includes(q);
        const matchesRepo = secret.repoTarget.toLowerCase().includes(q);
        const matchesDetector = secret.detector.toLowerCase().includes(q);
        const matchesAuthor = secret.author?.toLowerCase().includes(q);
        const matchesCommit = secret.commit?.toLowerCase().includes(q);
        const matchesSnippet = secret.secretSnippet?.toLowerCase().includes(q);
        return matchesFile || matchesRepo || matchesDetector || matchesAuthor || matchesCommit || matchesSnippet;
      }

      return true;
    });
  }, [secrets, selectedDetector, statusFilter, searchQuery]);

  // Detector Breakdown Sorted List
  const detectorList = useMemo(() => {
    const entries = Object.entries(metrics.detectorBreakdown || {});
    return entries.sort((a, b) => b[1] - a[1]);
  }, [metrics.detectorBreakdown]);

  return (
    <div className="min-h-screen bg-background font-sans text-foreground transition-colors duration-150">
      {/* Top Header Navigation */}

      {/* Main Container */}
      <main className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Scanner Hero / Input Card */}
        <div className="bg-card border border-border rounded-[16px] p-6 md:p-8 shadow-none relative overflow-hidden">
          <div className="hidden xl:flex absolute top-8 right-8 items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            <span>TruffleHog key verification</span>
          </div>

          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-primary">
                <Sparkles className="h-3 w-3" />
                <span>Secret Exposure Audit</span>
              </span>
              <span className="h-3 w-px bg-border" />
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                Full Repository SAST + Secret Audit + Autonomous Code Fixer
              </span>
            </div>

            <h1 className="text-[30px] sm:text-[34px] font-serif font-normal text-foreground tracking-tight leading-[1.15] mb-3">
              GitHub Code Security & Vulnerability Scanner
            </h1>
            <p className="text-[14px] text-muted-foreground leading-relaxed mb-7 max-w-2xl">
              Audit entire codebases for OWASP Top 10 vulnerabilities (SQL Injection, XSS, RCE, Path Traversal, SSRF) alongside leaked secrets across full Git histories. Sentinel autonomously validates exploitability, synthesizes AST-verified code fixes, and dispatches GitHub Pull Requests.
            </p>

            {/* Input Form */}
            <form onSubmit={handleStartScan} className="space-y-3">
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                  Repository target
                </span>
                <span className="hidden sm:inline font-mono text-[10px] text-muted-foreground/70">
                  HTTPS or SSH
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
                    <GitBranch className="h-4 w-4 text-primary" />
                  </div>
                  <input
                    type="text"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://github.com/owner/repo"
                    aria-label="Repository URL"
                    className="w-full h-[52px] md:h-[56px] pl-10 pr-4 bg-background border border-border focus:border-primary focus:ring-2 focus:ring-primary/15 rounded-[10px] text-[14px] text-foreground placeholder:text-muted-foreground/60 placeholder:font-mono outline-none transition-shadow font-mono"
                    disabled={startingScan}
                  />
                </div>

                <button
                  type="submit"
                  disabled={!repoUrl.trim() || startingScan}
                  className="px-6 h-[52px] md:h-[56px] bg-primary hover:bg-primary-hover text-primary-foreground font-medium rounded-[10px] text-[14px] transition-colors border border-transparent disabled:border-border disabled:bg-secondary disabled:text-muted-foreground disabled:hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-100 flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                >
                  {startingScan ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Ingesting & Auditing...</span>
                    </>
                  ) : (
                    <>
                      <Shield className="h-4 w-4" />
                      <span>Audit & Patch Repository</span>
                    </>
                  )}
                </button>
              </div>

              {/* Sample Targets */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[12px] text-muted-foreground">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground/80">
                  Sample repos
                </span>
                <button
                  type="button"
                  onClick={() => setRepoUrl('https://github.com/trufflesecurity/test-keys')}
                  className="px-2.5 py-1 bg-secondary hover:bg-accent text-muted-foreground hover:text-foreground border border-border rounded-[8px] font-mono text-[12px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                >
                  trufflesecurity/test-keys
                </button>
                <button
                  type="button"
                  onClick={() => setRepoUrl('https://github.com/expressjs/express')}
                  className="px-2.5 py-1 bg-secondary hover:bg-accent text-muted-foreground hover:text-foreground border border-border rounded-[8px] font-mono text-[12px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                >
                  expressjs/express
                </button>
                <button
                  type="button"
                  onClick={() => setRepoUrl('https://github.com/facebook/react')}
                  className="px-2.5 py-1 bg-secondary hover:bg-accent text-muted-foreground hover:text-foreground border border-border rounded-[8px] font-mono text-[12px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                >
                  facebook/react
                </button>
              </div>

              {scanError && (
                <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-[10px] text-destructive text-[13px] flex items-center gap-2 mt-3">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{scanError}</span>
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Total Repositories Audited */}
          <div className="bg-card border border-border hover:border-primary/40 rounded-[14px] p-5 transition-colors shadow-none">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground/70 mb-1">
                  Coverage
                </span>
                <span className="text-[12px] font-medium text-muted-foreground">Repositories Audited</span>
              </div>
              <div className="h-8 w-8 shrink-0 rounded-[8px] bg-secondary flex items-center justify-center text-primary border border-border">
                <GitBranch className="h-4 w-4" />
              </div>
            </div>
            <div className="text-[34px] leading-none font-serif tabular-nums font-normal text-foreground tracking-tight mb-2.5">
              {metrics.totalRepositoriesAudited}
            </div>
            <p className="text-[12px] text-muted-foreground flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Full git commit histories analyzed
            </p>
          </div>

          {/* Verified Live Keys (Critical Exposure) */}
          <div className="bg-card border border-destructive/30 hover:border-destructive/50 rounded-[14px] p-5 transition-colors shadow-none">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-destructive/70 mb-1">
                  Exposure
                </span>
                <span className="text-[12px] font-medium text-destructive flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5" />
                  Verified Live Keys
                </span>
              </div>
              <div className="h-8 w-8 shrink-0 rounded-[8px] bg-destructive/10 flex items-center justify-center text-destructive border border-destructive/20">
                <Key className="h-4 w-4" />
              </div>
            </div>
            <div className="text-[34px] leading-none font-serif tabular-nums font-normal text-destructive tracking-tight mb-2.5">
              {metrics.verifiedActiveKeysCount}
            </div>
            <p className="text-[12px] text-muted-foreground flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
              Active credentials callable right now
            </p>
          </div>

          {/* Total Secrets Detected */}
          <div className="bg-card border border-border hover:border-primary/40 rounded-[14px] p-5 transition-colors shadow-none">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground/70 mb-1">
                  Detection
                </span>
                <span className="text-[12px] font-medium text-muted-foreground">Total Secrets Detected</span>
              </div>
              <div className="h-8 w-8 shrink-0 rounded-[8px] bg-secondary flex items-center justify-center text-foreground border border-border">
                <Lock className="h-4 w-4" />
              </div>
            </div>
            <div className="text-[34px] leading-none font-serif tabular-nums font-normal text-foreground tracking-tight mb-2.5">
              {metrics.totalSecretsCount}
            </div>
            <p className="text-[12px] text-muted-foreground flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-warning" />
              Across all detectors and branches
            </p>
          </div>

          {/* False Positives Filtered */}
          <div className="bg-card border border-border hover:border-primary/40 rounded-[14px] p-5 transition-colors shadow-none">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground/70 mb-1">
                  Triage
                </span>
                <span className="text-[12px] font-medium text-muted-foreground">False Positives Filtered</span>
              </div>
              <div className="h-8 w-8 shrink-0 rounded-[8px] bg-success/10 flex items-center justify-center text-success border border-success/20">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="text-[34px] leading-none font-serif tabular-nums font-normal text-success tracking-tight mb-2.5">
              {metrics.falsePositivesFilteredCount}
            </div>
            <p className="text-[12px] text-muted-foreground flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              Dismissed by Sentinel triage
            </p>
          </div>

        </div>

        {/* Detector Breakdown Pills */}
        {detectorList.length > 0 && (
          <div className="p-4 bg-card border border-border rounded-[12px] flex flex-col md:flex-row md:items-center gap-3">
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-[0.14em] shrink-0 flex items-center gap-1.5">
              <Filter className="h-3 w-3 text-primary" />
              <span>Detector Spectrum</span>
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setSelectedDetector('all')}
                className={`px-3 h-8 rounded-[8px] text-[12px] font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40 ${
                  selectedDetector === 'all'
                    ? 'bg-primary text-primary-foreground border border-primary shadow-none'
                    : 'bg-card text-foreground hover:bg-secondary border border-border'
                }`}
              >
                All Detectors ({secrets.length})
              </button>

              {detectorList.map(([name, count]) => (
                <button
                  key={name}
                  onClick={() => setSelectedDetector(selectedDetector === name ? 'all' : name)}
                  className={`px-3 h-8 rounded-[8px] text-[12px] font-medium transition-colors cursor-pointer flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40 ${
                    selectedDetector === name
                      ? 'bg-primary text-primary-foreground border border-primary shadow-none'
                      : 'bg-card text-foreground hover:bg-secondary border border-border'
                  }`}
                >
                  <span>{name}</span>
                  <span className={`text-[10px] leading-none px-1.5 py-1 rounded-[4px] font-mono ${
                    selectedDetector === name ? 'bg-primary-foreground/20 text-current' : 'bg-secondary text-muted-foreground border border-border'
                  }`}>
                    {count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Main Section Header with Tabs */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-3">
            
            {/* Primary Tab Switcher */}
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-secondary/60 border border-border rounded-[10px]">
              <button
                onClick={() => setActiveTab('inventory')}
                className={`h-8 px-3 text-[12px] font-medium rounded-[7px] transition-colors flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40 ${
                  activeTab === 'inventory'
                    ? 'bg-card text-foreground border border-border shadow-none'
                    : 'border border-transparent text-muted-foreground hover:text-foreground hover:bg-card/60'
                }`}
              >
                <Key className={`h-3.5 w-3.5 ${activeTab === 'inventory' ? 'text-primary' : ''}`} />
                <span>Exposed Secrets Inventory</span>
                <span className="text-[10px] leading-none px-1.5 py-1 rounded-[4px] bg-secondary text-foreground border border-border font-mono">
                  {secrets.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('history')}
                className={`h-8 px-3 text-[12px] font-medium rounded-[7px] transition-colors flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40 ${
                  activeTab === 'history'
                    ? 'bg-card text-foreground border border-border shadow-none'
                    : 'border border-transparent text-muted-foreground hover:text-foreground hover:bg-card/60'
                }`}
              >
                <GitBranch className={`h-3.5 w-3.5 ${activeTab === 'history' ? 'text-primary' : ''}`} />
                <span>Repository Scan History</span>
                <span className="text-[10px] leading-none px-1.5 py-1 rounded-[4px] bg-secondary text-muted-foreground border border-border font-mono">
                  {scans.length}
                </span>
              </button>
            </div>

            {/* Quick Filters for Secrets Inventory Tab */}
            {activeTab === 'inventory' && (
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Search Box */}
                <div className="relative">
                  <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search file, commit, key..."
                    className="h-9 pl-8 pr-8 bg-background border border-border rounded-[8px] text-[12px] text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 w-52 sm:w-64 transition-shadow"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-[4px] text-muted-foreground hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                {/* Custom Verification Status Filter */}
                <CustomDropdown<'all' | 'verified' | 'pattern' | 'fp'>
                  value={statusFilter}
                  onChange={(val) => setStatusFilter(val)}
                  options={[
                    { value: 'all', label: 'All Verification Statuses' },
                    { value: 'verified', label: 'Live Active Keys Only', dotColor: 'bg-destructive' },
                    { value: 'pattern', label: 'Pattern Matches Only', dotColor: 'bg-warning' },
                    { value: 'fp', label: 'False Positives Filtered', dotColor: 'bg-muted-foreground' },
                  ]}
                />
              </div>
            )}
          </div>

          {/* TAB 1: EXPOSED SECRETS INVENTORY */}
          {activeTab === 'inventory' && (
            <div className="bg-card border border-border rounded-[14px] overflow-hidden shadow-none">
              {loading ? (
                <div className="p-16 text-center text-muted-foreground flex items-center justify-center gap-3 font-mono text-[13px]">
                  <Activity className="h-5 w-5 animate-spin text-primary" />
                  <span>Loading secret telemetry...</span>
                </div>
              ) : filteredSecrets.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <div className="mx-auto mb-4 h-11 w-11 rounded-[10px] bg-secondary border border-border flex items-center justify-center text-muted-foreground">
                    <Key className="h-5 w-5" />
                  </div>
                  <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-2">
                    Inventory
                  </span>
                  <h3 className="text-[17px] font-sans font-medium text-foreground">
                    {searchQuery || selectedDetector !== 'all' || statusFilter !== 'all'
                      ? 'No Secrets Matched Current Filters'
                      : 'No Exposed Secrets Detected Yet'}
                  </h3>
                  <p className="text-[13px] text-muted-foreground mt-1.5 max-w-md mx-auto leading-relaxed">
                    {searchQuery || selectedDetector !== 'all' || statusFilter !== 'all'
                      ? 'Try clearing the search query or detector filter to view all findings.'
                      : 'Run a new secret scan using the hero input above to audit a repository.'}
                  </p>
                  {(searchQuery || selectedDetector !== 'all' || statusFilter !== 'all') && (
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedDetector('all');
                        setStatusFilter('all');
                      }}
                      className="mt-4 px-4 h-9 bg-primary hover:bg-primary-hover text-primary-foreground text-[12px] font-medium rounded-[8px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-[13px] border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-muted-foreground text-[10.5px] font-mono uppercase tracking-[0.08em]">
                        <th className="px-5 py-3 font-medium whitespace-nowrap">Detector Type</th>
                        <th className="px-5 py-3 font-medium whitespace-nowrap">Target Repo</th>
                        <th className="px-5 py-3 font-medium whitespace-nowrap">File Location</th>
                        <th className="px-5 py-3 font-medium whitespace-nowrap">Author / Commit</th>
                        <th className="px-5 py-3 font-medium whitespace-nowrap">Secret Snippet</th>
                        <th className="px-5 py-3 font-medium whitespace-nowrap">Live Verification</th>
                        <th className="px-5 py-3 font-medium text-right whitespace-nowrap">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-muted-foreground">
                      {filteredSecrets.map((secret) => {
                        const isRevealed = revealedSecrets[secret.id];

                        return (
                          <tr 
                            key={secret.id}
                            className="hover:bg-accent/50 transition-colors group"
                          >
                            {/* Detector Type */}
                            <td className="px-5 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                                <span className="text-[13px] font-medium text-foreground">
                                  {secret.detector}
                                </span>
                              </div>
                              <span className={`inline-flex items-center mt-1.5 px-2 py-0.5 text-[12px] leading-none font-mono uppercase tracking-wide rounded-full border ${
                                secret.severity === 'critical' 
                                  ? 'bg-destructive/10 text-destructive border-destructive/25' 
                                  : 'bg-warning/10 text-warning border-warning/25'
                              }`}>
                                {secret.severity}
                              </span>
                            </td>

                            {/* Target Repo */}
                            <td className="px-5 py-4 max-w-[200px] truncate">
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <GitBranch className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                <span className="truncate font-mono text-[12px]" title={secret.repoTarget}>
                                  {formatTargetDisplay(secret.repoTarget, { shortGit: true })}
                                </span>
                              </div>
                            </td>

                            {/* File Location */}
                            <td className="px-5 py-4 max-w-[220px]">
                              <div className="flex items-center gap-1.5">
                                <FileCode className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                <span 
                                  className="font-mono text-[12px] text-foreground truncate"
                                  title={secret.fileLocation}
                                >
                                  {secret.fileLocation}
                                </span>
                                <button
                                  onClick={() => handleCopy(secret.fileLocation, `file-${secret.id}`)}
                                  title="Copy file path"
                                  className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-[4px] hover:bg-secondary cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                                >
                                  {copiedKey === `file-${secret.id}` ? (
                                    <Check className="h-3 w-3 text-success" />
                                  ) : (
                                    <Copy className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                  )}
                                </button>
                              </div>
                            </td>

                            {/* Author / Commit */}
                            <td className="px-5 py-4 max-w-[180px]">
                              <div className="space-y-1">
                                {secret.author && (
                                  <div className="text-[12px] text-muted-foreground truncate flex items-center gap-1" title={secret.author}>
                                    <User className="h-3 w-3 text-muted-foreground shrink-0" />
                                    <span className="truncate">{secret.author}</span>
                                  </div>
                                )}
                                {secret.commit && (
                                  <div className="flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                                    <GitCommit className="h-3 w-3 text-foreground" />
                                    <span>{secret.commit.substring(0, 7)}</span>
                                  </div>
                                )}
                                {!secret.author && !secret.commit && (
                                  <span className="text-[11px] text-muted-foreground font-mono">Working Tree</span>
                                )}
                              </div>
                            </td>

                            {/* Secret Snippet */}
                            <td className="px-5 py-4 max-w-[200px]">
                              {secret.secretSnippet ? (
                                <div className="flex items-center gap-1.5 bg-secondary px-2.5 py-1.5 rounded-[6px] border border-border font-mono text-[12px] text-foreground">
                                  <span className="truncate">
                                    {isRevealed ? secret.secretSnippet : '••••••••••••••••••••'}
                                  </span>
                                  <button
                                    onClick={() => toggleReveal(secret.id)}
                                    title={isRevealed ? 'Hide secret' : 'Reveal redacted preview'}
                                    className="text-muted-foreground hover:text-foreground p-0.5 rounded-[4px] hover:bg-card transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                                  >
                                    {isRevealed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                                  </button>
                                  <button
                                    onClick={() => handleCopy(secret.secretSnippet || '', `snippet-${secret.id}`)}
                                    title="Copy snippet"
                                    className="text-muted-foreground hover:text-foreground p-0.5 rounded-[4px] hover:bg-card transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                                  >
                                    {copiedKey === `snippet-${secret.id}` ? (
                                      <Check className="h-3 w-3 text-success" />
                                    ) : (
                                      <Copy className="h-3 w-3" />
                                    )}
                                  </button>
                                </div>
                              ) : (
                                <span className="text-muted-foreground font-mono text-[12px]">Redacted by detector</span>
                              )}
                            </td>

                            {/* Live Verification Badge */}
                            <td className="px-5 py-4 whitespace-nowrap">
                              {secret.isFalsePositive ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success/10 border border-success/25 text-success text-[12px] leading-none font-mono">
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>AI FILTERED (FP)</span>
                                </span>
                              ) : secret.verifiedLive ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-destructive/10 border border-destructive/25 text-destructive text-[12px] leading-none font-mono font-medium tracking-wide">
                                  <Flame className="h-3 w-3" />
                                  <span>LIVE ACTIVE KEY</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning/10 border border-warning/25 text-warning text-[12px] leading-none font-mono">
                                  <AlertTriangle className="h-3 w-3" />
                                  <span>PATTERN MATCH</span>
                                </span>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="px-5 py-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    secretTriggerRef.current = event.currentTarget;
                                    setSelectedSecret(secret);
                                  }}
                                  className="inline-flex items-center h-8 px-3 bg-card hover:bg-accent text-foreground rounded-[8px] text-[12px] font-medium border border-border hover:border-foreground/20 transition-colors cursor-pointer shadow-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                                >
                                  Inspect
                                </button>
                                {secret.scanId && (
                                  <Link
                                    href={`/reports/${secret.scanId}`}
                                    title="View Audit Report"
                                    className="inline-flex items-center justify-center h-8 w-8 rounded-[8px] text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </Link>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: REPOSITORY SCAN HISTORY */}
          {activeTab === 'history' && (
            <div className="bg-card border border-border rounded-[14px] overflow-hidden shadow-none">
              {loading ? (
                <div className="p-16 text-center text-muted-foreground flex items-center justify-center gap-3 font-mono text-[13px]">
                  <Activity className="h-5 w-5 animate-spin text-primary" />
                  <span>Loading scan history...</span>
                </div>
              ) : scans.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <div className="mx-auto mb-4 h-11 w-11 rounded-[10px] bg-secondary border border-border flex items-center justify-center text-muted-foreground">
                    <GitBranch className="h-5 w-5" />
                  </div>
                  <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-2">
                    History
                  </span>
                  <h3 className="text-[17px] font-sans font-medium text-foreground">No Repository Scans Found</h3>
                  <p className="text-[13px] text-muted-foreground mt-1.5 max-w-md mx-auto leading-relaxed">
                    Start a scan by entering a GitHub repository URL above.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-[13px] border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-muted-foreground text-[10.5px] font-mono uppercase tracking-[0.08em]">
                        <th className="px-5 py-3 font-medium whitespace-nowrap">Scan ID</th>
                        <th className="px-5 py-3 font-medium whitespace-nowrap">Repository Target</th>
                        <th className="px-5 py-3 font-medium whitespace-nowrap">Status</th>
                        <th className="px-5 py-3 font-medium whitespace-nowrap">Secrets Found</th>
                        <th className="px-5 py-3 font-medium whitespace-nowrap">Duration</th>
                        <th className="px-5 py-3 font-medium whitespace-nowrap">Started Date</th>
                        <th className="px-5 py-3 font-medium text-right whitespace-nowrap">Console / Report</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-muted-foreground">
                      {scans.map((scan) => {
                        const isActive = ['QUEUED', 'SECRETS', 'VALIDATION', 'REPORTING'].includes(scan.status);

                        return (
                          <tr key={scan.id} className="hover:bg-accent/50 transition-colors">
                            {/* Scan ID */}
                            <td className="px-5 py-4 font-mono text-[12px] text-muted-foreground whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span>{scan.id.substring(0, 8)}...</span>
                                <button
                                  onClick={() => handleCopy(scan.id, `scan-${scan.id}`)}
                                  title="Copy Scan ID"
                                  className="text-muted-foreground hover:text-foreground p-0.5 rounded-[4px] hover:bg-secondary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                                >
                                  {copiedKey === `scan-${scan.id}` ? (
                                    <Check className="h-3 w-3 text-success" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                </button>
                              </div>
                            </td>

                            {/* Repo Target */}
                            <td className="px-5 py-4 max-w-[240px]">
                              <div className="flex items-center gap-1.5 text-foreground font-mono text-[12px] truncate">
                                <GitBranch className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                <span className="truncate" title={scan.target}>
                                  {formatTargetDisplay(scan.target, { shortGit: true })}
                                </span>
                              </div>
                            </td>

                            {/* Status */}
                            <td className="px-5 py-4 whitespace-nowrap">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] leading-none font-mono border ${
                                scan.status === 'COMPLETED'
                                  ? 'bg-success/10 border-success/25 text-success'
                                  : scan.status === 'FAILED'
                                  ? 'bg-destructive/10 border-destructive/25 text-destructive'
                                  : scan.status === 'SECRETS'
                                  ? 'bg-secondary border-border text-foreground'
                                  : scan.status === 'VALIDATION'
                                  ? 'bg-warning/10 border-warning/25 text-warning'
                                  : 'bg-secondary border-border text-muted-foreground'
                              }`}>
                                {isActive && <Activity className="h-3 w-3 animate-spin text-primary" />}
                                <span>{scan.status}</span>
                              </span>
                            </td>

                            {/* Secrets Found */}
                            <td className="px-5 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[13px] font-medium text-foreground tabular-nums">
                                  {scan.secretsCount}
                                </span>
                                {scan.verifiedCount > 0 && (
                                  <span className="px-2 py-0.5 rounded-full bg-destructive/10 text-destructive border border-destructive/25 text-[12px] leading-none font-mono font-medium">
                                    {scan.verifiedCount} live
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Duration */}
                            <td className="px-5 py-4 font-mono text-[12px] text-muted-foreground whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                <span>{scan.duration}</span>
                              </div>
                            </td>

                            {/* Started Date */}
                            <td className="px-5 py-4 font-mono text-[12px] text-muted-foreground whitespace-nowrap">
                              {scan.started_at
                                ? new Date(scan.started_at).toLocaleString()
                                : 'Pending'}
                            </td>

                            {/* Actions */}
                            <td className="px-5 py-4 text-right whitespace-nowrap">
                              {isActive ? (
                                <Link
                                  href={`/scans/${scan.id}`}
                                  className="inline-flex items-center h-8 gap-1.5 px-3 bg-primary hover:bg-primary-hover text-primary-foreground rounded-[8px] text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                                >
                                  <Terminal className="h-3 w-3" />
                                  <span>Live Console</span>
                                </Link>
                              ) : (
                                <Link
                                  href={`/reports/${scan.id}`}
                                  className="inline-flex items-center h-8 gap-1.5 px-3 bg-card hover:bg-accent text-foreground border border-border hover:border-foreground/20 rounded-[8px] text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                                >
                                  <FileText className="h-3 w-3 text-muted-foreground" />
                                  <span>Report</span>
                                </Link>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

        </div>

      </main>

      {/* Secret Detail Inspection Modal */}
      <Dialog
        open={Boolean(selectedSecret)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setSelectedSecret(null);
          }
        }}
      >
        <DialogPortal>
          <DialogBackdrop className="fixed inset-0 z-50 bg-black/50 animate-in fade-in duration-150" />
          <DialogViewport className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <DialogPopup
              finalFocus={secretTriggerRef}
              className="relative w-full max-w-2xl bg-card border border-border rounded-[16px] shadow-[0_24px_64px_-24px_rgba(20,20,19,0.28)] overflow-hidden max-h-[90vh] flex flex-col"
            >
              {selectedSecret && (
                <>
                  {/* Header */}
                  <div className="px-6 py-5 border-b border-border flex items-start justify-between gap-4 bg-card">
                    <div className="flex items-start gap-3">
                      <div className="h-9 w-9 shrink-0 rounded-[10px] bg-secondary border border-border flex items-center justify-center text-primary">
                        <Key className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-1">
                          Finding detail
                        </span>
                        <DialogTitle className="text-[17px] font-sans font-medium text-foreground tracking-tight leading-tight">
                          {selectedSecret.detector} Secret Details
                        </DialogTitle>
                        <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                          ID: {selectedSecret.id.substring(0, 16)}...
                        </p>
                      </div>
                    </div>

                    <DialogClose
                      type="button"
                      aria-label="Close detail panel"
                      className="inline-flex items-center justify-center h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground rounded-[8px] hover:bg-secondary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </DialogClose>
                  </div>

                  {/* Content Body */}
                  <div className="p-6 space-y-5 overflow-y-auto">
                    
                    {/* Status Banner */}
                    <div className={`p-4 rounded-[10px] border flex items-start gap-3 ${
                      selectedSecret.isFalsePositive
                        ? 'bg-success/[0.06] border-success/25'
                        : selectedSecret.verifiedLive
                        ? 'bg-destructive/[0.06] border-destructive/25'
                        : 'bg-warning/[0.06] border-warning/25'
                    }`}>
                      {selectedSecret.isFalsePositive ? (
                        <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
                      ) : selectedSecret.verifiedLive ? (
                        <AlertOctagon className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
                      )}

                      <div>
                        <div className="font-medium text-[14px] flex flex-wrap items-center gap-2 text-foreground">
                          {selectedSecret.isFalsePositive
                            ? 'AI Triaged as False Positive'
                            : selectedSecret.verifiedLive
                            ? 'CRITICAL: Verified Live Active Credential'
                            : 'Pattern Match Detected'}
                          <span className="text-[12px] font-mono px-2 py-0.5 rounded-full bg-card border border-border uppercase text-muted-foreground">
                            Confidence: {selectedSecret.confidence}%
                          </span>
                        </div>
                        <p className="text-[13px] text-muted-foreground mt-1 leading-relaxed">
                          {selectedSecret.isFalsePositive
                            ? 'Sentinel triaged this finding as non-exploitable or test data.'
                            : selectedSecret.verifiedLive
                            ? 'TruffleHog active verification sent an authenticated probe to the provider API and confirmed this secret is currently ACTIVE.'
                            : 'Detected via cryptographic entropy and pattern signature. Recommended to audit immediately.'}
                        </p>
                      </div>
                    </div>

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 bg-secondary border border-border rounded-[10px]">
                        <span className="text-muted-foreground text-[11px] block font-mono uppercase tracking-[0.1em] mb-1">Repository</span>
                        <span className="font-mono text-[12px] text-foreground break-all font-medium">{formatTargetDisplay(selectedSecret.repoTarget)}</span>
                      </div>

                      <div className="p-3 bg-secondary border border-border rounded-[10px]">
                        <span className="text-muted-foreground text-[11px] block font-mono uppercase tracking-[0.1em] mb-1">File Path</span>
                        <span className="font-mono text-[12px] text-foreground break-all font-medium">{selectedSecret.fileLocation}</span>
                      </div>

                      {selectedSecret.commit && (
                        <div className="p-3 bg-secondary border border-border rounded-[10px]">
                          <span className="text-muted-foreground text-[11px] block font-mono uppercase tracking-[0.1em] mb-1">Commit Hash</span>
                          <span className="font-mono text-[12px] text-foreground">{selectedSecret.commit}</span>
                        </div>
                      )}

                      {selectedSecret.author && (
                        <div className="p-3 bg-secondary border border-border rounded-[10px]">
                          <span className="text-muted-foreground text-[11px] block font-mono uppercase tracking-[0.1em] mb-1">Author / Committer</span>
                          <span className="text-[12px] font-mono text-foreground font-medium">{selectedSecret.author}</span>
                        </div>
                      )}
                    </div>

                    {/* Secret Snippet */}
                    {selectedSecret.secretSnippet && (
                      <div>
                        <label className="text-[10px] font-mono text-muted-foreground uppercase tracking-[0.14em] block mb-1.5">
                          Redacted Secret Payload
                        </label>
                        <div className="rounded-[10px] border border-border bg-secondary overflow-hidden">
                          <div className="flex items-center justify-between gap-3 px-3 py-2 border-b border-border">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                              <Lock className="h-3 w-3 text-destructive" />
                              Sensitive · redacted
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(selectedSecret.secretSnippet || '', 'modal-snippet')}
                              className="inline-flex items-center justify-center h-7 px-2.5 bg-card hover:bg-accent text-foreground border border-border rounded-[6px] font-mono text-[12px] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                            >
                              {copiedKey === 'modal-snippet' ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                          <pre className="px-3 py-3 font-mono text-[12px] text-destructive whitespace-pre-wrap break-all leading-relaxed">
                            {selectedSecret.secretSnippet}
                          </pre>
                        </div>
                      </div>
                    )}

                    {/* Raw Reasoning Log */}
                    <div>
                      <label className="text-[10px] font-mono text-muted-foreground uppercase tracking-[0.14em] block mb-1.5">
                        TruffleHog & Agent Raw Log
                      </label>
                      <pre className="p-3 bg-secondary/60 border border-border rounded-[10px] font-mono text-[12px] text-muted-foreground whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
                        {selectedSecret.reasoning || 'No raw log recorded.'}
                      </pre>
                    </div>

                    {/* Recommended Remediation Action */}
                    <div className="p-4 bg-secondary border border-border rounded-[12px]">
                      <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-2">
                        Response playbook
                      </span>
                      <h4 className="text-[14px] font-medium text-foreground flex items-center gap-1.5 mb-2.5">
                        <ShieldAlert className="h-4 w-4 text-primary" />
                        Recommended Incident Response
                      </h4>
                      <ul className="text-[13px] text-muted-foreground space-y-2 list-disc list-inside leading-relaxed">
                        <li><strong className="font-medium text-foreground">Revoke immediately:</strong> Disable the {selectedSecret.detector} key in the provider console to prevent unauthorized exploitation.</li>
                        <li><strong className="font-medium text-foreground">Purge Git history:</strong> Use <code className="bg-card border border-border px-1.5 py-0.5 rounded-[4px] font-mono text-[12px] text-foreground">git-filter-repo</code> or <code className="bg-card border border-border px-1.5 py-0.5 rounded-[4px] font-mono text-[12px] text-foreground">bfg --delete-files</code> to scrub historical commits.</li>
                        <li><strong className="font-medium text-foreground">Rotate & Inject:</strong> Generate a new secret and inject via secure environment variables or a Secret Manager.</li>
                      </ul>
                    </div>

                  </div>

                  {/* Footer */}
                  <div className="px-6 py-4 border-t border-border bg-secondary flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[12px] text-muted-foreground font-mono">
                      Detected on {new Date(selectedSecret.createdAt).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-2">
                      <DialogClose
                        type="button"
                        className="inline-flex items-center justify-center h-9 px-4 bg-card hover:bg-accent text-foreground border border-border rounded-[8px] text-[12px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40"
                      >
                        Close
                      </DialogClose>
                      {selectedSecret.scanId && (
                        <Link
                          href={`/reports/${selectedSecret.scanId}`}
                          className="inline-flex items-center justify-center h-9 px-4 bg-primary hover:bg-primary-hover text-primary-foreground rounded-[8px] text-[12px] font-medium transition-colors gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-secondary"
                        >
                          <span>View Audit Report</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </>
              )}
            </DialogPopup>
          </DialogViewport>
        </DialogPortal>
      </Dialog>

    </div>
  );
}
