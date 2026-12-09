import { forwardRef } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors duration-150 rounded-[6px] cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-focus-ring)]',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--mp-primary)] text-[var(--mp-primary-fg)] hover:bg-[var(--mp-primary-hover)] border border-transparent',
        secondary:
          'bg-[var(--mp-bg-surface)] text-[var(--mp-text-primary)] border border-[var(--mp-border-strong)] hover:bg-[var(--mp-bg-hover)]',
        ghost:
          'bg-transparent text-[var(--mp-text-primary)] border border-transparent hover:bg-[var(--mp-bg-hover)]',
        danger:
          'bg-[var(--mp-danger-fg)] text-white border border-transparent hover:opacity-90',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-9 px-3.5 text-sm',
        lg: 'h-10 px-4 text-sm',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export const Button = forwardRef(function Button(
  {
    className,
    variant,
    size,
    asChild = false,
    isLoading = false,
    loading = false,
    loadingText,
    disabled = false,
    children,
    type = 'button',
    ...props
  },
  ref,
) {
  const busy = isLoading || loading;
  const Comp = asChild ? Slot : 'button';

  if (asChild) {
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {children}
      </Comp>
    );
  }

  return (
    <Comp
      ref={ref}
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {busy && loadingText ? loadingText : children}
    </Comp>
  );
});

export default Button;
