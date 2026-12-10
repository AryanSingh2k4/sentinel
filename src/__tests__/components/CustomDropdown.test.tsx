import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CustomDropdown, type DropdownOption } from '@/components/CustomDropdown';

const OPTIONS: DropdownOption<'all' | 'verified' | 'pattern' | 'fp'>[] = [
  { value: 'all', label: 'All Verification Statuses' },
  { value: 'verified', label: 'Live Active Keys Only', dotColor: 'bg-destructive' },
  { value: 'pattern', label: 'Pattern Matches Only', dotColor: 'bg-warning' },
  { value: 'fp', label: 'False Positives Filtered', dotColor: 'bg-muted-foreground' },
];

describe('CustomDropdown', () => {
  it('renders combobox trigger with aria-haspopup and aria-expanded and selects options via click', async () => {
    const onChange = jest.fn();

    function Harness() {
      const [val, setVal] = React.useState<'all' | 'verified' | 'pattern' | 'fp'>('all');
      return (
        <CustomDropdown
          value={val}
          onChange={(next) => {
            setVal(next);
            onChange(next);
          }}
          options={OPTIONS}
        />
      );
    }

    render(<Harness />);

    const trigger = screen.getByRole('combobox');
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveTextContent('All Verification Statuses');

    fireEvent.click(trigger);

    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(4);
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(options[1]).toHaveAttribute('aria-selected', 'false');

    fireEvent.pointerDown(options[1]);
    fireEvent.mouseUp(options[1]);
    fireEvent.click(options[1]);

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith('verified');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).toHaveTextContent('Live Active Keys Only');
    });
  });

  it('supports keyboard navigation (ArrowDown, End, Home, Enter, Escape) and returns focus to trigger', async () => {
    const onChange = jest.fn();

    function Harness() {
      const [val, setVal] = React.useState<'all' | 'verified' | 'pattern' | 'fp'>('all');
      return (
        <CustomDropdown
          value={val}
          onChange={(next) => {
            setVal(next);
            onChange(next);
          }}
          options={OPTIONS}
        />
      );
    }

    render(<Harness />);

    const trigger = screen.getByRole('combobox');
    trigger.focus();

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });

    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    // Escape closes and returns focus to trigger
    fireEvent.keyDown(document.activeElement || trigger, { key: 'Escape' });
    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).toHaveFocus();
    });

    // Re-open, wait for option focus, then navigate End -> Home -> ArrowDown -> Enter
    fireEvent.click(trigger);
    await waitFor(() => {
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      expect(screen.getAllByRole('option')[0]).toHaveFocus();
    });

    const options = screen.getAllByRole('option');
    fireEvent.keyDown(options[0], { key: 'End' });
    await waitFor(() => {
      expect(options[3]).toHaveFocus();
    });

    fireEvent.keyDown(options[3], { key: 'Home' });
    await waitFor(() => {
      expect(options[0]).toHaveFocus();
    });

    fireEvent.keyDown(options[0], { key: 'ArrowDown' });
    await waitFor(() => {
      expect(options[1]).toHaveFocus();
    });

    fireEvent.keyDown(options[1], { key: 'Enter' });

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith('verified');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).toHaveFocus();
    });
  });
});
