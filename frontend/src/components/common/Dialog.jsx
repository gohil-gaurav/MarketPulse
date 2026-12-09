import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

const SIZE_MAX_WIDTHS = {
  xs: '400px',
  sm: '440px',
  md: '520px',
  lg: '640px',
  xl: '720px',
};

export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  className,
  children,
  title,
  maxWidth,
  size = 'md',
  style,
  ...props
}) {
  const resolvedMaxWidth = maxWidth || SIZE_MAX_WIDTHS[size] || '520px';

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px]" />
      <DialogPrimitive.Content
        aria-label={title}
        style={{ maxWidth: resolvedMaxWidth, ...style }}
        className={cn(
          'fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100vh-32px)] w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-5 sm:p-6 text-[var(--mp-text-primary)] shadow-[var(--mp-shadow-pop)] focus:outline-none',
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label="Close dialog"
          className="absolute right-4 top-4 inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--mp-text-secondary)] transition-colors hover:bg-[var(--mp-bg-hover)] hover:text-[var(--mp-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-focus-ring)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function Dialog({
  open,
  onOpenChange,
  onClose,
  title,
  description,
  footer,
  size = 'md',
  maxWidth,
  className,
  children,
  ...props
}) {
  const handleOpenChange = (nextOpen) => {
    onOpenChange?.(nextOpen);
    if (!nextOpen) {
      onClose?.();
    }
  };

  const usesConvenienceWrapper =
    title !== undefined ||
    description !== undefined ||
    footer !== undefined ||
    onClose !== undefined;

  if (usesConvenienceWrapper) {
    return (
      <DialogPrimitive.Root open={Boolean(open)} onOpenChange={handleOpenChange} {...props}>
        {open ? (
          <DialogContent title={title} size={size} maxWidth={maxWidth} className={className}>
            {(title || description) && (
              <DialogHeader className="shrink-0">
                {title && <DialogTitle>{title}</DialogTitle>}
                {description && <DialogDescription>{description}</DialogDescription>}
              </DialogHeader>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">{children}</div>
            {footer && <DialogFooter className="shrink-0">{footer}</DialogFooter>}
          </DialogContent>
        ) : null}
      </DialogPrimitive.Root>
    );
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange} {...props}>
      {children}
    </DialogPrimitive.Root>
  );
}

export function DialogHeader({ className, children }) {
  return <div className={cn('mb-4 flex flex-col gap-1 pr-7', className)}>{children}</div>;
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
      className={cn('text-xs leading-relaxed text-[var(--mp-text-secondary)]', className)}
    >
      {children}
    </DialogPrimitive.Description>
  );
}

export function DialogFooter({ className, children }) {
  return (
    <div className={cn('mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--mp-border)] pt-4', className)}>
      {children}
    </div>
  );
}
