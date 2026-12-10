import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ToastProvider, useToast } from '@/components/Toast';

function ToastTrigger() {
  const { toast } = useToast();
  return (
    <div>
      <button
        type="button"
        onClick={() =>
          toast({
            title: 'Scan started',
            description: 'Pipeline queued.',
            variant: 'info',
            duration: 4200,
          })
        }
      >
        Show Info
      </button>
      <button
        type="button"
        onClick={() =>
          toast({
            title: 'Scan completed',
            variant: 'success',
            duration: 4200,
          })
        }
      >
        Show Success
      </button>
      <button
        type="button"
        onClick={() =>
          toast({
            title: 'Connection failed',
            description: 'Could not reach target.',
            variant: 'error',
          })
        }
      >
        Show Error
      </button>
    </div>
  );
}

describe('ToastProvider & ToastCard accessibility', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  it('mounts separate assertive and polite live regions and assigns matching roles', () => {
    const { container } = render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    );

    const assertiveRegion = container.querySelector('[aria-live="assertive"]');
    const politeRegion = container.querySelector('[aria-live="polite"]');
    expect(assertiveRegion).toBeInTheDocument();
    expect(politeRegion).toBeInTheDocument();

    fireEvent.click(screen.getByText('Show Info'));
    fireEvent.click(screen.getByText('Show Error'));

    const statusToast = screen.getByRole('status');
    const alertToast = screen.getByRole('alert');

    expect(politeRegion).toContainElement(statusToast);
    expect(assertiveRegion).toContainElement(alertToast);
    expect(statusToast).toHaveTextContent('Scan started');
    expect(alertToast).toHaveTextContent('Connection failed');
  });

  it('pauses auto-dismiss timer on mouse hover and resumes with remaining time on mouse leave', () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    );

    fireEvent.click(screen.getByText('Show Info'));
    const statusToast = screen.getByRole('status');

    // Advance 2000ms (2200ms remaining)
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();

    // Hover pauses timer
    fireEvent.mouseEnter(statusToast);
    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();

    // Mouse leave resumes with ~2200ms remaining
    fireEvent.mouseLeave(statusToast);
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('pauses auto-dismiss timer on keyboard focus and resumes on blur', () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    );

    fireEvent.click(screen.getByText('Show Success'));
    const dismissButton = screen.getByRole('button', { name: 'Dismiss notification' });

    act(() => {
      jest.advanceTimersByTime(1500);
    });
    fireEvent.focus(dismissButton);

    act(() => {
      jest.advanceTimersByTime(10000);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();

    fireEvent.blur(dismissButton);
    act(() => {
      jest.advanceTimersByTime(2600);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(200);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('keeps error toasts persistent until dismissed via button or Escape', () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    );

    fireEvent.click(screen.getByText('Show Error'));
    expect(screen.getByRole('alert')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(60000);
    });
    expect(screen.getByRole('alert')).toBeInTheDocument();

    // Dismiss with Escape
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    // Show again and dismiss via close button
    fireEvent.click(screen.getByText('Show Error'));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
