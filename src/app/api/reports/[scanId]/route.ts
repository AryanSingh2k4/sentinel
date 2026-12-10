import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/agents/base';
import { createClient } from '@/lib/supabase/server';
import { resolveScanTarget } from '@/lib/utils/target-resolver';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ scanId: string }> }
) {
  try {
    const { scanId } = await params;

    if (!scanId) {
      return NextResponse.json({ error: 'Scan ID is required' }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user && process.env.NODE_ENV === 'production' && process.env.ENFORCE_AUTH === 'true') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // TODO: In production, verify scan ownership via authenticated user's operator_id
    // Run all 8 independent read queries concurrently in a single wave
    const [
      { data: scan, error: scanErr },
      { data: report },
      { data: technologies },
      { count: urlCount },
      { data: candidateFindings },
      { data: confirmedFindings },
      { data: scanEvents },
      { data: patchEvents },
    ] = await Promise.all([
      // 1. Fetch scan
      supabaseAdmin
        .from('scans')
        .select(`
          id,
          status,
          started_at,
          completed_at,
          profile,
          targets ( domain, base_url )
        `)
        .eq('id', scanId)
        .single(),
      // 2. Fetch report record (if generated)
      supabaseAdmin
        .from('reports')
        .select('*')
        .eq('scan_id', scanId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      // 3. Fetch technologies
      supabaseAdmin
        .from('discovered_technologies')
        .select('id, technology, confidence')
        .eq('scan_id', scanId),
      // 4. Fetch discovered URLs count
      supabaseAdmin
        .from('discovered_urls')
        .select('*', { count: 'exact', head: true })
        .eq('scan_id', scanId),
      // 5. Fetch candidate findings
      supabaseAdmin
        .from('candidate_findings')
        .select('*')
        .eq('scan_id', scanId)
        .order('created_at', { ascending: false }),
      // 6. Fetch confirmed findings filtered by scanId via inner join
      supabaseAdmin
        .from('confirmed_findings')
        .select(`
          id,
          severity,
          confirmed,
          created_at,
          candidate_findings!inner (
            id,
            title,
            reasoning,
            confidence
          )
        `)
        .eq('candidate_findings.scan_id', scanId)
        .order('created_at', { ascending: false }),
      // 7. Fetch execution events for robust target resolution & telemetry
      supabaseAdmin
        .from('events')
        .select('payload')
        .eq('scan_id', scanId)
        .order('created_at', { ascending: true })
        .limit(20),
      // 8. Fetch generated patches from events
      supabaseAdmin
        .from('events')
        .select('payload')
        .eq('scan_id', scanId)
        .eq('event_type', 'PATCHES_STORED')
        .order('created_at', { ascending: false })
        .limit(1),
    ]);

    if (scanErr || !scan) {
      return NextResponse.json({ error: 'Scan not found' }, { status: 404 });
    }

    const resolved = resolveScanTarget({
      ...scan,
      title: report?.title,
      summary: report?.summary,
      events: scanEvents,
    });
    const targetDomain = resolved.display;
    const verifiedVulnerabilities = (confirmedFindings || []).filter(f => f.confirmed);
    const falsePositives = (confirmedFindings || []).filter(f => f.confirmed === false);

    const severityCounts = {
      critical: verifiedVulnerabilities.filter(f => f.severity === 'critical').length,
      high: verifiedVulnerabilities.filter(f => f.severity === 'high').length,
      medium: verifiedVulnerabilities.filter(f => f.severity === 'medium').length,
      low: verifiedVulnerabilities.filter(f => f.severity === 'low').length,
    };

    let patches: any[] = [];
    if (patchEvents && patchEvents.length > 0) {
      let p = patchEvents[0].payload;
      if (typeof p === 'string') {
        try {
          p = JSON.parse(p);
        } catch {}
      }
      patches = (p as any)?.patches || (Array.isArray(p) ? p : []);
    }

    const reportPayload = {
      meta: {
        reportId: report?.id || null,
        scanId: scan.id,
        target: targetDomain,
        baseUrl: scan.targets?.base_url || resolved.baseUrl,
        status: scan.status,
        startedAt: scan.started_at,
        completedAt: scan.completed_at,
        generatedAt: new Date().toISOString(),
      },
      summary: {
        title: report?.title || `Security Assessment Report - ${targetDomain}`,
        executiveSummary: report?.summary || 'Assessment completed. Results triaged by Sentinel.',
        urlsMapped: urlCount || 0,
        technologiesFound: technologies?.length || 0,
        candidateFindingsCount: candidateFindings?.length || 0,
        confirmedVulnerabilitiesCount: verifiedVulnerabilities.length,
        falsePositivesCount: falsePositives.length,
        severityBreakdown: severityCounts,
      },
      technologies: technologies || [],
      verifiedFindings: verifiedVulnerabilities,
      falsePositives: falsePositives,
      candidateFindings: candidateFindings || [],
      patches: patches,
    };

    const url = new URL(request.url);
    if (url.searchParams.get('download') === 'json') {
      const safeFilename = (targetDomain || 'report')
        .replace(/^https?:\/\//i, '')
        .replace(/[^a-zA-Z0-9._-]/g, '_');
      return new NextResponse(JSON.stringify(reportPayload, null, 2), {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="sentinel-report-${safeFilename}-${scanId.slice(0, 8)}.json"`,
        },
      });
    }

    return NextResponse.json(reportPayload);
  } catch (error: any) {
    console.error('Report endpoint error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
