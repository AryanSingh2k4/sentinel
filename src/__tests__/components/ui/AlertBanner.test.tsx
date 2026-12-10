import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { AlertBanner } from '@/components/ui/AlertBanner';

describe('AlertBanner', () => {
  it('renders role="alert" for error variant', () => {
    render(
      <AlertBanner id="login-error" variant="error">
        Email and password are required
      </AlertBanner>
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('id', 'login-error');
    expect(alert).toHaveTextContent('Email and password are required');
  });

  it('renders role="status" for success and status variants', () => {
    const { rerender } = render(
      <AlertBanner variant="success">Password reset link sent.</AlertBanner>
    );

    expect(screen.getByRole('status')).toHaveTextContent('Password reset link sent.');

    rerender(
      <AlertBanner variant="status" aria-busy="true">
        Loading scan telemetry
      </AlertBanner>
    );

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Loading scan telemetry');
    expect(status).toHaveAttribute('aria-busy', 'true');
  });
});
