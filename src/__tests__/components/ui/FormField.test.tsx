import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { FormField } from '@/components/ui/FormField';

describe('FormField', () => {
  it('generates a stable id with useId and associates label htmlFor with input', () => {
    render(<FormField label="Target URL" placeholder="https://example.com" />);

    const input = screen.getByLabelText('Target URL');
    const label = screen.getByText('Target URL');

    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('id');
    expect(label).toHaveAttribute('for', input.getAttribute('id'));
  });

  it('forwards required, autoComplete, aria-invalid, and aria-describedby', () => {
    render(
      <FormField
        id="new-password"
        label="New Password"
        type="password"
        required
        autoComplete="new-password"
        invalid
        aria-describedby="external-error"
      />
    );

    const input = screen.getByLabelText('New Password');
    expect(input).toHaveAttribute('id', 'new-password');
    expect(input).toBeRequired();
    expect(input).toHaveAttribute('autocomplete', 'new-password');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'external-error');
  });

  it('links hint and external error IDs together in aria-describedby', () => {
    render(
      <FormField
        id="signup-password"
        label="Password"
        type="password"
        hint="Use at least 8 characters."
        invalid
        aria-describedby="form-error-banner"
      />
    );

    const input = screen.getByLabelText('Password');
    const hint = screen.getByText('Use at least 8 characters.');

    expect(hint).toHaveAttribute('id', 'signup-password-hint');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute(
      'aria-describedby',
      'signup-password-hint form-error-banner'
    );
  });

  it('renders inline field error with role="alert" and marks input aria-invalid', () => {
    render(
      <FormField
        id="email"
        label="Email"
        error="Email is required"
      />
    );

    const input = screen.getByLabelText('Email');
    const errorAlert = screen.getByRole('alert');

    expect(errorAlert).toHaveTextContent('Email is required');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', errorAlert.getAttribute('id'));
  });
});
