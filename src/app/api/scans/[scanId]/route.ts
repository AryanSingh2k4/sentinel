import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/agents/base';
import { createClient } from '@/lib/supabase/server';
import { resolveScanTarget } from '@/lib/utils/target-resolver';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ scanId: string }> }
) {
  // TODO: In production, verify scan ownership via authenticated user's operator_id
  try {
    const { scanId } = await params;

    if (!scanId) {
      return NextResponse.json({ error: 'Scan ID is required' }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Bypassed if running locally or demo mode without auth setup
    if (!user && process.env.NODE_ENV === 'production' && process.env.ENFORCE_AUTH === 'true') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 1. Fetch scan metadata and linked target
    const { data: scan, error: scanErr } = await supabaseAdmin
      .from('scans')
      .select(`
        id,
        status,
        started_at,
        completed_at,
        profile,
        target_id,
        targets (
          id,
          domain,
          base_url,
          status,
          created_at
        )
      `)
      .eq('id', scanId)
      .single();

    if (scanErr || !scan) {
      return NextResponse.json({ error: 'Scan not found' }, { status: 404 });
    }

    // 2. Fetch event history ordered by created_at ascending
    const { data: events, error: eventsErr } = await supabaseAdmin
      .from('events')
      .select('*')
      .eq('scan_id', scanId)
      .order('created_at', { ascending: true });

    if (eventsErr) {
      console.error('Failed to fetch events:', eventsErr);
    }

    // 3. Fetch discovered URLs
    const { data: discoveredUrls, error: urlsErr } = await supabaseAdmin
      .from('discovered_urls')
      .select('*')
      .eq('scan_id', scanId)
      .order('id', { ascending: true });

    if (urlsErr) {
      console.error('Failed to fetch discovered urls:', urlsErr);
    }

    // 4. Fetch discovered technologies
    const { data: discoveredTechs, error: techsErr } = await supabaseAdmin
      .from('discovered_technologies')
      .select('*')
      .eq('scan_id', scanId)
      .order('id', { ascending: true });

    if (techsErr) {
      console.error('Failed to fetch technologies:', techsErr);
    }

    // 5. Fetch candidate findings
    const { data: candidateFindings, error: candErr } = await supabaseAdmin
      .from('candidate_findings')
      .select('*')
      .eq('scan_id', scanId)
      .order('created_at', { ascending: false });

    if (candErr) {
      console.error('Failed to fetch candidate findings:', candErr);
    }

    // 6. Fetch confirmed findings
    const candidateIds = (candidateFindings || []).map((f) => f.id);
    let confirmedFindings: any[] = [];

    if (candidateIds.length > 0) {
      const { data: confFindings, error: confErr } = await supabaseAdmin
        .from('confirmed_findings')
        .select(`
          id,
          severity,
          confirmed,
          created_at,
          candidate_finding_id,
          candidate_findings (
            id,
            title,
            reasoning,
            confidence
          )
        `)
        .in('candidate_finding_id', candidateIds)
        .order('created_at', { ascending: false });

      if (confErr) {
        console.error('Failed to fetch confirmed findings:', confErr);
      } else if (confFindings) {
        confirmedFindings = confFindings;
      }
    }

    // Determine target and type cleanly using resolveScanTarget
    const resolved = resolveScanTarget({
      ...scan,
      events,
    });
    const targetDomain = resolved.display;
    const targetType: 'web' | 'git' = resolved.targetType;

    // Fallback started_at to first event timestamp or creation time if null
    const firstEventTime = events && events.length > 0 ? events[0].created_at : null;
    const effectiveStartedAt = scan.started_at || firstEventTime || (scan as any).created_at || null;

    if (!scan.started_at && effectiveStartedAt) {
      await supabaseAdmin
        .from('scans')
        .update({ started_at: effectiveStartedAt })
        .eq('id', scanId);
    }

    return NextResponse.json({
      scan: {
        id: scan.id,
        target: targetDomain,
        target_raw: resolved.raw,
        base_url: scan.targets?.base_url || resolved.baseUrl,
        target_type: targetType,
        status: scan.status || 'QUEUED',
        started_at: effectiveStartedAt,
        completed_at: scan.completed_at,
        profile: scan.profile,
      },
      events: events || [],
      discovered_urls: discoveredUrls || [],
      discovered_technologies: discoveredTechs || [],
      candidate_findings: candidateFindings || [],
      confirmed_findings: confirmedFindings || [],
    });
  } catch (error: any) {
    console.error('Scan detail API error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ scanId: string }> }
) {
  try {
    const { scanId } = await params;

    if (!scanId) {
      return NextResponse.json({ error: 'Scan ID is required' }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    const authenticatedUser = authError ? null : user;

    // Bypassed only when running locally or in demo mode without auth enforcement
    if (
      !authenticatedUser &&
      process.env.NODE_ENV === 'production' &&
      process.env.ENFORCE_AUTH === 'true'
    ) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const action = body.action || body.status;

    if (action === 'cancel' || action === 'CANCELLED') {
      const now = new Date().toISOString();
      // Use user-scoped client when authenticated so Postgres RLS enforces scan ownership
      const db = authenticatedUser ? supabase : supabaseAdmin;

      const { data: updatedScan, error: updateErr } = await db
        .from('scans')
        .update({
          status: 'CANCELLED',
          completed_at: now,
        })
        .eq('id', scanId)
        .select()
        .maybeSingle();

      if (updateErr) {
        if (updateErr.code === '42501') {
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        if (updateErr.code === 'PGRST116') {
          return NextResponse.json({ error: 'Scan not found' }, { status: 404 });
        }
        throw updateErr;
      }

      if (!updatedScan) {
        return NextResponse.json({ error: 'Scan not found' }, { status: 404 });
      }

      const { error: eventErr } = await db.from('events').insert({
        scan_id: scanId,
        event_type: 'SCAN_CANCELLED',
        payload: {
          reason: 'User cancelled scan from console',
          cancelled_at: now,
        },
      });

      if (eventErr) {
        console.error('Failed to record scan cancellation event:', eventErr);
      }

      return NextResponse.json({
        message: 'Scan cancelled successfully',
        scan: updatedScan,
      });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (error: any) {
    console.error('Cancel scan error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export const POST = PATCH;
