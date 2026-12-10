import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import Dashboard from '../page';

const mockPush = jest.fn();
const mockRefresh = jest.fn();
const mockToast = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}));

jest.mock('../../components/Toast', () => ({
  useToast: () => ({
    toast: mockToast,
  }),
}));

jest.mock('../../lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: jest.fn(async () => ({ data: { user: { email: 'operator@sentinel.test' } } })),
      signOut: jest.fn(async () => ({})),
    },
    channel: jest.fn(() => {
      const ch = {
        on: jest.fn().mockReturnThis(),
        subscribe: jest.fn().mockReturnThis(),
      };
      return ch;
    }),
    removeChannel: jest.fn(),
  }),
}));

function makeDashboardPayload(includeAllTech: boolean) {
  const techCount = includeAllTech ? 8 : 5;
  return {
    scans: [
      { id: 'scan-0001-aaaa', status: 'COMPLETED', target: 'example.com' },
      { id: 'scan-0002-bbbb', status: 'RECON', target: 'api.example.com' },
    ],
    technologies: Array.from({ length: techCount }, (_, i) => ({
      id: `tech-000${i + 1}`,
      technology: `Framework-${i + 1}`,
      confidence: 99,
    })),
    findings: [
      {
        id: 'cand-0001-aaaa',
        title: 'Reflected XSS',
        severity: 'high',
        reasoning: 'Truncated preview…',
      },
    ],
    confirmedFindings: [
      {
        id: 'conf-0001-aaaa',
        severity: 'critical',
        confirmed: true,
        candidate_findings: { title: 'SQL Injection' },
      },
    ],
    metrics: {
      activeScanCount: 14,
      criticalConfirmedCount: 27,
      pendingReviewCount: 83,
      verifiedCount: 42,
    },
    totals: {
      scansTotal: 150,
      technologiesTotal: 12,
      findingsTotal: 210,
      confirmedFindingsTotal: 127,
    },
  };
}

describe('Dashboard page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      const includeAllTech = url.includes('includeAllTech=true');
      return {
        ok: true,
        json: async () => makeDashboardPayload(includeAllTech),
      } as Response;
    });
  });

  it('displays exact server-provided KPI counts and table header totals even when arrays are bounded', async () => {
    render(<Dashboard />);

    await waitFor(() => {
      expect(screen.getByText('14')).toBeInTheDocument();
      expect(screen.getByText('27')).toBeInTheDocument();
      expect(screen.getByText('83')).toBeInTheDocument();
      expect(screen.getByText('42')).toBeInTheDocument();
    });

    expect(screen.getByText('150 total')).toBeInTheDocument();
    expect(screen.getByText('12 discovered')).toBeInTheDocument();
    expect(screen.getByText('210 results')).toBeInTheDocument();
    expect(screen.getByText('127 total · Validated by Sentinel Triage')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Show All \(12\)/i })).toBeInTheDocument();
  });

  it('fetches includeAllTech=true when expanding technologies and collapses back to default on Show Less', async () => {
    render(<Dashboard />);

    const showAllBtn = await screen.findByRole('button', { name: /Show All \(12\)/i });
    expect(screen.getByText('Framework-5')).toBeInTheDocument();
    expect(screen.queryByText('Framework-6')).not.toBeInTheDocument();

    fireEvent.click(showAllBtn);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/dashboard?includeAllTech=true');
      expect(screen.getByText('Framework-8')).toBeInTheDocument();
    });

    const showLessBtn = screen.getByRole('button', { name: /Show Less/i });
    fireEvent.click(showLessBtn);

    await waitFor(() => {
      expect(screen.queryByText('Framework-6')).not.toBeInTheDocument();
    });

    // Verify last fetch call returned to the default endpoint without includeAllTech=true
    const calls = (global.fetch as jest.Mock).mock.calls.map((c) => c[0]);
    expect(calls[calls.length - 1]).toBe('/api/dashboard');
  });
});
