import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveScanTarget } from '@/lib/utils/target-resolver';

export const dynamic = 'force-dynamic';

const REPORTS_CACHE_TTL_MS = 5_000;
const REPORTS_CACHE_MAX_ENTRIES = 200;
const REPORTS_CACHE_HEADERS = {
  'Cache-Control': 'private, max-age=5, stale-while-revalidate=15',
};

const cachedReportsByUser = new Map<string, { payload: any; cachedAt: number }>();

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const now = Date.now();
    const cachedEntry = cachedReportsByUser.get(user.id);
    if (cachedEntry && now - cachedEntry.cachedAt < REPORTS_CACHE_TTL_MS) {
      return NextResponse.json(cachedEntry.payload, { headers: REPORTS_CACHE_HEADERS });
    }

    const { data: reports, error } = await supabase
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
    if (cachedReportsByUser.size >= REPORTS_CACHE_MAX_ENTRIES) {
      const oldestKey = cachedReportsByUser.keys().next().value;
      if (oldestKey !== undefined) {
        cachedReportsByUser.delete(oldestKey);
      }
    }
    cachedReportsByUser.set(user.id, { payload, cachedAt: Date.now() });

    return NextResponse.json(payload, { headers: REPORTS_CACHE_HEADERS });
  } catch (error: any) {
    console.error('Failed to list reports:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
