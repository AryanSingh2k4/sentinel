import { BaseAgent, supabaseAdmin } from './base';
import { Database } from '../supabase/database.types';
import OpenAI from 'openai';

// This allows using Groq, Together, Ollama, or OpenAI just by changing the URL and Key in .env.local
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'dummy_key',
  baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
});

export const DEFAULT_VALIDATION_LLM_CONCURRENCY = 5;
export const MAX_VALIDATION_LLM_CONCURRENCY = 20;

type CandidateFindingRow = Database['public']['Tables']['candidate_findings']['Row'];

interface ConfirmedFindingInsertRow {
  candidate_finding_id: string;
  severity: string;
  confirmed: boolean;
}

export function getValidationConcurrency(rawValue?: string): number {
  if (!rawValue || rawValue.trim() === '') {
    return DEFAULT_VALIDATION_LLM_CONCURRENCY;
  }

  const parsed = Number(rawValue.trim());
  if (!Number.isFinite(parsed)) {
    return DEFAULT_VALIDATION_LLM_CONCURRENCY;
  }

  return Math.min(MAX_VALIDATION_LLM_CONCURRENCY, Math.max(1, Math.trunc(parsed)));
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  const workerCount = Math.min(concurrency, items.length);
  const workers = Array.from({ length: workerCount }, async () => {
    while (true) {
      const currentIndex = nextIndex++;
      if (currentIndex >= items.length) {
        break;
      }
      results[currentIndex] = await worker(items[currentIndex], currentIndex);
    }
  });

  await Promise.all(workers);
  return results;
}

export class ValidationAgent extends BaseAgent {
  private async triageFinding(finding: CandidateFindingRow): Promise<ConfirmedFindingInsertRow | null> {
    const prompt = `
You are an expert cybersecurity triage agent.
Your job is to read a raw security finding from an automated scanner (Nuclei or Secret Scanner) and determine if it is a REAL vulnerability or a FALSE POSITIVE.

Finding Title: ${finding.title}
Severity: ${finding.severity}
Raw Output / Reasoning:
${finding.reasoning}

Triage Guidelines:
1. Hardcoded secrets, API keys, tokens (Stripe, AWS, JWT, GitHub, DB passwords, etc.) found in git repository files or client bundles are ALWAYS REAL SECURITY FINDINGS (is_false_positive: false). Even if comments say 'test', 'demo', or 'intentional', committing credentials or dummy production keys to source repositories violates credential hygiene policies and must be flagged for remediation.
2. Code vulnerabilities like SQL Injection, Command Injection (exec/spawn), Path Traversal, SSRF, or DOM XSS in server route handlers or scripts are ALWAYS REAL SECURITY FINDINGS (is_false_positive: false).
3. Benign DOM operations (e.g. setting an empty string like innerHTML = '') or generic informational templates are FALSE POSITIVES (is_false_positive: true).
4. If the finding is "Default Login" on a public third-party social media page, it is a FALSE POSITIVE (is_false_positive: true).

Respond with ONLY a JSON object in this exact format:
{
  "is_false_positive": boolean,
  "reason": "1 sentence explanation"
}`;

    try {
      const response = await openai.chat.completions.create({
        model: process.env.LLM_MODEL || 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.1,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) return null;

      // Strip <thought> tags from reasoning models first, then extract JSON block
      const cleanContent = content.replace(/<thought>[\s\S]*?<\/thought>/gi, '').trim();
      const jsonMatch = cleanContent.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        console.error(`Failed to find JSON block in finding ${finding.id}: ${content.substring(0, 50)}...`);
        return null;
      }

      let isFalsePositive = false;
      try {
        const result = JSON.parse(jsonMatch[0]);
        isFalsePositive = String(result.is_false_positive).toLowerCase() === 'true';
      } catch {
        console.error(`Failed to parse JSON for finding ${finding.id}: ${jsonMatch[0].substring(0, 50)}...`);
        return null;
      }

      return {
        candidate_finding_id: finding.id,
        severity: finding.severity,
        confirmed: !isFalsePositive,
      };
    } catch (llmError: unknown) {
      const message = llmError instanceof Error ? llmError.message : String(llmError);
      console.error(`LLM Error on finding ${finding.id}:`, message);
      return null;
    }
  }

  async execute(): Promise<{ success: boolean; nextStep?: string; error?: string }> {
    try {
      await this.logEvent('VALIDATION_STARTED', { target: this.context.target });
      await supabaseAdmin.from('scans').update({ status: 'VALIDATION' }).eq('id', this.context.scanId);

      // 1. Fetch all candidate findings for this scan that haven't been validated yet
      const { data: findings, error: fetchError } = await supabaseAdmin
        .from('candidate_findings')
        .select('*')
        .eq('scan_id', this.context.scanId);

      if (fetchError) throw fetchError;

      if (!findings || findings.length === 0) {
        await this.logEvent('VALIDATION_SKIPPED', { message: 'No candidate findings to validate' });
        await supabaseAdmin.from('scans').update({ status: 'REPORTING' }).eq('id', this.context.scanId);
        return { success: true, nextStep: 'REPORT' };
      }

      await this.logEvent('LLM_TRIAGE_STARTED', { findingsCount: findings.length });

      let falsePositives = 0;
      let confirmedIssues = 0;

      const concurrency = getValidationConcurrency(process.env.VALIDATION_LLM_CONCURRENCY);

      // 2. Evaluate candidate findings concurrently up to the configured limit
      const triageOutcomes = await mapWithConcurrency(
        findings,
        concurrency,
        (finding) => this.triageFinding(finding)
      );

      const rowsToInsert = triageOutcomes.filter(
        (row): row is ConfirmedFindingInsertRow => row !== null
      );

      // 3. Persist valid triage outcomes in a single batch insert, falling back to per-row inserts on failure
      if (rowsToInsert.length > 0) {
        let batchSucceeded = false;

        try {
          const { error: batchInsertError } = await supabaseAdmin
            .from('confirmed_findings')
            .insert(rowsToInsert);
          if (!batchInsertError) {
            batchSucceeded = true;
          } else {
            console.error(
              'Batch insert into confirmed_findings failed, falling back to per-row inserts:',
              batchInsertError
            );
          }
        } catch (batchDbError) {
          console.error(
            'Database error during batch insert into confirmed_findings, falling back to per-row inserts:',
            batchDbError
          );
        }

        if (batchSucceeded) {
          for (const row of rowsToInsert) {
            if (!row.confirmed) {
              falsePositives++;
            } else {
              confirmedIssues++;
            }
          }
        } else {
          for (const row of rowsToInsert) {
            try {
              const { error: insertError } = await supabaseAdmin
                .from('confirmed_findings')
                .insert(row);
              if (insertError) {
                console.error(
                  `Failed to insert confirmed finding for candidate ${row.candidate_finding_id}:`,
                  insertError
                );
                continue;
              }
            } catch (dbError) {
              console.error(
                `Database error inserting confirmed finding for candidate ${row.candidate_finding_id}:`,
                dbError
              );
              continue;
            }

            if (!row.confirmed) {
              falsePositives++;
            } else {
              confirmedIssues++;
            }
          }
        }
      }

      await this.logEvent('LLM_TRIAGE_FINISHED', { falsePositives, confirmedIssues });
      const nextStep = confirmedIssues > 0 ? 'PATCH' : 'REPORT';
      return { success: true, nextStep };

    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      await this.logEvent('VALIDATION_FAILED', { error: errorMessage });
      await supabaseAdmin.from('scans').update({ status: 'FAILED' }).eq('id', this.context.scanId);
      return { success: false, error: errorMessage };
    }
  }
}
