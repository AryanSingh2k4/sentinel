import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { LoginScene } from '@/components/LoginScene';

describe('LoginScene accessibility & motion controls', () => {
  it('wraps decorative SVG, SentinelMark, and mock telemetry cards in aria-hidden="true"', () => {
    const { container } = render(<LoginScene />);

    const hiddenWrapper = container.querySelector('[aria-hidden="true"][data-animations-paused]');
    expect(hiddenWrapper).toBeInTheDocument();
    expect(hiddenWrapper).toHaveTextContent('24 endpoints mapped');
    expect(hiddenWrapper).toHaveTextContent('AI triage');
    expect(hiddenWrapper).toHaveTextContent('Evidence attached');
    expect(hiddenWrapper).toHaveTextContent('PR opened');
  });

  it('exposes a keyboard-accessible Pause/Play animations button outside aria-hidden with aria-pressed', () => {
    const { container } = render(<LoginScene />);

    const toggleButton = screen.getByRole('button', { name: /pause animations/i });
    expect(toggleButton).toBeInTheDocument();
    expect(toggleButton).toHaveAttribute('aria-pressed', 'false');
    expect(toggleButton.closest('[aria-hidden="true"]')).toBeNull();

    const hiddenWrapper = container.querySelector('[aria-hidden="true"][data-animations-paused]');
    expect(hiddenWrapper).toHaveAttribute('data-animations-paused', 'false');
    expect(hiddenWrapper).not.toHaveClass('login-scene-paused');

    fireEvent.click(toggleButton);

    expect(toggleButton).toHaveAttribute('aria-pressed', 'true');
    expect(toggleButton).toHaveTextContent(/play animations/i);
    expect(hiddenWrapper).toHaveAttribute('data-animations-paused', 'true');
    expect(hiddenWrapper).toHaveClass('login-scene-paused');

    // Animated elements inside the scene receive animation-play-state: paused
    const floatingCard = container.querySelector('.animate-float') as HTMLElement | null;
    expect(floatingCard).not.toBeNull();
    expect(floatingCard?.style.animationPlayState).toBe('paused');
  });
});
