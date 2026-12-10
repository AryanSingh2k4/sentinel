import fs from 'node:fs';
import path from 'node:path';

type TokenMap = Record<string, string>;

function parseCssBlock(css: string, selector: string): TokenMap {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`, 'm'));
  if (!match) {
    throw new Error(`Could not find CSS block for selector "${selector}"`);
  }

  const tokens: TokenMap = {};
  const propRegex = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let propMatch: RegExpExecArray | null;
  while ((propMatch = propRegex.exec(match[1])) !== null) {
    tokens[propMatch[1].trim()] = propMatch[2].trim();
  }
  return tokens;
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(normalized)) {
    throw new Error(`Expected 6-digit hex color, received "${hex}"`);
  }
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Theme CSS token contrast (WCAG 2.2 AA)', () => {
  const globalsCssPath = path.resolve(process.cwd(), 'src/app/globals.css');
  const cssContent = fs.readFileSync(globalsCssPath, 'utf8');
  const lightTokens = parseCssBlock(cssContent, ':root');
  const darkTokens = parseCssBlock(cssContent, '.dark');

  const themes: Array<{ name: string; tokens: TokenMap }> = [
    { name: 'light (:root)', tokens: lightTokens },
    { name: 'dark (.dark)', tokens: darkTokens },
  ];

  const surfaces = ['--card', '--background', '--secondary', '--muted'] as const;

  describe.each(themes)('$name theme', ({ tokens }) => {
    it('meets 4.5:1 normal text contrast for core foreground/surface pairs', () => {
      const pairs: Array<[string, string]> = [
        ['--foreground', '--background'],
        ['--card-foreground', '--card'],
        ['--popover-foreground', '--popover'],
        ['--secondary-foreground', '--secondary'],
        ['--accent-foreground', '--accent'],
        ['--muted-foreground', '--background'],
        ['--muted-foreground', '--card'],
        ['--muted-foreground', '--secondary'],
        ['--muted-foreground', '--muted'],
        ['--primary-foreground', '--primary'],
        ['--primary-foreground', '--primary-hover'],
        ['--destructive-foreground', '--destructive'],
      ];

      for (const [fg, bg] of pairs) {
        const ratio = contrastRatio(tokens[fg], tokens[bg]);
        expect({ pair: `${fg} (${tokens[fg]}) on ${bg} (${tokens[bg]})`, ratio }).toEqual(
          expect.objectContaining({
            ratio: expect.any(Number),
          })
        );
        expect(ratio).toBeGreaterThanOrEqual(4.5);
      }
    });

    it('meets 4.5:1 normal text contrast and 3:1 icon contrast for primary and semantic tokens on all surfaces', () => {
      const semanticTokens = [
        '--primary',
        '--primary-hover',
        '--destructive',
        '--success',
        '--warning',
        '--info',
      ] as const;

      for (const fg of semanticTokens) {
        for (const bg of surfaces) {
          const ratio = contrastRatio(tokens[fg], tokens[bg]);
          expect(ratio).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    it('meets 3:1 non-text contrast for interactive control borders (--input) and focus rings (--ring)', () => {
      const nonTextTokens = ['--input', '--ring'] as const;

      for (const token of nonTextTokens) {
        for (const bg of surfaces) {
          const ratio = contrastRatio(tokens[token], tokens[bg]);
          expect(ratio).toBeGreaterThanOrEqual(3.0);
        }
      }
    });

    it('keeps decorative hairline borders (--border) separate from interactive control borders (--input)', () => {
      expect(tokens['--border']).toBeDefined();
      expect(tokens['--input']).toBeDefined();
      expect(tokens['--border'].toLowerCase()).not.toBe(tokens['--input'].toLowerCase());
    });
  });
});
