'use client';

import { useId, useRef, type InputHTMLAttributes } from 'react';
import { Search, X } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className' | 'type' | 'value'> {
  id?: string;
  label: string;
  value: string;
  onClear?: () => void;
  clearLabel?: string;
  className?: string;
  inputClassName?: string;
  iconClassName?: string;
  clearButtonClassName?: string;
}

export function SearchInput({
  id,
  label,
  value,
  onClear,
  clearLabel,
  className,
  inputClassName,
  iconClassName,
  clearButtonClassName,
  ...inputProps
}: SearchInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClear = () => {
    onClear?.();
    inputRef.current?.focus();
  };

  return (
    <div className={twMerge(clsx('relative', className))}>
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <Search
        aria-hidden="true"
        className={twMerge(
          clsx(
            'pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground',
            iconClassName
          )
        )}
      />
      <input
        ref={inputRef}
        id={inputId}
        type="text"
        value={value}
        className={twMerge(
          clsx(
            'h-9 w-full rounded-[8px] border border-border bg-background pl-8 pr-8 text-[12px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary/20',
            inputClassName
          )
        )}
        {...inputProps}
      />
      {value && onClear ? (
        <button
          type="button"
          onClick={handleClear}
          aria-label={clearLabel ?? `Clear ${label.toLowerCase()}`}
          className={twMerge(
            clsx(
              'absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded-[4px] p-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary/40',
              clearButtonClassName
            )
          )}
        >
          <X aria-hidden="true" className="h-3 w-3" />
        </button>
      ) : null}
    </div>
  );
}
