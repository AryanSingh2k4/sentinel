import { BaseAgent, AgentContext, supabaseAdmin } from './base';
import { runKatana } from '../tools/katana';
import { runHttpx, HttpxResult } from '../tools/httpx';
import { validateTargetUrl, UrlValidationError } from '../security/url-validator';

export class ReconAgent extends BaseAgent {
  async execute(): Promise<{ success: boolean; nextStep?: string; error?: string }> {
    try {
      await this.logEvent('RECON_STARTED', { target: this.context.target });
      await supabaseAdmin.from('scans').update({ status: 'RECON' }).eq('id', this.context.scanId);

      // Validate seed target before launching reconnaissance tools
      const validatedSeed = await validateTargetUrl(this.context.target, {
        defaultProtocol: 'https:',
      });

      const crawledUrls = new Set<string>();

      // 1. Crawl with Katana
      await this.logEvent('KATANA_RUNNING', { target: validatedSeed.normalizedUrl });
      await runKatana(validatedSeed.normalizedUrl, async (result) => {
        try {
          const validatedCrawled = await validateTargetUrl(result.url);
          crawledUrls.add(validatedCrawled.normalizedUrl);
        } catch (err: unknown) {
          const reason = err instanceof UrlValidationError ? err.publicMessage : 'Disallowed target URL';
          await this.logEvent('URL_BLOCKED', { source: 'katana', url: result.url, reason });
        }
      });

      // Always ensure the validated seed target itself is included
      crawledUrls.add(validatedSeed.normalizedUrl);

      const urlList = Array.from(crawledUrls);
      await this.logEvent('KATANA_FINISHED', { count: urlList.length });

      // Record seed / crawled URLs in discovered_urls
      for (const u of urlList) {
        await supabaseAdmin.from('discovered_urls').insert({
          scan_id: this.context.scanId,
          url: u,
          discovered_by: 'katana'
        });
      }

      // 2. Filter and fingerprint with httpx
      await this.logEvent('HTTPX_RUNNING', { targetCount: urlList.length });
      
      const liveHosts: HttpxResult[] = [];
      await runHttpx(urlList, async (result) => {
        try {
          await validateTargetUrl(result.url);
        } catch (err: unknown) {
          const reason = err instanceof UrlValidationError ? err.publicMessage : 'Disallowed target URL';
          await this.logEvent('URL_BLOCKED', { source: 'httpx', url: result.url, reason });
          return;
        }

        liveHosts.push(result);
        
        // Log discovered URLs
        await supabaseAdmin.from('discovered_urls').insert({
          scan_id: this.context.scanId,
          url: result.url,
          status_code: result.status_code || null,
          discovered_by: 'httpx'
        });

        // Log technologies if found
        if (result.tech && result.tech.length > 0) {
          const techInserts = result.tech.map(t => ({
            scan_id: this.context.scanId,
            technology: t,
            confidence: 100
          }));
          await supabaseAdmin.from('discovered_technologies').insert(techInserts);
        }
      });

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
