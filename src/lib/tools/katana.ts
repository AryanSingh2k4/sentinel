import { spawn } from 'child_process';
import readline from 'readline';

export interface KatanaResult {
  url: string;
  method?: string;
  status_code?: number;
}

import path from 'path';

import { getBinaryPath } from './binaryPath';
import {
  validateTargetUrl,
  isPrivateScanAllowed,
  getAllowedScanCidrs,
} from '../security/url-validator';

const PRIVATE_OUT_OF_SCOPE_REGEX =
  '^https?://(localhost|127\\.|10\\.|169\\.254\\.|192\\.168\\.|172\\.(1[6-9]|2\\d|3[0-1])\\.|100\\.(6[4-9]|[7-9]\\d|1[0-1]\\d|12[0-7])\\.|0\\.|\\[::1\\]|\\[fc|\\[fd|\\[fe80)';

/**
 * Wrapper for ProjectDiscovery's Katana crawler
 * Ensure Katana is installed and accessible in the system PATH.
 */
export async function runKatana(target: string, onResult: (result: KatanaResult) => Promise<void> | void): Promise<void> {
  const validated = await validateTargetUrl(target, { defaultProtocol: 'https:' });

  return new Promise((resolve, reject) => {
    // Resolve cross-platform path or system PATH binary
    const katanaPath = getBinaryPath('katana');
    
    // -d 2: crawl depth 2, -ct 2: max crawl time 2 minutes, -silent: no banner
    const args = ['-u', validated.normalizedUrl, '-j', '-silent', '-d', '2', '-ct', '2'];
    if (!isPrivateScanAllowed() && getAllowedScanCidrs().length === 0) {
      args.push('-cos', PRIVATE_OUT_OF_SCOPE_REGEX);
    }

    const katana = spawn(katanaPath, args, {
      stdio: ['ignore', 'pipe', 'pipe']
    });

    const rl = readline.createInterface({
      input: katana.stdout,
      terminal: false
    });

    rl.on('line', async (line) => {
      try {
        if (!line.trim()) return;
        
        let url = '';
        let method = 'GET';
        let status_code: number | undefined;

        try {
          const parsed = JSON.parse(line);
          url = parsed.request?.endpoint || parsed.url || parsed.endpoint;
          method = parsed.request?.method || parsed.method || 'GET';
          status_code = parsed.response?.status_code || parsed.status_code;
        } catch (e) {
          // If JSON parsing fails, but we have a non-empty string, it might be a raw URL from Katana
          if (line.startsWith('http')) {
            url = line.trim();
          }
        }

        if (!url) return;

        await onResult({ url, method, status_code });
      } catch (e) {
        // Safe catch for any unexpected errors during line processing
      }
    });

    katana.stderr.on('data', (data) => {
      console.log(`[Katana]: ${data.toString().trim()}`);
    });

    katana.on('close', (code) => {
      if (code !== 0 && code !== null) {
        console.warn(`[Katana] Exited with code ${code}`);
      }
      resolve();
    });

    katana.on('error', (err) => {
      console.error(`[Katana] Execution failed. Is it installed?`, err);
      reject(err);
    });
  });
}
