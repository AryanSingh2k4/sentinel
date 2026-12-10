import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { LiveAnnouncerProvider, useAnnounce } from '@/components/LiveAnnouncer';

function AnnounceTester() {
  const { announce } = useAnnounce();
  return (
    <div>
      <button type="button" onClick={() => announce('Copied logs', 'polite')}>
        Announce Polite
      </button>
      <button type="button" onClick={() => announce('Critical failure', 'assertive')}>
        Announce Assertive
      </button>
    </div>
  );
}

describe('LiveAnnouncerProvider & useAnnounce', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('mounts empty polite status and assertive alert regions on initial render', () => {
    render(
      <LiveAnnouncerProvider>
        <AnnounceTester />
      </LiveAnnouncerProvider>
    );

    const statusRegion = screen.getByRole('status');
    const alertRegion = screen.getByRole('alert');

    expect(statusRegion).toHaveAttribute('aria-live', 'polite');
    expect(statusRegion).toHaveTextContent('');
    expect(alertRegion).toHaveAttribute('aria-live', 'assertive');
    expect(alertRegion).toHaveTextContent('');
  });

  it('announces polite and assertive messages and clears before re-announcing identical text', () => {
    render(
      <LiveAnnouncerProvider>
        <AnnounceTester />
      </LiveAnnouncerProvider>
    );

    fireEvent.click(screen.getByText('Announce Polite'));
    expect(screen.getByRole('status')).toHaveTextContent('Copied logs');

    // Repeating identical message clears first and re-populates after delay
    fireEvent.click(screen.getByText('Announce Polite'));
    expect(screen.getByRole('status')).toHaveTextContent('');

    act(() => {
      jest.advanceTimersByTime(60);
    });
    expect(screen.getByRole('status')).toHaveTextContent('Copied logs');

    fireEvent.click(screen.getByText('Announce Assertive'));
    expect(screen.getByRole('alert')).toHaveTextContent('Critical failure');
  });
});
