import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MonacoDiffViewer, PatchItem } from '@/components/MonacoDiffViewer';

type MockDiffEditorProps = {
  height?: string;
  language?: string;
  original?: string;
  modified?: string;
  theme?: string;
  options?: Record<string, unknown>;
};

jest.mock('@monaco-editor/react', () => {
  const state: { lastProps: MockDiffEditorProps | null } = { lastProps: null };
  const DiffEditor = (props: MockDiffEditorProps) => {
    state.lastProps = props;
    return <div data-testid="mock-monaco-diff-editor" />;
  };
  return {
    __esModule: true,
    DiffEditor,
    __mockState: state,
  };
});

jest.mock('next/dynamic', () => {
  const dynamicState: {
    forceLoading: boolean;
    loadingComponent: (() => React.ReactNode) | null;
  } = {
    forceLoading: false,
    loadingComponent: null,
  };

  const dynamicMock = (
    _loader: () => Promise<unknown>,
    options?: { loading?: () => React.ReactNode }
  ) => {
    if (options?.loading) {
      dynamicState.loadingComponent = options.loading;
    }
    return function DynamicMock(props: MockDiffEditorProps) {
      if (dynamicState.forceLoading && options?.loading) {
        return <>{options.loading()}</>;
      }
      const { DiffEditor } = jest.requireMock('@monaco-editor/react') as {
        DiffEditor: (p: MockDiffEditorProps) => React.ReactElement;
      };
      return <DiffEditor {...props} />;
    };
  };

  return {
    __esModule: true,
    default: dynamicMock,
    __dynamicState: dynamicState,
  };
});

jest.mock('next-themes', () => ({
  useTheme: () => ({ resolvedTheme: 'dark' }),
}));

const monacoMock = jest.requireMock('@monaco-editor/react') as {
  __mockState: { lastProps: MockDiffEditorProps | null };
};
const dynamicMockModule = jest.requireMock('next/dynamic') as {
  __dynamicState: {
    forceLoading: boolean;
    loadingComponent: (() => React.ReactNode) | null;
  };
};

const samplePatch: PatchItem = {
  findingId: 'finding-1',
  title: 'Fix SQL injection',
  fileLocation: 'src/lib/db.ts',
  astLineStart: 12,
  astLineEnd: 24,
  originalCode: 'const q = `SELECT * FROM users WHERE id = ${id}`;',
  patchedCode: 'const q = "SELECT * FROM users WHERE id = $1";',
  unifiedDiff: '--- a/src/lib/db.ts\n+++ b/src/lib/db.ts\n@@ -1 +1 @@\n-old\n+new',
  explanation: 'Replaced string interpolation with parameterized query.',
  sandboxPassed: true,
  selfHealingRetries: 1,
  branchName: 'sentinel/fix-sql-injection',
  prUrl: 'https://github.com/example/repo/pull/42',
  prNumber: 42,
};

describe('MonacoDiffViewer accessibility', () => {
  beforeEach(() => {
    monacoMock.__mockState.lastProps = null;
    dynamicMockModule.__dynamicState.forceLoading = false;
    jest.useFakeTimers();
    Object.assign(navigator, {
      clipboard: {
        writeText: jest.fn().mockResolvedValue(undefined),
      },
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('configures DiffEditor with tabFocusMode, accessibilitySupport, and ariaLabel', () => {
    render(<MonacoDiffViewer patch={samplePatch} />);

    expect(screen.getByTestId('mock-monaco-diff-editor')).toBeInTheDocument();
    expect(monacoMock.__mockState.lastProps?.options).toMatchObject({
      readOnly: true,
      renderSideBySide: true,
      tabFocusMode: true,
      accessibilitySupport: 'auto',
      ariaLabel: 'Code diff editor for src/lib/db.ts',
    });
  });

  it('renders visible keyboard navigation guidance including Windows/Linux and macOS shortcuts', () => {
    render(<MonacoDiffViewer patch={samplePatch} />);

    expect(screen.getByText(/moves focus out of the editor/i)).toBeInTheDocument();
    expect(screen.getByText('Tab')).toBeInTheDocument();
    expect(screen.getByText('Ctrl+M')).toBeInTheDocument();
    expect(screen.getByText('Control+Shift+M')).toBeInTheDocument();
  });

  it('exposes a labeled region landmark for the diff card', () => {
    render(<MonacoDiffViewer patch={samplePatch} />);

    const region = screen.getByRole('region', {
      name: 'Code diff for src/lib/db.ts',
    });
    expect(region).toBeInTheDocument();
  });

  it('marks the dynamic loading fallback with role="status" and aria-live="polite"', () => {
    dynamicMockModule.__dynamicState.forceLoading = true;
    render(<MonacoDiffViewer patch={samplePatch} />);

    expect(dynamicMockModule.__dynamicState.loadingComponent).not.toBeNull();
    const loadingStatus = screen.getByText('Loading Monaco Diff Editor...');
    expect(loadingStatus).toHaveAttribute('role', 'status');
    expect(loadingStatus).toHaveAttribute('aria-live', 'polite');
  });

  it('sets type="button" and toggles aria-pressed on the view mode button', () => {
    render(<MonacoDiffViewer patch={samplePatch} />);

    const toggleButton = screen.getByRole('button', { name: 'Inline' });
    expect(toggleButton).toHaveAttribute('type', 'button');
    expect(toggleButton).toHaveAttribute('aria-pressed', 'false');
    expect(monacoMock.__mockState.lastProps?.options?.renderSideBySide).toBe(true);

    fireEvent.click(toggleButton);

    const updatedToggleButton = screen.getByRole('button', { name: 'Side-by-Side' });
    expect(updatedToggleButton).toHaveAttribute('aria-pressed', 'true');
    expect(monacoMock.__mockState.lastProps?.options?.renderSideBySide).toBe(false);
  });

  it('sets type="button" on the copy button and announces clipboard feedback in a status region', () => {
    render(<MonacoDiffViewer patch={samplePatch} />);

    const copyButton = screen.getByRole('button', { name: 'Copy Diff' });
    expect(copyButton).toHaveAttribute('type', 'button');

    const statusRegion = screen.getByRole('status');
    expect(statusRegion).toHaveAttribute('aria-live', 'polite');
    expect(statusRegion).toHaveClass('sr-only');
    expect(statusRegion).toHaveTextContent('');

    fireEvent.click(copyButton);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(samplePatch.unifiedDiff);
    expect(statusRegion).toHaveTextContent('Diff copied to clipboard');

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(statusRegion).toHaveTextContent('');
  });

  it('includes screen-reader new-tab notice on the pull request link', () => {
    render(<MonacoDiffViewer patch={samplePatch} />);

    const prLink = screen.getByRole('link', {
      name: /View Pull Request\s*\(opens in a new tab\)/i,
    });
    expect(prLink).toHaveAttribute('href', samplePatch.prUrl);
    expect(prLink).toHaveAttribute('target', '_blank');
    expect(prLink).toHaveAttribute('rel', 'noopener noreferrer');

    const srNotice = screen.getByText('(opens in a new tab)');
    expect(srNotice).toHaveClass('sr-only');
  });

  it('marks all decorative lucide icons as aria-hidden="true"', () => {
    const { container } = render(<MonacoDiffViewer patch={samplePatch} />);

    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBeGreaterThanOrEqual(5);
    svgs.forEach(svg => {
      expect(svg).toHaveAttribute('aria-hidden', 'true');
    });
  });
});
