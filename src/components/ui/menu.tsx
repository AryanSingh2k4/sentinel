'use client';

import * as React from 'react';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import { cn } from '@/lib/utils';

const MenuOpenContext = React.createContext<boolean | undefined>(undefined);

function Menu({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  ...props
}: React.ComponentPropsWithoutRef<typeof BaseMenu.Root>) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;

  const handleOpenChange: typeof onOpenChange = (nextOpen, eventDetails) => {
    if (!isControlled) {
      setUncontrolledOpen(nextOpen);
    }
    onOpenChange?.(nextOpen, eventDetails);
  };

  return (
    <MenuOpenContext.Provider value={open}>
      <BaseMenu.Root
        open={open}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </MenuOpenContext.Provider>
  );
}

const MenuPortal = BaseMenu.Portal;
const MenuPositioner = BaseMenu.Positioner;
const MenuGroup = BaseMenu.Group;
const MenuGroupLabel = BaseMenu.GroupLabel;
const MenuRadioGroup = BaseMenu.RadioGroup;
const MenuRadioItemIndicator = BaseMenu.RadioItemIndicator;
const MenuSeparator = BaseMenu.Separator;

const MenuTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<typeof BaseMenu.Trigger>
>(({ className, ...props }, ref) => {
  const open = React.useContext(MenuOpenContext);
  return (
    <BaseMenu.Trigger
      ref={ref}
      aria-expanded={open}
      className={cn(
        'outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
        className
      )}
      {...props}
    />
  );
});
MenuTrigger.displayName = 'MenuTrigger';

interface MenuContentProps
  extends React.ComponentPropsWithoutRef<typeof BaseMenu.Popup> {
  sideOffset?: number;
  align?: React.ComponentPropsWithoutRef<typeof BaseMenu.Positioner>['align'];
  side?: React.ComponentPropsWithoutRef<typeof BaseMenu.Positioner>['side'];
  positionerClassName?: string;
}

const MenuContent = React.forwardRef<HTMLDivElement, MenuContentProps>(
  (
    {
      className,
      sideOffset = 8,
      align = 'end',
      side = 'bottom',
      positionerClassName,
      ...props
    },
    ref
  ) => (
    <BaseMenu.Portal>
      <BaseMenu.Positioner
        sideOffset={sideOffset}
        align={align}
        side={side}
        className={cn('z-50 outline-none', positionerClassName)}
      >
        <BaseMenu.Popup
          ref={ref}
          className={cn(
            'min-w-[8rem] overflow-hidden rounded-[12px] border border-border bg-popover text-popover-foreground shadow-lg py-1 outline-none data-[open]:animate-in data-[open]:fade-in-0 data-[open]:zoom-in-95 data-[closed]:animate-out data-[closed]:fade-out-0 data-[closed]:zoom-out-95 duration-100',
            className
          )}
          {...props}
        />
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  )
);
MenuContent.displayName = 'MenuContent';

const MenuItem = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof BaseMenu.Item>
>(({ className, ...props }, ref) => (
  <BaseMenu.Item
    ref={ref}
    className={cn(
      'relative flex w-full cursor-pointer select-none items-center justify-between px-3 py-1.5 text-[13px] outline-none transition-colors text-muted-foreground data-[highlighted]:bg-muted data-[highlighted]:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
    {...props}
  />
));
MenuItem.displayName = 'MenuItem';

const MenuRadioItem = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof BaseMenu.RadioItem>
>(({ className, ...props }, ref) => (
  <BaseMenu.RadioItem
    ref={ref}
    className={cn(
      'relative flex w-full cursor-pointer select-none items-center justify-between px-3 py-1.5 text-[13px] outline-none transition-colors text-muted-foreground data-[highlighted]:bg-muted data-[highlighted]:text-foreground data-[checked]:bg-secondary data-[checked]:text-foreground data-[checked]:font-medium data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
    {...props}
  />
));
MenuRadioItem.displayName = 'MenuRadioItem';

export {
  Menu,
  MenuTrigger,
  MenuPortal,
  MenuPositioner,
  MenuContent,
  MenuItem,
  MenuGroup,
  MenuGroupLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuRadioItemIndicator,
  MenuSeparator,
};
