import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/agents/base';
import { createClient } from '@/lib/supabase/server';
import { resolveScanTarget, isPlaceholder } from '@/lib/utils/target-resolver';
import {
  ACTIVE_SCAN_STATUS_VALUES,
  CRITICAL_CONFIRMATION_SEVERITIES,
  DASHBOARD_CONFIRMED_FINDINGS_LIMIT,
  DASHBOARD_FALLBACK_EVENTS_LIMIT,
  DASHBOARD_FALLBACK_EVENTS_PER_SCAN,
  DASHBOARD_FALLBACK_REPORTS_LIMIT,
  DASHBOARD_FINDINGS_LIMIT,
  DASHBOARD_SCANS_LIMIT,
  DASHBOARD_TECH_DEFAULT_LIMIT,
  DASHBOARD_TECH_MAX_LIMIT,
  truncateReasoning,
} from '@/lib/dashboard/constants';

export const dynamic = 'force-dynamic';

export async function GET(request?: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user && process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const includeAllTech = request
      ? new URL(request.url).searchParams.get('includeAllTech') === 'true'
      : false;
    const techLimit = includeAllTech
      ? DASHBOARD_TECH_MAX_LIMIT
      : DASHBOARD_TECH_DEFAULT_LIMIT;

    // Run bounded data queries and exact head-only count queries concurrently
    const [
      scansRes,
      technologiesRes,
      findingsRes,
      confirmedFindingsRes,
      scansTotalRes,
      activeScanCountRes,
      technologiesTotalRes,
      findingsTotalRes,
      confirmedFindingsTotalRes,
      verifiedCountRes,
      criticalConfirmedCountRes,
    ] = await Promise.all([
      supabaseAdmin
        .from('scans')
        .select(`
          id,
          status,
          started_at,
          completed_at,
          profile,
          target_id,
          targets ( id, domain, base_url )
        `)
        .order('started_at', { ascending: false })
        .limit(DASHBOARD_SCANS_LIMIT),
      supabaseAdmin
        .from('discovered_technologies')
        .select('id, technology, confidence')
        .limit(techLimit),
      supabaseAdmin
        .from('candidate_findings')
        .select('id, title, severity, reasoning, created_at')
        .order('created_at', { ascending: false })
        .limit(DASHBOARD_FINDINGS_LIMIT),
      supabaseAdmin
        .from('confirmed_findings')
        .select(`
          id,
          severity,
          confirmed,
          created_at,
          candidate_findings (
            title
          )
        `)
        .order('created_at', { ascending: false })
        .limit(DASHBOARD_CONFIRMED_FINDINGS_LIMIT),
      supabaseAdmin
        .from('scans')
        .select('id', { count: 'exact', head: true }),
      supabaseAdmin
        .from('scans')
        .select('id', { count: 'exact', head: true })
        .in('status', ACTIVE_SCAN_STATUS_VALUES),
      supabaseAdmin
        .from('discovered_technologies')
        .select('id', { count: 'exact', head: true }),
      supabaseAdmin
        .from('candidate_findings')
        .select('id', { count: 'exact', head: true }),
      supabaseAdmin
        .from('confirmed_findings')
        .select('id', { count: 'exact', head: true }),
      supabaseAdmin
        .from('confirmed_findings')
        .select('id', { count: 'exact', head: true })
        .eq('confirmed', true),
      supabaseAdmin
        .from('confirmed_findings')
        .select('id', { count: 'exact', head: true })
        .eq('confirmed', true)
        .in('severity', [...CRITICAL_CONFIRMATION_SEVERITIES]),
    ]);

    const rawScans = scansRes.data || [];

    // Identify any scans lacking target data within the capped scan list to batch-fetch events/reports fallback
    const missingTargetScanIds = rawScans
      .filter((s) => {
        const dom = Array.isArray(s.targets) ? s.targets[0]?.domain : (s.targets as any)?.domain;
        return !dom || isPlaceholder(dom);
      })
      .map((s) => s.id);

    const eventsByScanId: Record<string, any[]> = {};
    const reportsByScanId: Record<string, any> = {};

    if (missingTargetScanIds.length > 0) {
      const eventsLimit = Math.min(
        missingTargetScanIds.length * DASHBOARD_FALLBACK_EVENTS_PER_SCAN,
        DASHBOARD_FALLBACK_EVENTS_LIMIT
      );
      const reportsLimit = Math.min(
        missingTargetScanIds.length,
        DASHBOARD_FALLBACK_REPORTS_LIMIT
      );

      const [eventsRes, reportsRes] = await Promise.all([
        supabaseAdmin
          .from('events')
          .select('scan_id, payload')
          .in('scan_id', missingTargetScanIds)
          .order('created_at', { ascending: true })
          .limit(eventsLimit),
        supabaseAdmin
          .from('reports')
          .select('scan_id, title, summary')
          .in('scan_id', missingTargetScanIds)
          .limit(reportsLimit),
      ]);

      if (eventsRes.data) {
        eventsRes.data.forEach((evt) => {
          if (evt.scan_id) {
            if (!eventsByScanId[evt.scan_id]) eventsByScanId[evt.scan_id] = [];
            eventsByScanId[evt.scan_id].push(evt);
          }
        });
      }

      if (reportsRes.data) {
        reportsRes.data.forEach((rep) => {
          if (rep.scan_id) {
            reportsByScanId[rep.scan_id] = rep;
          }
        });
      }
    }

    const scans = rawScans.map((scan) => {
      const scanEvents = eventsByScanId[scan.id];
      const scanReport = reportsByScanId[scan.id];
      const resolved = resolveScanTarget({
        ...scan,
        title: scanReport?.title,
        summary: scanReport?.summary,
        events: scanEvents,
      });

      return {
        ...scan,
        target: resolved.display,
        target_raw: resolved.raw,
        target_type: resolved.targetType,
        targets: {
          domain: resolved.display,
          base_url: resolved.baseUrl,
        },
      };
    });

    const technologies = technologiesRes.data || [];
    const findings = (findingsRes.data || []).map((finding) => ({
      ...finding,
      reasoning: truncateReasoning(finding.reasoning),
    }));
    const confirmedFindings = confirmedFindingsRes.data || [];

    const scansTotal = scansTotalRes.count ?? scans.length;
    const technologiesTotal = technologiesTotalRes.count ?? technologies.length;
    const findingsTotal = findingsTotalRes.count ?? findings.length;
    const confirmedFindingsTotal = confirmedFindingsTotalRes.count ?? confirmedFindings.length;
    const activeScanCount = activeScanCountRes.count ?? 0;
    const verifiedCount = verifiedCountRes.count ?? 0;
    const criticalConfirmedCount = criticalConfirmedCountRes.count ?? 0;
    const pendingReviewCount = Math.max(0, findingsTotal - confirmedFindingsTotal);

    return NextResponse.json({
      scans,
      technologies,
      findings,
      confirmedFindings,
      metrics: {
        activeScanCount,
        criticalConfirmedCount,
        pendingReviewCount,
        verifiedCount,
      },
      totals: {
        scansTotal,
        technologiesTotal,
        findingsTotal,
        confirmedFindingsTotal,
      },
    });
  } catch (error) {
    console.error('Dashboard fetch error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
