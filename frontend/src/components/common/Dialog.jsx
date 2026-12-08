import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({ className, children, title, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px]" />
      <DialogPrimitive.Content
        aria-label={title}
        className={cn(
          'fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-6 text-[var(--mp-text-primary)] shadow-[var(--mp-shadow-pop)] focus:outline-none',
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label="Close dialog"
          className="absolute right-4 top-4 inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--mp-text-secondary)] hover:bg-[var(--mp-bg-hover)] hover:text-[var(--mp-text-primary)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogHeader({ className, children }) {
  return <div className={cn('mb-4 flex flex-col gap-1 pr-6', className)}>{children}</div>;
}

export function DialogTitle({ className, children }) {
  return (
    <DialogPrimitive.Title
      className={cn('text-base font-semibold text-[var(--mp-text-primary)]', className)}
    >
      {children}
    </DialogPrimitive.Title>
  );
}

export function DialogDescription({ className, children }) {
  return (
    <DialogPrimitive.Description
      className={cn('text-xs text-[var(--mp-text-secondary)]', className)}
    >
      {children}
    </DialogPrimitive.Description>
  );
}

export function DialogFooter({ className, children }) {
  return (
    <div className={cn('mt-6 flex items-center justify-end gap-2', className)}>
      {children}
    </div>
  );
}
