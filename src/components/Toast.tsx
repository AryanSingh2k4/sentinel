'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

interface ToastItem extends ToastInput {
  id: string;
}

interface ToastContextValue {
  toast: (input: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const DEFAULT_TOAST_DURATION_MS = 4200;

const VARIANT_STYLES: Record<
  ToastVariant,
  { icon: typeof CheckCircle2; iconClass: string; border: string }
> = {
  success: {
    icon: CheckCircle2,
    iconClass: 'text-success',
    border: 'border-success/25',
  },
  error: {
    icon: AlertTriangle,
    iconClass: 'text-destructive',
    border: 'border-destructive/25',
  },
  info: {
    icon: Info,
    iconClass: 'text-info',
    border: 'border-border',
  },
};

function ToastCard({
  item,
  onClose,
}: {
  item: ToastItem;
  onClose: (id: string) => void;
}) {
  const variant = item.variant ?? 'info';
  const isPersistent = variant === 'error';
  const style = VARIANT_STYLES[variant];
  const Icon = style.icon;

  const remainingRef = useRef<number>(item.duration ?? DEFAULT_TOAST_DURATION_MS);
  const startedAtRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const hoveredRef = useRef(false);
  const focusedRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const pauseTimer = useCallback(() => {
    if (isPersistent) return;
    clearTimer();
    if (startedAtRef.current !== null) {
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
      startedAtRef.current = null;
    }
  }, [clearTimer, isPersistent]);

  const startTimer = useCallback(() => {
    if (isPersistent || hoveredRef.current || focusedRef.current) return;
    clearTimer();
    if (remainingRef.current <= 0) {
      onClose(item.id);
      return;
    }
    startedAtRef.current = Date.now();
    timerRef.current = window.setTimeout(() => {
      startedAtRef.current = null;
      timerRef.current = null;
      onClose(item.id);
    }, remainingRef.current);
  }, [clearTimer, isPersistent, item.id, onClose]);

  useEffect(() => {
    startTimer();
    return () => {
      clearTimer();
    };
  }, [clearTimer, startTimer]);

  const handleMouseEnter = () => {
    hoveredRef.current = true;
    pauseTimer();
  };

  const handleMouseLeave = () => {
    hoveredRef.current = false;
    startTimer();
  };

  const handleFocus = () => {
    focusedRef.current = true;
    pauseTimer();
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      focusedRef.current = false;
      startTimer();
    }
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose(item.id);
    }
  };

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className={`pointer-events-auto flex items-start gap-3 rounded-[12px] border ${style.border} bg-card p-3.5 shadow-[0_18px_50px_-30px_rgba(26,25,23,0.55)] animate-in fade-in slide-in-from-bottom-2 duration-200`}
    >
      <Icon aria-hidden="true" className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconClass}`} />
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] font-semibold leading-5 text-foreground">{item.title}</p>
        {item.description ? (
          <p className="mt-0.5 text-[11.5px] leading-5 text-muted-foreground">
            {item.description}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onClose(item.id)}
        aria-label="Dismiss notification"
        className="-mr-1 -mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <X aria-hidden="true" className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const remove = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((input: ToastInput) => {
    const id = `toast-${Date.now()}-${counter.current++}`;
    setItems((current) => [...current, { ...input, id }]);
  }, []);

  useEffect(() => {
    if (items.length === 0) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      setItems((current) => {
        if (current.length === 0) return current;
        return current.slice(0, -1);
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [items.length]);

  const errorItems = items.filter((item) => item.variant === 'error');
  const politeItems = items.filter((item) => item.variant !== 'error');

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-w-[360px] flex-col gap-2 px-4 sm:px-0">
        <div
          aria-live="assertive"
          aria-atomic="false"
          aria-relevant="additions text"
          className="flex flex-col gap-2"
        >
          {errorItems.map((item) => (
            <ToastCard key={item.id} item={item} onClose={remove} />
          ))}
        </div>
        <div
          aria-live="polite"
          aria-atomic="false"
          aria-relevant="additions text"
          className="flex flex-col gap-2"
        >
          {politeItems.map((item) => (
            <ToastCard key={item.id} item={item} onClose={remove} />
          ))}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return context;
}
