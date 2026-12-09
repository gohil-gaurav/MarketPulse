import { forwardRef, useId } from 'react';
import { cn } from '@/utils/cn';

export const Input = forwardRef(function Input(
  { id, label, hint, error, required = false, className, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const describedBy = [error ? errorId : null, hint ? hintId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-medium text-[var(--mp-text-primary)]"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-[var(--mp-danger-fg)]" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        className={cn(
          'h-9 w-full rounded-[6px] border bg-[var(--mp-bg-input)] px-3 text-sm text-[var(--mp-text-primary)] placeholder:text-[var(--mp-text-muted)] transition-colors duration-150 disabled:opacity-55 disabled:cursor-not-allowed',
          error
            ? 'border-[var(--mp-danger-fg)]'
            : 'border-[var(--mp-border-strong)] focus:border-[var(--mp-primary)]',
          className,
        )}
        {...props}
      />
      {hint && !error && (
        <p id={hintId} className="text-xs text-[var(--mp-text-secondary)]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-[var(--mp-danger-fg)]">
          {error}
        </p>
      )}
    </div>
  );
});

export default Input;
