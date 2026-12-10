import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { SearchInput } from '@/components/ui/SearchInput';

describe('SearchInput', () => {
  it('exposes an accessible name via its visually hidden label', () => {
    render(
      <SearchInput
        label="Filter scan logs"
        value=""
        onChange={jest.fn()}
        placeholder="Filter logs..."
      />
    );

    const input = screen.getByLabelText('Filter scan logs');
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('placeholder', 'Filter logs...');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders a labeled clear button when value is non-empty and clears on click', () => {
    const handleClear = jest.fn();
    render(
      <SearchInput
        label="Search exposed secrets"
        value="aws_key"
        onChange={jest.fn()}
        onClear={handleClear}
        clearLabel="Clear secrets search"
      />
    );

    const clearButton = screen.getByRole('button', { name: 'Clear secrets search' });
    expect(clearButton).toBeInTheDocument();

    fireEvent.click(clearButton);
    expect(handleClear).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Search exposed secrets')).toHaveFocus();
  });

  it('generates a default clear button aria-label when clearLabel is omitted', () => {
    render(
      <SearchInput
        label="Search technologies"
        value="nginx"
        onChange={jest.fn()}
        onClear={jest.fn()}
      />
    );

    expect(
      screen.getByRole('button', { name: 'Clear search technologies' })
    ).toBeInTheDocument();
  });
});
