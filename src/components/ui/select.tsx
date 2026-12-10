'use client';

import * as React from 'react';
import { Select as BaseSelect } from '@base-ui/react/select';
import { cn } from '@/lib/utils';

const Select = BaseSelect.Root;
const SelectGroup = BaseSelect.Group;
const SelectValue = BaseSelect.Value;
const SelectIcon = BaseSelect.Icon;
const SelectPortal = BaseSelect.Portal;
const SelectPositioner = BaseSelect.Positioner;
const SelectList = BaseSelect.List;
const SelectItemText = BaseSelect.ItemText;
const SelectItemIndicator = BaseSelect.ItemIndicator;
const SelectGroupLabel = BaseSelect.GroupLabel;
const SelectSeparator = BaseSelect.Separator;

const SelectTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<typeof BaseSelect.Trigger>
>(({ className, children, ...props }, ref) => (
  <BaseSelect.Trigger
    ref={ref}
    className={cn(
      'inline-flex items-center justify-between gap-2 outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:pointer-events-none disabled:opacity-50',
      className
    )}
    {...props}
  >
    {children}
  </BaseSelect.Trigger>
));
SelectTrigger.displayName = 'SelectTrigger';

interface SelectContentProps
  extends React.ComponentPropsWithoutRef<typeof BaseSelect.Popup> {
  sideOffset?: number;
  align?: React.ComponentPropsWithoutRef<typeof BaseSelect.Positioner>['align'];
  side?: React.ComponentPropsWithoutRef<typeof BaseSelect.Positioner>['side'];
  alignItemWithTrigger?: boolean;
  positionerClassName?: string;
}

const SelectContent = React.forwardRef<HTMLDivElement, SelectContentProps>(
  (
    {
      className,
      children,
      sideOffset = 6,
      align = 'end',
      side = 'bottom',
      alignItemWithTrigger = false,
      positionerClassName,
      ...props
    },
    ref
  ) => (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        sideOffset={sideOffset}
        align={align}
        side={side}
        alignItemWithTrigger={alignItemWithTrigger}
        className={cn('z-50 outline-none', positionerClassName)}
      >
        <BaseSelect.Popup
          ref={ref}
          className={cn(
            'min-w-[8rem] overflow-hidden rounded-[12px] border border-border bg-card text-foreground shadow-lg py-1.5 outline-none data-[open]:animate-in data-[open]:fade-in-0 data-[open]:zoom-in-95 data-[closed]:animate-out data-[closed]:fade-out-0 data-[closed]:zoom-out-95 duration-100',
            className
          )}
          {...props}
        >
          <BaseSelect.List className="outline-none">{children}</BaseSelect.List>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  )
);
SelectContent.displayName = 'SelectContent';

const SelectItem = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof BaseSelect.Item>
>(({ className, children, ...props }, ref) => (
  <BaseSelect.Item
    ref={ref}
    className={cn(
      'relative flex w-full cursor-pointer select-none items-center justify-between px-3.5 py-2 text-[13px] outline-none transition-colors text-foreground data-[highlighted]:bg-secondary data-[selected]:bg-primary/10 data-[selected]:text-primary data-[selected]:font-medium data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
    {...props}
  >
    {children}
  </BaseSelect.Item>
));
SelectItem.displayName = 'SelectItem';

export {
  Select,
  SelectGroup,
  SelectGroupLabel,
  SelectValue,
  SelectIcon,
  SelectTrigger,
  SelectPortal,
  SelectPositioner,
  SelectContent,
  SelectList,
  SelectItem,
  SelectItemText,
  SelectItemIndicator,
  SelectSeparator,
};
