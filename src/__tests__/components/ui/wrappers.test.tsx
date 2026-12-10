import '@testing-library/jest-dom';
import React from 'react';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '@/components/ui/menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

describe('Shared @base-ui/react UI wrappers', () => {
  describe('Select wrapper', () => {
    it('exposes combobox/listbox/option ARIA attributes and supports keyboard navigation', async () => {
      function ControlledSelect() {
        const [value, setValue] = React.useState('all');
        return (
          <Select
            value={value}
            onValueChange={(next) => {
              if (next !== null) setValue(next);
            }}
          >
            <SelectTrigger aria-label="Status filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                <SelectItemText>All</SelectItemText>
              </SelectItem>
              <SelectItem value="active">
                <SelectItemText>Active</SelectItemText>
              </SelectItem>
              <SelectItem value="archived">
                <SelectItemText>Archived</SelectItemText>
              </SelectItem>
            </SelectContent>
          </Select>
        );
      }

      render(<ControlledSelect />);
      const trigger = screen.getByRole('combobox', { name: 'Status filter' });
      expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
      expect(trigger).toHaveAttribute('aria-expanded', 'false');

      fireEvent.click(trigger);

      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      const options = screen.getAllByRole('option');
      expect(options).toHaveLength(3);
      expect(options[0]).toHaveAttribute('aria-selected', 'true');
      expect(options[1]).toHaveAttribute('aria-selected', 'false');

      fireEvent.pointerDown(options[1]);
      fireEvent.mouseUp(options[1]);
      fireEvent.click(options[1]);

      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
      });

      fireEvent.click(trigger);
      await waitFor(() => {
        expect(screen.getAllByRole('option')[1]).toHaveAttribute(
          'aria-selected',
          'true'
        );
      });

      fireEvent.keyDown(document.activeElement || trigger, { key: 'Escape' });
      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
      });
    });
  });

  describe('Menu wrapper', () => {
    it('exposes menu and menuitemradio roles with aria-checked and closes on Escape', async () => {
      function ControlledMenu() {
        const [mode, setMode] = React.useState('light');
        return (
          <Menu>
            <MenuTrigger aria-label="Theme menu">Theme</MenuTrigger>
            <MenuContent>
              <MenuRadioGroup value={mode} onValueChange={setMode}>
                <MenuRadioItem value="light">Light</MenuRadioItem>
                <MenuRadioItem value="dark">Dark</MenuRadioItem>
                <MenuRadioItem value="system">System</MenuRadioItem>
              </MenuRadioGroup>
            </MenuContent>
          </Menu>
        );
      }

      render(<ControlledMenu />);
      const trigger = screen.getByRole('button', { name: 'Theme menu' });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).toHaveAttribute('aria-haspopup', 'menu');

      fireEvent.click(trigger);

      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('menu')).toBeInTheDocument();
      });

      const items = screen.getAllByRole('menuitemradio');
      expect(items).toHaveLength(3);
      expect(items[0]).toHaveAttribute('aria-checked', 'true');
      expect(items[1]).toHaveAttribute('aria-checked', 'false');

      fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
      await waitFor(() => {
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(trigger).toHaveFocus();
      });
    });
  });

  describe('Tabs wrapper', () => {
    it('exposes tablist, tab, tabpanel, aria-selected, aria-controls, and arrow-key navigation', async () => {
      render(
        <Tabs defaultValue="first">
          <TabsList>
            <TabsTrigger value="first">First Tab</TabsTrigger>
            <TabsTrigger value="second">Second Tab</TabsTrigger>
            <TabsTrigger value="third">Third Tab</TabsTrigger>
          </TabsList>
          <TabsContent value="first">First Panel Content</TabsContent>
          <TabsContent value="second">Second Panel Content</TabsContent>
          <TabsContent value="third">Third Panel Content</TabsContent>
        </Tabs>
      );

      expect(screen.getByRole('tablist')).toBeInTheDocument();
      const firstTab = screen.getByRole('tab', { name: 'First Tab' });
      const secondTab = screen.getByRole('tab', { name: 'Second Tab' });

      expect(firstTab).toHaveAttribute('aria-selected', 'true');
      expect(secondTab).toHaveAttribute('aria-selected', 'false');

      const panel = screen.getByRole('tabpanel');
      expect(panel).toHaveTextContent('First Panel Content');
      expect(firstTab.getAttribute('aria-controls')).toBe(panel.id);

      act(() => {
        firstTab.focus();
      });
      fireEvent.keyDown(firstTab, { key: 'ArrowRight' });

      await waitFor(() => {
        expect(secondTab).toHaveFocus();
        expect(secondTab).toHaveAttribute('aria-selected', 'true');
        expect(firstTab).toHaveAttribute('aria-selected', 'false');
      });

      const secondPanel = screen.getByRole('tabpanel');
      expect(secondPanel).toHaveTextContent('Second Panel Content');
      expect(secondTab.getAttribute('aria-controls')).toBe(secondPanel.id);
    });
  });

  describe('Collapsible wrapper', () => {
    it('exposes aria-expanded and links aria-controls to a valid panel ID when expanded', () => {
      render(
        <Collapsible>
          <CollapsibleTrigger>Inspect details</CollapsibleTrigger>
          <CollapsibleContent>Hidden technical evidence</CollapsibleContent>
        </Collapsible>
      );

      const trigger = screen.getByRole('button', { name: 'Inspect details' });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText('Hidden technical evidence')).not.toBeInTheDocument();

      fireEvent.click(trigger);

      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      const panel = screen.getByText('Hidden technical evidence');
      expect(panel).toBeVisible();
      const controlledId = trigger.getAttribute('aria-controls');
      expect(controlledId).toBeTruthy();
      expect(panel.id).toBe(controlledId);
    });
  });

  describe('ToggleGroup wrapper', () => {
    it('exposes group role, accessible label, and aria-pressed state updates', () => {
      function ControlledGroup() {
        const [value, setValue] = React.useState('all');
        return (
          <ToggleGroup
            aria-label="Filter severity"
            value={[value]}
            onValueChange={(next) => {
              if (next.length > 0) setValue(next[0]);
            }}
          >
            <ToggleGroupItem value="all">ALL</ToggleGroupItem>
            <ToggleGroupItem value="high">HIGH</ToggleGroupItem>
            <ToggleGroupItem value="low">LOW</ToggleGroupItem>
          </ToggleGroup>
        );
      }

      render(<ControlledGroup />);

      expect(
        screen.getByRole('group', { name: 'Filter severity' })
      ).toBeInTheDocument();

      const allBtn = screen.getByRole('button', { name: 'ALL' });
      const highBtn = screen.getByRole('button', { name: 'HIGH' });

      expect(allBtn).toHaveAttribute('aria-pressed', 'true');
      expect(highBtn).toHaveAttribute('aria-pressed', 'false');

      fireEvent.click(highBtn);

      expect(allBtn).toHaveAttribute('aria-pressed', 'false');
      expect(highBtn).toHaveAttribute('aria-pressed', 'true');
    });
  });
});
