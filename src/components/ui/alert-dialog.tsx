'use client';

import * as React from 'react';
import { AlertDialog as AlertDialogPrimitive } from '@base-ui/react/alert-dialog';
import { cn } from '@/lib/utils';

function AlertDialog(props: AlertDialogPrimitive.Root.Props) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
}

function AlertDialogTrigger(props: AlertDialogPrimitive.Trigger.Props) {
  return (
    <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
  );
}

function AlertDialogPortal(props: AlertDialogPrimitive.Portal.Props) {
  return (
    <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
  );
}

function AlertDialogClose(props: AlertDialogPrimitive.Close.Props) {
  return (
    <AlertDialogPrimitive.Close data-slot="alert-dialog-close" {...props} />
  );
}

const AlertDialogBackdrop = React.forwardRef<
  HTMLDivElement,
  AlertDialogPrimitive.Backdrop.Props
>(function AlertDialogBackdrop({ className, ...props }, ref) {
  return (
    <AlertDialogPrimitive.Backdrop
      ref={ref}
      data-slot="alert-dialog-backdrop"
      className={cn(
        'fixed inset-0 z-50 bg-black/40 transition-opacity duration-150',
        className
      )}
      {...props}
    />
  );
});

const AlertDialogViewport = React.forwardRef<
  HTMLDivElement,
  AlertDialogPrimitive.Viewport.Props
>(function AlertDialogViewport({ className, ...props }, ref) {
  return (
    <AlertDialogPrimitive.Viewport
      ref={ref}
      data-slot="alert-dialog-viewport"
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center p-4',
        className
      )}
      {...props}
    />
  );
});

const AlertDialogPopup = React.forwardRef<
  HTMLDivElement,
  AlertDialogPrimitive.Popup.Props
>(function AlertDialogPopup(
  { className, 'aria-modal': ariaModal = true, ...props },
  ref
) {
  return (
    <AlertDialogPrimitive.Popup
      ref={ref}
      data-slot="alert-dialog-popup"
      aria-modal={ariaModal}
      className={cn('outline-none', className)}
      {...props}
    />
  );
});

const AlertDialogTitle = React.forwardRef<
  HTMLHeadingElement,
  AlertDialogPrimitive.Title.Props
>(function AlertDialogTitle({ className, ...props }, ref) {
  return (
    <AlertDialogPrimitive.Title
      ref={ref}
      data-slot="alert-dialog-title"
      className={cn(className)}
      {...props}
    />
  );
});

const AlertDialogDescription = React.forwardRef<
  HTMLParagraphElement,
  AlertDialogPrimitive.Description.Props
>(function AlertDialogDescription({ className, ...props }, ref) {
  return (
    <AlertDialogPrimitive.Description
      ref={ref}
      data-slot="alert-dialog-description"
      className={cn(className)}
      {...props}
    />
  );
});

export {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogPopup,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
  AlertDialogViewport,
};
