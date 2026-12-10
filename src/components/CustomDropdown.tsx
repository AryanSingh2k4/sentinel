'use client';

import React from 'react';
import { ChevronDown, Check } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectTrigger,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface DropdownOption<T extends string = string> {
  value: T;
  label: string;
  dotColor?: string;
  badge?: string;
}

export interface CustomDropdownProps<T extends string = string> {
  value: T;
  onChange: (val: T) => void;
  options: DropdownOption<T>[];
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
}

export function CustomDropdown<T extends string = string>({
  value,
  onChange,
  options,
  placeholder,
  className = '',
  buttonClassName = '',
  menuClassName = '',
}: CustomDropdownProps<T>) {
  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div className={cn('relative inline-block text-left', className)}>
      <Select
        value={value}
        onValueChange={(nextValue) => {
          if (nextValue !== null) {
            onChange(nextValue as T);
          }
        }}
      >
        <SelectTrigger
          className={cn(
            'group h-[34px] px-3.5 bg-card hover:bg-secondary/80 border border-border rounded-full text-[13px] font-medium text-foreground transition-all flex items-center gap-2 cursor-pointer outline-none focus:border-primary shadow-none',
            buttonClassName
          )}
        >
          {selectedOption?.dotColor && (
            <span
              className={cn('h-2 w-2 rounded-full shrink-0', selectedOption.dotColor)}
              aria-hidden="true"
            />
          )}
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <ChevronDown
            className="h-3.5 w-3.5 text-muted-foreground transition-transform duration-150 shrink-0 group-data-[popup-open]:rotate-180 group-data-[popup-open]:text-foreground"
            aria-hidden="true"
          />
        </SelectTrigger>

        <SelectContent className={cn('w-56', menuClassName)}>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              <div className="flex items-center gap-2 truncate">
                {opt.dotColor && (
                  <span
                    className={cn('h-2 w-2 rounded-full shrink-0', opt.dotColor)}
                    aria-hidden="true"
                  />
                )}
                <SelectItemText className="truncate">{opt.label}</SelectItemText>
              </div>
              <SelectItemIndicator>
                <Check className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
              </SelectItemIndicator>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
