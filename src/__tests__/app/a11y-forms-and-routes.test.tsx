import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import LoginPage from '@/app/login/page';
import UpdatePasswordPage from '@/app/auth/update-password/page';
import RouteError from '@/app/error';
import RouteLoading from '@/app/loading';
import ReportsListPage from '@/app/reports/page';
import Dashboard from '@/app/page';
import GitHubScannerPage from '@/app/github-scanner/page';

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    refresh: jest.fn(),
  }),
}));

jest.mock('../../lib/supabase/client', () => {
  const channelObj = {
    on: jest.fn().mockReturnThis(),
    subscribe: jest.fn().mockReturnThis(),
  };
  return {
    createClient: () => ({
      auth: {
        signInWithPassword: jest.fn().mockResolvedValue({ error: null }),
        signInWithOAuth: jest.fn().mockResolvedValue({ error: null }),
        resetPasswordForEmail: jest.fn().mockResolvedValue({ error: null }),
        signUp: jest.fn().mockResolvedValue({ error: null }),
        updateUser: jest.fn().mockResolvedValue({ error: null }),
        getUser: jest.fn().mockResolvedValue({ data: { user: { email: 'op@sentinel.dev' } } }),
      },
      channel: jest.fn(() => channelObj),
      removeChannel: jest.fn(),
    }),
  };
});

jest.mock('../../components/theme-toggle', () => ({
  ThemeToggle: () => <button type="button">Theme</button>,
}));

jest.mock('../../components/LoginScene', () => ({
  LoginScene: () => <div data-testid="login-scene" />,
}));

jest.mock('../../components/Toast', () => ({
  useToast: () => ({ toast: jest.fn() }),
}));

describe('Accessibility of Sentinel forms and route boundaries', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  describe('/login page', () => {
    it('renders role="alert" and wires aria-invalid and aria-describedby on empty submit', () => {
      render(<LoginPage />);

      const emailInput = screen.getByLabelText('Email address');
      const passwordInput = screen.getByLabelText('Password');

      expect(emailInput).toBeRequired();
      expect(passwordInput).toBeRequired();
      expect(emailInput).toHaveAttribute('autocomplete', 'email');
      expect(passwordInput).toHaveAttribute('autocomplete', 'current-password');

      const submitButtons = screen.getAllByRole('button', { name: /Sign in/i });
      const formSubmitButton = submitButtons.find((btn) => btn.getAttribute('type') === 'submit');
      expect(formSubmitButton).toBeDefined();
      fireEvent.click(formSubmitButton!);

      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent('Email and password are required');
      const alertId = alert.getAttribute('id');
      expect(alertId).toBeTruthy();

      expect(emailInput).toHaveAttribute('aria-invalid', 'true');
      expect(passwordInput).toHaveAttribute('aria-invalid', 'true');
      expect(emailInput).toHaveAttribute('aria-describedby', alertId);
      expect(passwordInput).toHaveAttribute('aria-describedby', alertId);
    });

    it('links both signup password hint and error alert in aria-describedby', () => {
      render(<LoginPage />);

      fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

      const passwordInput = screen.getByLabelText('Password');
      const confirmInput = screen.getByLabelText('Confirm password');
      const hint = screen.getByText('Use at least 8 characters.');

      expect(passwordInput).toHaveAttribute('autocomplete', 'new-password');
      expect(confirmInput).toHaveAttribute('autocomplete', 'new-password');
      expect(passwordInput.getAttribute('aria-describedby')).toContain(hint.getAttribute('id'));

      const submitButton = screen
        .getAllByRole('button', { name: /Create account/i })
        .find((btn) => btn.getAttribute('type') === 'submit');
      fireEvent.click(submitButton!);

      const alert = screen.getByRole('alert');
      const alertId = alert.getAttribute('id');
      expect(alertId).toBeTruthy();
      expect(passwordInput).toHaveAttribute('aria-invalid', 'true');
      expect(passwordInput.getAttribute('aria-describedby')).toContain(hint.getAttribute('id')!);
      expect(passwordInput.getAttribute('aria-describedby')).toContain(alertId!);
    });
  });

  describe('/auth/update-password page', () => {
    it('sets autoComplete="new-password" and required, and announces empty submit errors', () => {
      render(<UpdatePasswordPage />);

      const passwordInput = screen.getByLabelText('New Password');
      const confirmInput = screen.getByLabelText('Confirm New Password');

      expect(passwordInput).toBeRequired();
      expect(confirmInput).toBeRequired();
      expect(passwordInput).toHaveAttribute('autocomplete', 'new-password');
      expect(confirmInput).toHaveAttribute('autocomplete', 'new-password');

      fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));

      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent('Please fill in all fields');
      const alertId = alert.getAttribute('id');
      expect(alertId).toBeTruthy();

      expect(passwordInput).toHaveAttribute('aria-invalid', 'true');
      expect(confirmInput).toHaveAttribute('aria-invalid', 'true');
      expect(passwordInput).toHaveAttribute('aria-describedby', alertId);
      expect(confirmInput).toHaveAttribute('aria-describedby', alertId);
    });
  });

  describe('Route error and loading boundaries', () => {
    it('renders role="alert" in error.tsx', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      render(<RouteError error={new Error('Boom')} reset={jest.fn()} />);

      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent('Something went off-script.');
      consoleErrorSpy.mockRestore();
    });

    it('renders role="status" in loading.tsx without stealing focus', () => {
      const initialActive = document.activeElement;
      render(<RouteLoading />);

      const status = screen.getByRole('status');
      expect(status).toHaveTextContent('Opening the console');
      expect(document.activeElement).toBe(initialActive);
    });
  });

  describe('/reports page', () => {
    it('exposes role="status" while loading and role="alert" on fetch error', async () => {
      let rejectFetch: (reason?: unknown) => void;
      const fetchPromise = new Promise<Response>((_resolve, reject) => {
        rejectFetch = reject;
      });
      global.fetch = jest.fn().mockReturnValue(fetchPromise) as unknown as typeof fetch;

      render(<ReportsListPage />);

      const status = screen.getByRole('status');
      expect(status).toHaveAttribute('aria-busy', 'true');

      rejectFetch!(new Error('Database unavailable'));

      await waitFor(() => {
        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('Unable to load reports');
        expect(alert).toHaveTextContent('Database unavailable');
      });
    });
  });

  describe('Dashboard New Scan modal', () => {
    it('associates target URL label via htmlFor and announces API errors with role="alert"', async () => {
      global.fetch = jest.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url === '/api/scans') {
          return Promise.resolve({
            ok: false,
            json: async () => ({ error: 'Invalid target domain' }),
          } as Response);
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({ scans: [], findings: [], technologies: [] }),
        } as Response);
      }) as unknown as typeof fetch;

      render(<Dashboard />);

      const newScanButtons = screen.getAllByRole('button', { name: /New Scan/i });
      fireEvent.click(newScanButtons[0]);

      const targetInput = screen.getByLabelText('Target Domain / URL');
      expect(targetInput).toBeRequired();

      fireEvent.change(targetInput, { target: { value: 'invalid-target' } });
      fireEvent.click(screen.getByRole('button', { name: /Start Web Scan/i }));

      await waitFor(() => {
        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('Invalid target domain');
        expect(targetInput).toHaveAttribute('aria-invalid', 'true');
        expect(targetInput).toHaveAttribute('aria-describedby', alert.getAttribute('id'));
      });
    });
  });

  describe('/github-scanner page', () => {
    it('exposes labeled secrets search input and wires repo URL aria-invalid/aria-describedby on error', async () => {
      global.fetch = jest.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url === '/api/scans') {
          return Promise.resolve({
            ok: false,
            json: async () => ({ error: 'Repository not accessible' }),
          } as Response);
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({
            metrics: {
              totalRepositoriesAudited: 0,
              verifiedActiveKeysCount: 0,
              totalSecretsCount: 0,
              falsePositivesFilteredCount: 0,
              detectorBreakdown: {},
            },
            secrets: [],
            scans: [],
          }),
        } as Response);
      }) as unknown as typeof fetch;

      render(<GitHubScannerPage />);

      const searchInput = screen.getByLabelText('Search exposed secrets');
      fireEvent.change(searchInput, { target: { value: 'stripe' } });
      const clearBtn = screen.getByRole('button', { name: 'Clear secrets search' });
      fireEvent.click(clearBtn);
      expect(searchInput).toHaveValue('');

      const repoInput = screen.getByLabelText('Repository URL');
      fireEvent.change(repoInput, { target: { value: 'https://github.com/org/private-repo' } });
      fireEvent.click(screen.getByRole('button', { name: /Audit & Patch Repository/i }));

      await waitFor(() => {
        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('Repository not accessible');
        expect(repoInput).toHaveAttribute('aria-invalid', 'true');
        expect(repoInput).toHaveAttribute('aria-describedby', alert.getAttribute('id'));
      });
    });
  });
});
