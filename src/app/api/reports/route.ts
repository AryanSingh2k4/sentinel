import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/agents/base';
import { createClient } from '@/lib/supabase/server';
import { resolveScanTarget } from '@/lib/utils/target-resolver';

export const dynamic = 'force-dynamic';

const REPORTS_CACHE_TTL_MS = 5_000;
const REPORTS_CACHE_HEADERS = {
  'Cache-Control': 'private, max-age=5, stale-while-revalidate=15',
};

let cachedReportsPayload: any = null;
let cachedReportsAt = 0;

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user && process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (cachedReportsPayload && Date.now() - cachedReportsAt < REPORTS_CACHE_TTL_MS) {
      return NextResponse.json(cachedReportsPayload, { headers: REPORTS_CACHE_HEADERS });
    }

    // TODO: In production, filter by authenticated user's operator_id to prevent cross-user data leakage
    const { data: reports, error } = await supabaseAdmin
      .from('reports')
      .select(`
        id,
        scan_id,
        title,
        summary,
        created_at,
        scans (
          id,
          status,
          started_at,
          completed_at,
          targets ( domain, base_url )
        )
      `)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;

    const normalizedReports = (reports || []).map((r) => {
      const resolved = resolveScanTarget(
        r.scans ? { ...r.scans, summary: r.summary } : { summary: r.summary },
        r.title
      );
      return {
        ...r,
        target: resolved.display,
        target_raw: resolved.raw,
        target_type: resolved.targetType,
        scans: r.scans
          ? {
              ...r.scans,
              target: resolved.display,
              targets: {
                domain: resolved.display,
                base_url: resolved.baseUrl,
              },
            }
          : null,
      };
    });

    const payload = { reports: normalizedReports };
    cachedReportsPayload = payload;
    cachedReportsAt = Date.now();

    return NextResponse.json(payload, { headers: REPORTS_CACHE_HEADERS });
  } catch (error: any) {
    console.error('Failed to list reports:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
