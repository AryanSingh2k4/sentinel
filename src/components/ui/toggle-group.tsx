'use client';

import * as React from 'react';
import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group';
import { Toggle as BaseToggle } from '@base-ui/react/toggle';
import { cn } from '@/lib/utils';

type ToggleGroupProps<Value extends string = string> =
  React.ComponentPropsWithoutRef<typeof BaseToggleGroup<Value>>;

function ToggleGroup<Value extends string = string>({
  className,
  ...props
}: ToggleGroupProps<Value>) {
  return (
    <BaseToggleGroup
      className={cn('inline-flex items-center', className)}
      {...props}
    />
  );
}

type ToggleProps<Value extends string = string> =
  React.ComponentPropsWithoutRef<typeof BaseToggle<Value>>;

function Toggle<Value extends string = string>({
  className,
  ...props
}: ToggleProps<Value>) {
  return (
    <BaseToggle
      className={cn(
        'inline-flex items-center justify-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:pointer-events-none disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
}

const ToggleGroupItem = Toggle;

export { ToggleGroup, ToggleGroupItem, Toggle };
