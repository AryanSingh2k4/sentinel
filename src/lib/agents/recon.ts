import { BaseAgent, AgentContext, supabaseAdmin } from './base';
import { runKatana } from '../tools/katana';
import { runHttpx, HttpxResult } from '../tools/httpx';
import { Database } from '../supabase/database.types';

export const RECON_INSERT_BATCH_SIZE = 500;

type ReconInsertTable = 'discovered_urls' | 'discovered_technologies';

export async function batchInsert<T extends ReconInsertTable>(
  table: T,
  rows: Database['public']['Tables'][T]['Insert'][]
): Promise<void> {
  if (rows.length === 0) return;

  for (let i = 0; i < rows.length; i += RECON_INSERT_BATCH_SIZE) {
    const chunk = rows.slice(i, i + RECON_INSERT_BATCH_SIZE);
    await supabaseAdmin.from(table).insert(chunk as never);
  }
}

export class ReconAgent extends BaseAgent {
  async execute(): Promise<{ success: boolean; nextStep?: string; error?: string }> {
    try {
      await this.logEvent('RECON_STARTED', { target: this.context.target });
      await supabaseAdmin.from('scans').update({ status: 'RECON' }).eq('id', this.context.scanId);

      const crawledUrls = new Set<string>();

      // 1. Crawl with Katana
      await this.logEvent('KATANA_RUNNING', { target: this.context.target });
      await runKatana(this.context.target, async (result) => {
        crawledUrls.add(result.url);
      });

      // Always ensure the seed target itself is included
      crawledUrls.add(this.context.target);

      const urlList = Array.from(crawledUrls);
      await this.logEvent('KATANA_FINISHED', { count: urlList.length });

      // Record seed / crawled URLs in discovered_urls
      const katanaUrlRows: Database['public']['Tables']['discovered_urls']['Insert'][] = urlList.map((u) => ({
        scan_id: this.context.scanId,
        url: u,
        discovered_by: 'katana',
      }));
      await batchInsert('discovered_urls', katanaUrlRows);

      // 2. Filter and fingerprint with httpx
      await this.logEvent('HTTPX_RUNNING', { targetCount: urlList.length });
      
      const liveHosts: HttpxResult[] = [];
      await runHttpx(urlList, (result) => {
        liveHosts.push(result);
      });

      const httpxUrlRows: Database['public']['Tables']['discovered_urls']['Insert'][] = liveHosts.map((result) => ({
        scan_id: this.context.scanId,
        url: result.url,
        status_code: result.status_code || null,
        discovered_by: 'httpx',
      }));
      await batchInsert('discovered_urls', httpxUrlRows);

      const techRows: Database['public']['Tables']['discovered_technologies']['Insert'][] = liveHosts.flatMap((result) =>
        result.tech && result.tech.length > 0
          ? result.tech.map((t) => ({
              scan_id: this.context.scanId,
              technology: t,
              confidence: 100,
            }))
          : []
      );
      await batchInsert('discovered_technologies', techRows);

      await this.logEvent('HTTPX_FINISHED', { liveCount: liveHosts.length });

      // Update scan status and proceed to attack phase
      await supabaseAdmin.from('scans').update({ status: 'ATTACK' }).eq('id', this.context.scanId);
      
      return { success: true, nextStep: 'ATTACK' };

    } catch (error: any) {
      await this.logEvent('RECON_FAILED', { error: error.message });
      await supabaseAdmin.from('scans').update({ status: 'FAILED' }).eq('id', this.context.scanId);
      return { success: false, error: error.message };
    }
  }
}
