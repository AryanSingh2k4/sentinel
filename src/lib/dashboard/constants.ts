export const DASHBOARD_SCANS_LIMIT = 50;
export const DASHBOARD_TECH_DEFAULT_LIMIT = 5;
export const DASHBOARD_TECH_MAX_LIMIT = 100;
export const DASHBOARD_FINDINGS_LIMIT = 50;
export const DASHBOARD_CONFIRMED_FINDINGS_LIMIT = 50;
export const DASHBOARD_FALLBACK_EVENTS_PER_SCAN = 5;
export const DASHBOARD_FALLBACK_EVENTS_LIMIT = 200;
export const DASHBOARD_FALLBACK_REPORTS_LIMIT = DASHBOARD_SCANS_LIMIT;
export const DASHBOARD_REASONING_PREVIEW_LENGTH = 200;

export const ACTIVE_SCAN_STATUSES = [
  'QUEUED',
  'RECON',
  'ATTACK',
  'SECRETS',
  'VALIDATION',
  'PATCHING',
  'PATCH',
  'REPORTING',
] as const;

export const ACTIVE_SCAN_STATUS_VALUES: string[] = [
  ...ACTIVE_SCAN_STATUSES,
  ...ACTIVE_SCAN_STATUSES.map((status) => status.toLowerCase()),
];

export const CRITICAL_CONFIRMATION_SEVERITIES = ['critical', 'high'] as const;

export function truncateReasoning(
  reasoning: string | null | undefined,
  maxLength: number = DASHBOARD_REASONING_PREVIEW_LENGTH
): string | null | undefined {
  if (typeof reasoning !== 'string' || reasoning.length <= maxLength) {
    return reasoning;
  }
  if (maxLength <= 1) {
    return reasoning.slice(0, Math.max(0, maxLength));
  }
  return `${reasoning.slice(0, maxLength - 1)}…`;
}
