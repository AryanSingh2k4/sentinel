import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LiveAnnouncerProvider } from '@/components/LiveAnnouncer';
import { MonacoDiffViewer, type PatchItem } from '@/components/MonacoDiffViewer';

jest.mock('next-themes', () => ({
  useTheme: () => ({ resolvedTheme: 'light' }),
}));

jest.mock('@monaco-editor/react', () => ({
  DiffEditor: () => <div data-testid="mock-diff-editor" />,
}));

const samplePatch: PatchItem = {
  findingId: 'finding-1',
  title: 'SQL Injection',
  fileLocation: 'src/app/api/users/route.ts',
  originalCode: 'const q = `SELECT * FROM users WHERE id = ${id}`;',
  patchedCode: 'const q = "SELECT * FROM users WHERE id = $1";',
  unifiedDiff: '- const q = ...\n+ const q = ...',
  explanation: 'Use parameterized query.',
  sandboxPassed: true,
};

describe('MonacoDiffViewer copy announcement', () => {
  it('announces politely when Copy Diff completes without moving keyboard focus', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, {
      clipboard: { writeText },
    });

    render(
      <LiveAnnouncerProvider>
        <MonacoDiffViewer patch={samplePatch} />
      </LiveAnnouncerProvider>
    );

    const copyButton = screen.getByRole('button', { name: /copy diff/i });
    copyButton.focus();
    expect(copyButton).toHaveFocus();

    fireEvent.click(copyButton);

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(
        'Diff for src/app/api/users/route.ts copied to clipboard'
      );
    });

    expect(writeText).toHaveBeenCalledWith(samplePatch.unifiedDiff);
    expect(copyButton).toHaveFocus();
  });
});
