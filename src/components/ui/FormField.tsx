import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface FormFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> {
  id?: string;
  label: ReactNode;
  hint?: ReactNode;
  hintId?: string;
  error?: ReactNode;
  errorId?: string;
  invalid?: boolean;
  icon?: ReactNode;
  trailing?: ReactNode;
  className?: string;
  labelClassName?: string;
  inputClassName?: string;
  hintClassName?: string;
  errorClassName?: string;
}

export function FormField({
  id,
  label,
  hint,
  hintId,
  error,
  errorId,
  invalid,
  icon,
  trailing,
  className,
  labelClassName,
  inputClassName,
  hintClassName,
  errorClassName,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  ...inputProps
}: FormFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const resolvedHintId = hintId ?? `${inputId}-hint`;
  const resolvedErrorId = errorId ?? `${inputId}-error`;

  const isInvalid = ariaInvalid !== undefined ? ariaInvalid : invalid || Boolean(error) ? true : undefined;

  const describedByIds = [
    hint ? resolvedHintId : undefined,
    error ? resolvedErrorId : undefined,
    ariaDescribedBy,
  ].filter((part): part is string => Boolean(part && part.trim()));

  const resolvedDescribedBy = describedByIds.length > 0 ? describedByIds.join(' ') : undefined;

  return (
    <div className={twMerge(clsx('space-y-2', className))}>
      <label
        htmlFor={inputId}
        className={twMerge(
          clsx(
            'block font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground',
            labelClassName
          )
        )}
      >
        {label}
      </label>
      <div className="relative">
        {icon ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          >
            {icon}
          </span>
        ) : null}
        <input
          id={inputId}
          aria-invalid={isInvalid}
          aria-describedby={resolvedDescribedBy}
          className={twMerge(
            clsx(
              'h-12 w-full rounded-[10px] border border-border bg-card px-3.5 text-[14px] text-foreground shadow-[0_1px_0_rgba(26,25,23,0.02)] transition-colors placeholder:text-muted-foreground/60 hover:border-border/80 focus:border-primary/60 focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60',
              icon && 'pl-11',
              trailing && 'pr-11',
              inputClassName
            )
          )}
          {...inputProps}
        />
        {trailing ? (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</div>
        ) : null}
      </div>
      {hint ? (
        <p
          id={resolvedHintId}
          className={twMerge(clsx('text-[10.5px] leading-4 text-muted-foreground', hintClassName))}
        >
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={resolvedErrorId}
          role="alert"
          className={twMerge(clsx('text-[12px] leading-4 text-destructive', errorClassName))}
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
