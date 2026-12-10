import type { HTMLAttributes, ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export type AlertBannerVariant = 'error' | 'success' | 'status' | 'info';

export interface AlertBannerProps extends HTMLAttributes<HTMLDivElement> {
  variant?: AlertBannerVariant;
  icon?: ReactNode | null;
  children: ReactNode;
}

const VARIANT_STYLES: Record<AlertBannerVariant, string> = {
  error:
    'border border-destructive/20 bg-destructive/10 text-destructive',
  success:
    'border border-success/20 bg-success/10 text-success',
  status:
    'border border-border bg-card text-foreground',
  info:
    'border border-info/20 bg-info/10 text-info',
};

function DefaultIcon({ variant }: { variant: AlertBannerVariant }) {
  if (variant === 'error') {
    return <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />;
  }
  if (variant === 'success') {
    return <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />;
  }
  if (variant === 'info') {
    return <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />;
  }
  return null;
}

export function AlertBanner({
  variant = 'error',
  icon,
  className,
  children,
  role,
  ...divProps
}: AlertBannerProps) {
  const resolvedRole = role ?? (variant === 'error' ? 'alert' : 'status');
  const renderedIcon = icon === undefined ? <DefaultIcon variant={variant} /> : icon;

  return (
    <div
      role={resolvedRole}
      className={twMerge(
        clsx(
          'flex items-start gap-2.5 rounded-[10px] p-3 text-[12px] leading-5',
          VARIANT_STYLES[variant],
          className
        )
      )}
      {...divProps}
    >
      {renderedIcon}
      {renderedIcon ? <div className="min-w-0 flex-1">{children}</div> : children}
    </div>
  );
}
