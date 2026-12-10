'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';
import { Sun, Moon, Laptop, Check } from 'lucide-react';
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuRadioItemIndicator,
  MenuTrigger,
} from '@/components/ui/menu';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function useIsMounted() {
  return React.useSyncExternalStore(
    emptySubscribe,
    getClientSnapshot,
    getServerSnapshot
  );
}

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const mounted = useIsMounted();

  if (!mounted) {
    return (
      <div className="h-8 w-8 rounded-full bg-secondary border border-border" />
    );
  }

  const currentIcon =
    resolvedTheme === 'dark' ? (
      <Moon className="h-3.5 w-3.5 text-foreground" aria-hidden="true" />
    ) : (
      <Sun className="h-3.5 w-3.5 text-foreground" aria-hidden="true" />
    );

  return (
    <Menu>
      <MenuTrigger
        className="h-8 w-8 rounded-full bg-card hover:bg-muted border border-border flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 cursor-pointer"
        aria-label="Toggle theme"
        title={`Current theme: ${theme} (Click to change)`}
      >
        {currentIcon}
      </MenuTrigger>

      <MenuContent className="w-36">
        <MenuRadioGroup
          value={theme ?? 'system'}
          onValueChange={(nextTheme) => setTheme(nextTheme)}
        >
          <MenuRadioItem value="light" closeOnClick>
            <div className="flex items-center gap-2">
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Light</span>
            </div>
            <MenuRadioItemIndicator>
              <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            </MenuRadioItemIndicator>
          </MenuRadioItem>

          <MenuRadioItem value="dark" closeOnClick>
            <div className="flex items-center gap-2">
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dark</span>
            </div>
            <MenuRadioItemIndicator>
              <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            </MenuRadioItemIndicator>
          </MenuRadioItem>

          <MenuRadioItem value="system" closeOnClick>
            <div className="flex items-center gap-2">
              <Laptop className="h-3.5 w-3.5" aria-hidden="true" />
              <span>System</span>
            </div>
            <MenuRadioItemIndicator>
              <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            </MenuRadioItemIndicator>
          </MenuRadioItem>
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

export function ThemeSegmentedControl() {
  const { theme, setTheme } = useTheme();
  const mounted = useIsMounted();

  if (!mounted) {
    return <div className="h-7 w-24 rounded-full bg-secondary border border-border" />;
  }

  return (
    <ToggleGroup
      aria-label="Theme preference"
      value={theme ? [theme] : []}
      onValueChange={(nextValue) => {
        if (nextValue.length > 0) {
          setTheme(nextValue[0]);
        }
      }}
      className="flex items-center p-0.5 bg-secondary border border-border rounded-full"
    >
      <ToggleGroupItem
        value="light"
        aria-label="Light mode"
        title="Light Mode"
        className="p-1 rounded-full transition-all cursor-pointer text-muted-foreground hover:text-foreground data-[pressed]:bg-card data-[pressed]:text-foreground data-[pressed]:shadow-xs"
      >
        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
      </ToggleGroupItem>

      <ToggleGroupItem
        value="dark"
        aria-label="Dark mode"
        title="Dark Mode"
        className="p-1 rounded-full transition-all cursor-pointer text-muted-foreground hover:text-foreground data-[pressed]:bg-card data-[pressed]:text-foreground data-[pressed]:shadow-xs"
      >
        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
      </ToggleGroupItem>

      <ToggleGroupItem
        value="system"
        aria-label="System preference"
        title="System Preference"
        className="p-1 rounded-full transition-all cursor-pointer text-muted-foreground hover:text-foreground data-[pressed]:bg-card data-[pressed]:text-foreground data-[pressed]:shadow-xs"
      >
        <Laptop className="h-3.5 w-3.5" aria-hidden="true" />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
